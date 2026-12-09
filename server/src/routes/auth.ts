import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { requireAuth, signToken, type AuthUser } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAudit } from '../services/auditService.js';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2).max(150),
  email: z.string().email().max(255),
  password: z.string().min(6).max(120),
  phone: z.string().min(6).max(40).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  referralCode: z.string().max(32).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const partnerRegisterSchema = z.object({
  ownerName: z.string().min(2).max(150),
  companyName: z.string().max(150).optional(),
  email: z.string().email(),
  phone: z.string().min(6).max(40),
  partnerRole: z.enum(['owner', 'aggregator', 'social_builder', 'operator']).default('owner'),
  propertyName: z.string().min(2).max(180),
  category: z.string().min(2).max(80),
  destination: z.string().min(2).max(120),
  locationAddress: z.string().min(4).max(400),
  description: z.string().min(10).max(2000),
  accommodationSummary: z.string().max(500).optional(),
  facilities: z.array(z.string()).default([]),
  baseNightlyRate: z.coerce.number().min(0).default(0),
  totalUnits: z.coerce.number().int().min(1).default(1),
});

function buildReferralCode(name: string): string {
  const clean = name.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 6) || 'GUEST';
  const rand = Math.floor(100 + Math.random() * 900);
  return `BRIND-${clean}${rand}`;
}

async function buildAuthPayload(userRow: any): Promise<{ token: string; user: AuthUser }> {
  const [guestRes, rolesRes] = await Promise.all([
    pool.query('SELECT id FROM guests WHERE user_id = $1 OR email = $2 LIMIT 1', [userRow.id, userRow.email]),
    pool.query(
      `SELECT r.code, r.permissions
       FROM user_roles ur
       JOIN roles r ON r.id = ur.role_id
       WHERE ur.user_id = $1`,
      [userRow.id]
    ),
  ]);

  const roleCodes = new Set<string>([userRow.role_code]);
  const permSet = new Set<string>(Array.isArray(userRow.permissions) ? userRow.permissions : []);
  for (const row of rolesRes.rows) {
    roleCodes.add(row.code);
    if (Array.isArray(row.permissions)) {
      for (const p of row.permissions) permSet.add(p);
    }
  }

  const authUser: AuthUser = {
    id: userRow.id,
    email: userRow.email,
    fullName: userRow.full_name,
    roleCode: userRow.role_code,
    roleName: userRow.role_name,
    stakeholderGroup: userRow.stakeholder_group,
    permissions: Array.from(permSet),
    roles: Array.from(roleCodes),
    guestId: guestRes.rows[0]?.id ?? null,
  };
  return { token: signToken(authUser), user: authUser };
}

router.post('/register', validateBody(registerSchema), async (req, res) => {
  try {
    const { fullName, email, password, phone, city, country, referralCode } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if ((existing.rowCount ?? 0) > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const result = await withTransaction(async (client) => {
      const roleRes = await client.query(`SELECT id, code, name, stakeholder_group, permissions FROM roles WHERE code = 'guest'`);
      const role = roleRes.rows[0];
      const passwordHash = await bcrypt.hash(password, 10);

      const userRes = await client.query(
        `INSERT INTO users (email, password_hash, full_name, phone, role_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, email, full_name, phone`,
        [normalizedEmail, passwordHash, fullName, phone ?? null, role.id]
      );
      const user = userRes.rows[0];

      let referredByGuestId: number | null = null;
      if (referralCode) {
        const refRes = await client.query('SELECT id FROM guests WHERE referral_code = $1', [referralCode.trim().toUpperCase()]);
        if ((refRes.rowCount ?? 0) > 0) {
          referredByGuestId = refRes.rows[0].id;
          await client.query(
            'UPDATE guests SET loyalty_points = loyalty_points + 150 WHERE id = $1',
            [referredByGuestId]
          );
        }
      }

      const guestExisting = await client.query('SELECT id FROM guests WHERE email = $1', [normalizedEmail]);
      if ((guestExisting.rowCount ?? 0) > 0) {
        await client.query(
          'UPDATE guests SET user_id = $1, full_name = $2, phone = COALESCE($3, phone) WHERE id = $4',
          [user.id, fullName, phone ?? null, guestExisting.rows[0].id]
        );
      } else {
        await client.query(
          `INSERT INTO guests (user_id, full_name, email, phone, city, country, loyalty_points, referral_code, referred_by_guest_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            user.id,
            fullName,
            normalizedEmail,
            phone ?? null,
            city ?? null,
            country ?? null,
            referredByGuestId ? 100 : 50,
            buildReferralCode(fullName),
            referredByGuestId,
          ]
        );
      }

      return {
        ...user,
        role_code: role.code,
        role_name: role.name,
        stakeholder_group: role.stakeholder_group,
        permissions: role.permissions,
      };
    });

    const payload = await buildAuthPayload(result);
    await recordAudit({
      userId: result.id,
      action: 'user_registered',
      entityType: 'users',
      entityId: result.id,
      details: { email: normalizedEmail },
    });
    res.status(201).json(payload);
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Unable to complete registration.' });
  }
});

router.post('/login', validateBody(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    const userRes = await pool.query(
      `SELECT u.id, u.email, u.password_hash, u.full_name, u.is_active,
              r.code AS role_code, r.name AS role_name, r.stakeholder_group, r.permissions
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.email = $1`,
      [normalizedEmail]
    );

    if (userRes.rowCount === 0) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const userRow = userRes.rows[0];
    if (!userRow.is_active) {
      res.status(403).json({ error: 'This account is currently deactivated.' });
      return;
    }

    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [userRow.id]);
    const payload = await buildAuthPayload(userRow);
    res.json(payload);
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Authentication service error.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const userRes = await pool.query(
      `SELECT u.id, u.email, u.full_name, u.phone, r.code AS role_code, r.name AS role_name, r.stakeholder_group, r.permissions
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = $1`,
      [req.user!.id]
    );
    if (userRes.rowCount === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const payload = await buildAuthPayload(userRes.rows[0]);
    res.json(payload.user);
  } catch (err) {
    console.error('Auth me error:', err);
    res.status(500).json({ error: 'Failed to load user profile' });
  }
});

router.post('/partner-register', validateBody(partnerRegisterSchema), async (req, res) => {
  try {
    const data = req.body;
    const result = await withTransaction(async (client) => {
      const ownerRes = await client.query(
        `INSERT INTO property_owners (owner_name, company_name, email, phone, kyc_status)
         VALUES ($1, $2, $3, $4, 'pending')
         RETURNING id`,
        [data.ownerName, data.companyName ?? null, data.email.toLowerCase(), data.phone]
      );
      const ownerId = ownerRes.rows[0].id;

      let aggregatorId: number | null = null;
      if (data.partnerRole !== 'owner') {
        const aggRes = await client.query(
          `INSERT INTO aggregators (name, partner_type, region, email, phone, status)
           VALUES ($1, $2, $3, $4, $5, 'pending')
           RETURNING id`,
          [data.companyName || data.ownerName, data.partnerRole, data.destination, data.email.toLowerCase(), data.phone]
        );
        aggregatorId = aggRes.rows[0].id;
      }

      const code = `PART-${Math.floor(1000 + Math.random() * 9000)}`;
      const propRes = await client.query(
        `INSERT INTO properties (
           property_code, name, ownership_type, owner_id, aggregator_id, category,
           destination, location_address, description, accommodation_summary,
           facilities, images, base_nightly_rate, total_units,
           owner_contact_name, owner_contact_phone, owner_contact_email,
           onboarding_stage, verification_status, listing_status
         ) VALUES (
           $1, $2, 'partner_aggregated', $3, $4, $5,
           $6, $7, $8, $9,
           $10::jsonb, $11::jsonb, $12, $13,
           $14, $15, $16,
           'info_collected', 'pending', 'pending_approval'
         ) RETURNING id, property_code, name, onboarding_stage, listing_status`,
        [
          code,
          data.propertyName,
          ownerId,
          aggregatorId,
          data.category,
          data.destination,
          data.locationAddress,
          data.description,
          data.accommodationSummary ?? `${data.totalUnits} units`,
          JSON.stringify(data.facilities),
          JSON.stringify(['/images/partner-estate.jpg']),
          data.baseNightlyRate,
          data.totalUnits,
          data.ownerName,
          data.phone,
          data.email.toLowerCase(),
        ]
      );

      await client.query(
        `INSERT INTO leads (lead_type, full_name, email, phone, source, subject, message, status)
         VALUES ('partner_property_lead', $1, $2, $3, 'Partner Registration Portal', $4, $5, 'new')`,
        [
          data.ownerName,
          data.email.toLowerCase(),
          data.phone,
          `Partner Property Onboarding: ${data.propertyName}`,
          `${data.destination} — ${data.category} (${data.totalUnits} units). ${data.description}`,
        ]
      );

      return propRes.rows[0];
    });

    await recordAudit({
      action: 'partner_property_submitted',
      entityType: 'properties',
      entityId: result.id,
      details: { propertyCode: result.property_code },
    });

    res.status(201).json({
      message: 'Property submitted into the Brindhavanam Partner Onboarding Pipeline.',
      property: result,
    });
  } catch (err) {
    console.error('Partner registration error:', err);
    res.status(500).json({ error: 'Unable to submit partner property registration.' });
  }
});

router.get('/demo-accounts', async (_req, res) => {
  if (process.env.NODE_ENV === 'production') {
    res.json([]);
    return;
  }
  const rows = await pool.query(
    `SELECT u.email, u.full_name, r.code AS role_code, r.name AS role_name, r.stakeholder_group
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.is_active = TRUE
     ORDER BY u.id ASC`
  );
  res.json(rows.rows);
});

export default router;
