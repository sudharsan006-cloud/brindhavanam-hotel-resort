import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { requireRole, userHasAnyRole } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { recordAudit } from '../services/auditService.js';
import { buildAuthPayloadByUserId } from '../services/authSessionService.js';

const router = Router();

function genToken(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

async function notifyManagement(
  clientOrPool: { query: typeof pool.query },
  title: string,
  message: string
): Promise<void> {
  const staffRes = await clientOrPool.query(
    `SELECT DISTINCT u.id
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE r.code IN ('admin', 'front_office', 'operator') AND u.is_active = TRUE`
  );
  for (const row of staffRes.rows) {
    await clientOrPool.query(
      `INSERT INTO notifications (user_id, title, message, category) VALUES ($1, $2, $3, 'partners')`,
      [row.id, title, message]
    );
  }
}

async function verifyOwnerAccess(propertyId: number, user: { id: number; roleCode: string; roles?: string[] }) {
  const propRes = await pool.query(
    `SELECT p.*, po.user_id AS owner_user_id, po.owner_name, po.email AS owner_email
     FROM properties p
     LEFT JOIN property_owners po ON po.id = p.owner_id
     WHERE p.id = $1`,
    [propertyId]
  );
  if (propRes.rowCount === 0) {
    return { ok: false as const, status: 404, error: 'Property not found.' };
  }
  const prop = propRes.rows[0];
  const isAdmin = userHasAnyRole(user, ['admin']);
  if (!isAdmin && Number(prop.owner_user_id) !== user.id) {
    return {
      ok: false as const,
      status: 403,
      error: 'Access denied: property owners may manage only their own properties.',
    };
  }
  return { ok: true as const, property: prop };
}

// ---------------------------------------------------------------------------
// PUBLIC / MULTI-ROLE: PROPERTY OWNER MEMBERSHIP REGISTRATION (Section 3.2)
// ---------------------------------------------------------------------------
const ownerRegisterSchema = z.object({
  fullName: z.string().min(2).max(150),
  email: z.string().email(),
  mobileNumber: z.string().min(5).max(40),
  password: z.string().min(6).max(120).optional(),
  address: z.string().min(2).max(400),
  companyName: z.string().max(150).optional(),
  propertyOwnershipType: z.string().min(2).max(80).default('Freehold Private Ownership'),
  propertyName: z.string().min(2).max(180),
  propertyType: z.string().min(2).max(80),
  propertyLocation: z.string().min(2).max(180),
  numberOfRooms: z.coerce.number().int().min(1).default(1),
  accommodationCapacity: z.coerce.number().int().min(1).default(2),
  propertyDescription: z.string().min(3).max(2500),
  propertyImages: z.array(z.string()).default(['/images/partner-estate.jpg']),
  facilities: z.array(z.string()).default([]),
  expectedPrice: z.coerce.number().min(0).default(0),
  availabilityStatus: z.enum(['available', 'not_available', 'partially_available', 'temporarily_closed']).default('available'),
  availabilityInfo: z.string().max(500).optional(),
  documents: z
    .array(
      z.object({
        documentType: z.enum(['title_deed', 'tax_receipt', 'noc_fire_safety', 'identity_kyc', 'bank_mandate', 'other']),
        documentTitle: z.string().min(2).max(180),
        documentRefNumber: z.string().max(120).optional(),
        fileName: z.string().max(180).optional(),
        notes: z.string().max(500).optional(),
      })
    )
    .default([]),
});

router.post('/register', optionalAuth, validateBody(ownerRegisterSchema), async (req, res) => {
  try {
    const d = req.body;
    const normalizedEmail = d.email.toLowerCase().trim();

    if (!req.user && !d.password) {
      res.status(400).json({ error: 'Password is required for new Property Owner accounts.' });
      return;
    }

    const tx = await withTransaction(async (client) => {
      const ownerRoleQ = await client.query(`SELECT id FROM roles WHERE code = 'partner_owner'`);
      const partnerRoleId = ownerRoleQ.rows[0].id;

      let userId: number;
      if (req.user) {
        userId = req.user.id;
        // Multi-role without duplicating account
        await client.query(
          `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [userId, partnerRoleId]
        );
      } else {
        const existing = await client.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
        if ((existing.rowCount ?? 0) > 0) {
          throw Object.assign(
            new Error('An account with this email already exists. Sign in first to add Property Owner Membership to your account.'),
            { statusCode: 409 }
          );
        }
        const hash = await bcrypt.hash(String(d.password), 10);
        const uRes = await client.query(
          `INSERT INTO users (email, password_hash, full_name, phone, role_id)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [normalizedEmail, hash, d.fullName, d.mobileNumber, partnerRoleId]
        );
        userId = uRes.rows[0].id;
        await client.query(
          `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [userId, partnerRoleId]
        );
      }

      // Create or update property_owners record for this user
      const existingOwner = await client.query('SELECT id FROM property_owners WHERE user_id = $1', [userId]);
      let ownerId: number;
      if ((existingOwner.rowCount ?? 0) > 0) {
        ownerId = existingOwner.rows[0].id;
        await client.query(
          `UPDATE property_owners SET owner_name = $1, company_name = COALESCE($2, company_name), phone = $3, address = $4 WHERE id = $5`,
          [d.fullName, d.companyName ?? null, d.mobileNumber, d.address, ownerId]
        );
      } else {
        const poRes = await client.query(
          `INSERT INTO property_owners (user_id, owner_name, company_name, email, phone, address, kyc_status)
           VALUES ($1, $2, $3, $4, $5, $6, 'pending')
           RETURNING id`,
          [userId, d.fullName, d.companyName ?? null, normalizedEmail, d.mobileNumber, d.address]
        );
        ownerId = poRes.rows[0].id;
      }

      // Ensure an Owner Network Membership record exists for the user
      const planQ = await client.query(`SELECT id, duration_days FROM membership_plans WHERE plan_code = 'PLN-OWNER-NET' LIMIT 1`);
      const ownerPlanId = planQ.rows[0].id;
      const existingMem = await client.query(
        `SELECT * FROM memberships WHERE user_id = $1 AND membership_type = 'property_owner' LIMIT 1`,
        [userId]
      );
      let membership;
      if ((existingMem.rowCount ?? 0) > 0) {
        membership = existingMem.rows[0];
      } else {
        const memCode = `BRV-MEM-OWN-${Math.floor(1000 + Math.random() * 9000)}`;
        const qrTok = genToken('VRF');
        const mRes = await client.query(
          `INSERT INTO memberships (
             membership_code, user_id, plan_id, membership_type, tier, status,
             start_date, expiry_date, renewal_date, payment_reference, qr_verification_token, notes
           ) VALUES (
             $1, $2, $3, 'property_owner', 'Property Owner', 'pending_verification',
             CURRENT_DATE, (CURRENT_DATE + ($4 * INTERVAL '1 day'))::date,
             (CURRENT_DATE + ($4 * INTERVAL '1 day'))::date, 'OWNER-ONBOARDING', $5,
             'Property Owner Membership pending ownership & inspection verification'
           ) RETURNING *`,
          [memCode, userId, ownerPlanId, Number(planQ.rows[0].duration_days), qrTok]
        );
        membership = mRes.rows[0];
      }

      // Create property entry at verification/info_collected stage
      const propCode = `PART-${Math.floor(1000 + Math.random() * 9000)}`;
      const imgs = d.propertyImages.length > 0 ? d.propertyImages : ['/images/partner-estate.jpg'];
      const propRes = await client.query(
        `INSERT INTO properties (
           property_code, name, ownership_type, owner_id, category,
           destination, location_address, description, accommodation_summary,
           facilities, images, base_nightly_rate, total_units, guest_capacity_total,
           owner_contact_name, owner_contact_phone, owner_contact_email,
           onboarding_stage, verification_status, listing_status,
           owner_availability_status, availability_notes
         ) VALUES (
           $1, $2, 'partner_aggregated', $3, $4,
           $5, $6, $7, $8,
           $9::jsonb, $10::jsonb, $11, $12, $13,
           $14, $15, $16,
           'info_collected', 'pending', 'pending_approval',
           $17, $18
         ) RETURNING *`,
        [
          propCode,
          d.propertyName,
          ownerId,
          d.propertyType,
          d.propertyLocation,
          d.address,
          d.propertyDescription,
          `${d.numberOfRooms} rooms · Up to ${d.accommodationCapacity} guests`,
          JSON.stringify(d.facilities),
          JSON.stringify(imgs),
          d.expectedPrice,
          d.numberOfRooms,
          d.accommodationCapacity,
          d.fullName,
          d.mobileNumber,
          normalizedEmail,
          d.availabilityStatus,
          d.availabilityInfo ?? null,
        ]
      );
      const property = propRes.rows[0];

      // Create Property Owner Membership link
      await client.query(
        `INSERT INTO property_owner_memberships (
           membership_id, owner_id, property_id, ownership_type_label,
           verification_status, approval_status
         ) VALUES ($1, $2, $3, $4, 'pending', 'pending')`,
        [membership.id, ownerId, property.id, d.propertyOwnershipType]
      );

      // Save sensitive ownership documents (restricted to owner + management)
      for (const doc of d.documents) {
        await client.query(
          `INSERT INTO property_owner_documents (
             property_id, owner_id, document_type, document_title,
             document_ref_number, file_name, notes, uploaded_by
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            property.id,
            ownerId,
            doc.documentType,
            doc.documentTitle,
            doc.documentRefNumber ?? null,
            doc.fileName ?? null,
            doc.notes ?? null,
            userId,
          ]
        );
      }

      await client.query(
        `INSERT INTO leads (lead_type, full_name, email, phone, source, subject, message, status)
         VALUES ('partner_property_lead', $1, $2, $3, 'Property Owner Membership', $4, $5, 'new')`,
        [
          d.fullName,
          normalizedEmail,
          d.mobileNumber,
          `Owner Membership Application: ${d.propertyName} (${propCode})`,
          `${d.propertyLocation} · ${d.propertyType} · ${d.numberOfRooms} rooms`,
        ]
      );

      await notifyManagement(
        client,
        'New Property Owner Membership Registration',
        `${d.fullName} submitted property ${d.propertyName} (${propCode}) for ownership verification and approval.`
      );

      return { userId, ownerId, membership, property };
    });

    await recordAudit({
      userId: tx.userId,
      action: 'owner_membership_registered',
      entityType: 'properties',
      entityId: tx.property.id,
      details: { propertyCode: tx.property.property_code, membershipCode: tx.membership.membership_code },
    });

    const authSession = await buildAuthPayloadByUserId(tx.userId);
    res.status(201).json({
      message: 'Property Owner Membership & property registered for verification.',
      membership: tx.membership,
      property: tx.property,
      token: authSession.token,
      user: authSession.user,
    });
  } catch (err: any) {
    console.error('Owner registration error:', err);
    res.status(err.statusCode || 500).json({ error: err.message || 'Unable to register Property Owner Membership.' });
  }
});

// ---------------------------------------------------------------------------
// AUTHENTICATED PROPERTY OWNER DASHBOARD & AVAILABILITY MANAGEMENT
// ---------------------------------------------------------------------------
router.use(requireAuth, requireRole('partner_owner', 'admin'));

router.get('/dashboard', async (req, res) => {
  try {
    const userId = req.user!.id;
    const isAdmin = userHasAnyRole(req.user, ['admin']);
    let targetUserId = isAdmin && req.query.ownerUserId ? Number(req.query.ownerUserId) : userId;

    let allOwners: Array<{ id: number; user_id: number; owner_name: string; email: string }> = [];
    if (isAdmin) {
      const ownersQ = await pool.query(
        `SELECT po.id, po.user_id, po.owner_name, po.email
         FROM property_owners po
         WHERE po.user_id IS NOT NULL
         ORDER BY po.id ASC`
      );
      allOwners = ownersQ.rows;
      if (!req.query.ownerUserId && !allOwners.some((o) => o.user_id === userId) && allOwners.length > 0) {
        targetUserId = allOwners[0].user_id;
      }
    }

    const [ownerRes, membershipRes, benefitsSettingRes] = await Promise.all([
      pool.query(
        `SELECT po.*, u.full_name AS account_name, u.email AS account_email
         FROM property_owners po
         JOIN users u ON u.id = po.user_id
         WHERE po.user_id = $1`,
        [targetUserId]
      ),
      pool.query(
        `SELECT m.*, to_char(m.start_date, 'YYYY-MM-DD') AS start_date,
                to_char(m.expiry_date, 'YYYY-MM-DD') AS expiry_date,
                mp.plan_name, mp.duration_label
         FROM memberships m
         JOIN membership_plans mp ON mp.id = m.plan_id
         WHERE m.user_id = $1 AND m.membership_type = 'property_owner'
         ORDER BY m.id DESC LIMIT 1`,
        [targetUserId]
      ),
      pool.query(`SELECT value FROM business_settings WHERE key = 'property_owner_configurable_benefits'`),
    ]);

    const owner = ownerRes.rows[0] ?? null;
    if (!owner) {
      res.json({
        owner: null,
        allOwners,
        membership: membershipRes.rows[0] ?? null,
        metrics: {
          totalProperties: 0,
          approvedProperties: 0,
          pendingProperties: 0,
          availableProperties: 0,
          unavailableProperties: 0,
          upcomingReservations: 0,
          reservationRequests: 0,
          completedStays: 0,
          totalPropertyRevenue: 0,
        },
        properties: [],
        reservations: [],
        calendarEntries: [],
        documents: [],
        notifications: [],
        configurableBenefits: benefitsSettingRes.rows[0]?.value ?? { items: [], disclaimer: '' },
      });
      return;
    }

    const propsRes = await pool.query(
      `SELECT p.*, pom.verification_status AS owner_verification_status, pom.approval_status,
              pom.ownership_type_label, pom.inspection_notes,
              (SELECT COUNT(*)::int FROM rooms r WHERE r.property_id = p.id) AS rooms_count
       FROM properties p
       LEFT JOIN property_owner_memberships pom ON pom.property_id = p.id AND pom.owner_id = $1
       WHERE p.owner_id = $1
       ORDER BY p.created_at DESC`,
      [owner.id]
    );

    const propertyIds = propsRes.rows.map((p) => p.id);
    let reservations: any[] = [];
    let calendarEntries: any[] = [];
    let documents: any[] = [];
    let performanceByProperty: any[] = [];

    if (propertyIds.length > 0) {
      const [resQ, calQ, docQ, perfQ] = await Promise.all([
        pool.query(
          `SELECT r.id, r.booking_ref, r.property_id, r.room_id, r.check_in_date, r.check_out_date,
                  r.nights, r.adults, r.children, r.total_amount, r.status, r.payment_status,
                  p.name AS property_name, p.property_code, rm.room_name, g.full_name AS guest_name
           FROM reservations r
           JOIN properties p ON p.id = r.property_id
           JOIN rooms rm ON rm.id = r.room_id
           JOIN guests g ON g.id = r.guest_id
           WHERE r.property_id = ANY($1::int[])
           ORDER BY r.check_in_date DESC`,
          [propertyIds]
        ),
        pool.query(
          `SELECT pac.*, to_char(pac.calendar_date, 'YYYY-MM-DD') AS date_str
           FROM property_availability_calendar pac
           WHERE pac.property_id = ANY($1::int[]) AND pac.calendar_date >= CURRENT_DATE - INTERVAL '7 days'
           ORDER BY pac.calendar_date ASC`,
          [propertyIds]
        ),
        pool.query(
          `SELECT * FROM property_owner_documents WHERE owner_id = $1 ORDER BY created_at DESC`,
          [owner.id]
        ),
        pool.query(
          `SELECT p.id AS property_id, p.name, p.property_code,
                  COUNT(r.id) FILTER (WHERE r.status IN ('confirmed', 'checked_in', 'checked_out'))::int AS stays_count,
                  COALESCE(SUM(r.nights) FILTER (WHERE r.status IN ('confirmed', 'checked_in', 'checked_out')), 0)::int AS booked_nights,
                  COALESCE(SUM(r.total_amount) FILTER (WHERE r.status IN ('confirmed', 'checked_in', 'checked_out')), 0)::numeric AS stay_revenue
           FROM properties p
           LEFT JOIN reservations r ON r.property_id = p.id
           WHERE p.id = ANY($1::int[])
           GROUP BY p.id, p.name, p.property_code`,
          [propertyIds]
        ),
      ]);
      reservations = resQ.rows;
      calendarEntries = calQ.rows;
      documents = docQ.rows;
      performanceByProperty = perfQ.rows;
    }

    const notificationsRes = await pool.query(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [targetUserId]
    );

    const todayStr = new Date().toISOString().slice(0, 10);
    const metrics = {
      totalProperties: propsRes.rows.length,
      approvedProperties: propsRes.rows.filter((p) => p.listing_status === 'published' || p.approval_status === 'approved').length,
      pendingProperties: propsRes.rows.filter((p) => p.listing_status !== 'published' && p.listing_status !== 'rejected').length,
      availableProperties: propsRes.rows.filter((p) => p.owner_availability_status === 'available' || p.owner_availability_status === 'partially_available').length,
      unavailableProperties: propsRes.rows.filter((p) => p.owner_availability_status === 'not_available' || p.owner_availability_status === 'temporarily_closed').length,
      upcomingReservations: reservations.filter((r) => ['confirmed', 'checked_in'].includes(r.status) && String(r.check_out_date).slice(0, 10) >= todayStr).length,
      reservationRequests: reservations.filter((r) => r.status === 'pending').length,
      completedStays: reservations.filter((r) => r.status === 'checked_out').length,
      totalPropertyRevenue: performanceByProperty.reduce((acc, row) => acc + Number(row.stay_revenue || 0), 0),
    };

    res.json({
      owner,
      allOwners,
      membership: membershipRes.rows[0] ?? null,
      metrics,
      properties: propsRes.rows,
      reservations,
      calendarEntries,
      documents,
      performanceByProperty,
      notifications: notificationsRes.rows,
      configurableBenefits: benefitsSettingRes.rows[0]?.value ?? { items: [], disclaimer: '' },
    });
  } catch (err) {
    console.error('Owner dashboard error:', err);
    res.status(500).json({ error: 'Unable to load Property Owner Dashboard.' });
  }
});

// Add additional property by logged-in owner
const ownerAddPropertySchema = z.object({
  propertyName: z.string().min(2).max(180),
  propertyType: z.string().min(2).max(80),
  propertyLocation: z.string().min(2).max(180),
  locationAddress: z.string().min(4).max(400),
  numberOfRooms: z.coerce.number().int().min(1).default(1),
  accommodationCapacity: z.coerce.number().int().min(1).default(2),
  propertyDescription: z.string().min(10).max(2500),
  expectedPrice: z.coerce.number().min(0).default(0),
  facilities: z.array(z.string()).default([]),
  propertyOwnershipType: z.string().min(2).max(80).default('Freehold Private Ownership'),
});

router.post('/properties', validateBody(ownerAddPropertySchema), async (req, res) => {
  try {
    const d = req.body;
    const ownerRes = await pool.query('SELECT * FROM property_owners WHERE user_id = $1', [req.user!.id]);
    if (ownerRes.rowCount === 0) {
      res.status(400).json({ error: 'Owner profile not found. Complete Property Owner Registration first.' });
      return;
    }
    const owner = ownerRes.rows[0];
    const memRes = await pool.query(
      `SELECT id FROM memberships WHERE user_id = $1 AND membership_type = 'property_owner' ORDER BY id DESC LIMIT 1`,
      [req.user!.id]
    );
    const propCode = `PART-${Math.floor(1000 + Math.random() * 9000)}`;
    const prop = await withTransaction(async (client) => {
      const pRes = await client.query(
        `INSERT INTO properties (
           property_code, name, ownership_type, owner_id, category,
           destination, location_address, description, accommodation_summary,
           facilities, images, base_nightly_rate, total_units, guest_capacity_total,
           owner_contact_name, owner_contact_phone, owner_contact_email,
           onboarding_stage, verification_status, listing_status, owner_availability_status
         ) VALUES (
           $1, $2, 'partner_aggregated', $3, $4,
           $5, $6, $7, $8,
           $9::jsonb, '["/images/partner-estate.jpg"]'::jsonb, $10, $11, $12,
           $13, $14, $15,
           'info_collected', 'pending', 'pending_approval', 'available'
         ) RETURNING *`,
        [
          propCode,
          d.propertyName,
          owner.id,
          d.propertyType,
          d.propertyLocation,
          d.locationAddress,
          d.propertyDescription,
          `${d.numberOfRooms} rooms · Up to ${d.accommodationCapacity} guests`,
          JSON.stringify(d.facilities),
          d.expectedPrice,
          d.numberOfRooms,
          d.accommodationCapacity,
          owner.owner_name,
          owner.phone,
          owner.email,
        ]
      );
      if ((memRes.rowCount ?? 0) > 0) {
        await client.query(
          `INSERT INTO property_owner_memberships (membership_id, owner_id, property_id, ownership_type_label, verification_status, approval_status)
           VALUES ($1, $2, $3, $4, 'pending', 'pending')`,
          [memRes.rows[0].id, owner.id, pRes.rows[0].id, d.propertyOwnershipType]
        );
      }
      await notifyManagement(
        client,
        'Owner Added New Property',
        `${owner.owner_name} submitted ${d.propertyName} (${propCode}) for review.`
      );
      return pRes.rows[0];
    });
    await recordAudit({ userId: req.user!.id, action: 'owner_property_added', entityType: 'properties', entityId: prop.id });
    res.status(201).json(prop);
  } catch (err) {
    console.error('Owner add property error:', err);
    res.status(500).json({ error: 'Unable to submit property.' });
  }
});

// Switch Owner Availability Status (Available <-> Not Available / Partially Available / Temporarily Closed)
const availToggleSchema = z.object({
  status: z.enum(['available', 'not_available', 'partially_available', 'temporarily_closed']),
  notes: z.string().max(500).optional(),
});

router.patch('/properties/:id/availability', validateBody(availToggleSchema), async (req, res) => {
  try {
    const propertyId = Number(req.params.id);
    const access = await verifyOwnerAccess(propertyId, req.user!);
    if (!access.ok) {
      res.status(access.status).json({ error: access.error });
      return;
    }

    const { status, notes } = req.body;
    const updated = await withTransaction(async (client) => {
      const pRes = await client.query(
        `UPDATE properties
         SET owner_availability_status = $1,
             availability_notes = COALESCE($2, availability_notes),
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [status, notes ?? null, propertyId]
      );

      // Protect existing confirmed reservations — NEVER auto-cancel!
      const protectedRes = await client.query(
        `SELECT booking_ref, check_in_date, check_out_date, status
         FROM reservations
         WHERE property_id = $1 AND status IN ('confirmed', 'checked_in', 'pending') AND check_out_date >= CURRENT_DATE`,
        [propertyId]
      );

      await notifyManagement(
        client,
        'Owner Availability Status Changed',
        `${access.property.name} (${access.property.property_code}) switched status to "${status.replace(/_/g, ' ')}" by owner. Existing confirmed reservations (${protectedRes.rows.length}) remain protected.`
      );

      return { property: pRes.rows[0], protectedReservations: protectedRes.rows };
    });

    await recordAudit({
      userId: req.user!.id,
      action: 'owner_availability_toggled',
      entityType: 'properties',
      entityId: propertyId,
      details: { status, notes },
    });

    res.json({
      ...updated,
      message: `Availability updated to ${status.replace(/_/g, ' ')}. Existing confirmed bookings remain unaffected.`,
    });
  } catch (err) {
    console.error('Owner availability toggle error:', err);
    res.status(500).json({ error: 'Unable to update property availability.' });
  }
});

// Date-specific Calendar Availability / Blocking (Section 3.4)
const calendarUpdateSchema = z.object({
  dates: z.array(z.string().min(8)).optional(),
  dateFrom: z.string().min(8).optional(),
  dateTo: z.string().min(8).optional(),
  status: z.enum(['available', 'blocked', 'not_available', 'partially_available', 'temporarily_closed']),
  availableUnits: z.coerce.number().int().min(0).optional(),
  reason: z.string().max(400).optional(),
});

router.post('/properties/:id/calendar', validateBody(calendarUpdateSchema), async (req, res) => {
  try {
    const propertyId = Number(req.params.id);
    const access = await verifyOwnerAccess(propertyId, req.user!);
    if (!access.ok) {
      res.status(access.status).json({ error: access.error });
      return;
    }

    const { dates, dateFrom, dateTo, status, availableUnits, reason } = req.body;
    const targetDates: string[] = [];
    if (Array.isArray(dates) && dates.length > 0) {
      targetDates.push(...dates.map((d: string) => d.slice(0, 10)));
    } else if (dateFrom && dateTo) {
      const cur = new Date(dateFrom);
      const end = new Date(dateTo);
      if (end < cur) {
        res.status(400).json({ error: 'End date must be on or after start date.' });
        return;
      }
      let safety = 0;
      while (cur <= end && safety < 180) {
        targetDates.push(cur.toISOString().slice(0, 10));
        cur.setDate(cur.getDate() + 1);
        safety++;
      }
    } else {
      res.status(400).json({ error: 'Provide either dates[] or dateFrom/dateTo.' });
      return;
    }

    const result = await withTransaction(async (client) => {
      const updatedRows: any[] = [];
      for (const dt of targetDates) {
        if (status === 'available') {
          const r = await client.query(
            `INSERT INTO property_availability_calendar (property_id, calendar_date, status, available_units, reason, updated_by, updated_at)
             VALUES ($1, $2::date, 'available', $3, $4, $5, NOW())
             ON CONFLICT (property_id, calendar_date)
             DO UPDATE SET status = 'available', available_units = EXCLUDED.available_units, reason = EXCLUDED.reason, updated_by = EXCLUDED.updated_by, updated_at = NOW()
             RETURNING *, to_char(calendar_date, 'YYYY-MM-DD') AS date_str`,
            [propertyId, dt, availableUnits ?? access.property.total_units, reason ?? 'Opened by owner', req.user!.id]
          );
          updatedRows.push(r.rows[0]);
        } else {
          const r = await client.query(
            `INSERT INTO property_availability_calendar (property_id, calendar_date, status, available_units, reason, updated_by, updated_at)
             VALUES ($1, $2::date, $3, $4, $5, $6, NOW())
             ON CONFLICT (property_id, calendar_date)
             DO UPDATE SET status = EXCLUDED.status, available_units = EXCLUDED.available_units, reason = EXCLUDED.reason, updated_by = EXCLUDED.updated_by, updated_at = NOW()
             RETURNING *, to_char(calendar_date, 'YYYY-MM-DD') AS date_str`,
            [propertyId, dt, status, availableUnits ?? 0, reason ?? 'Owner date block', req.user!.id]
          );
          updatedRows.push(r.rows[0]);
        }
      }

      // Check existing confirmed/pending reservations overlapping blocked dates — explicitly keep protected!
      const protectedRes = await client.query(
        `SELECT booking_ref, to_char(check_in_date, 'YYYY-MM-DD') AS check_in_date,
                to_char(check_out_date, 'YYYY-MM-DD') AS check_out_date, status
         FROM reservations
         WHERE property_id = $1
           AND status IN ('confirmed', 'checked_in', 'pending')
           AND check_in_date <= $2::date
           AND check_out_date > $3::date`,
        [propertyId, targetDates[targetDates.length - 1], targetDates[0]]
      );

      if (status !== 'available') {
        await notifyManagement(
          client,
          'Property Calendar Dates Blocked',
          `${access.property.name} (${access.property.property_code}) blocked ${targetDates.length} date(s) (${targetDates[0]} to ${targetDates[targetDates.length - 1]}). ${protectedRes.rows.length} existing reservation(s) remain protected.`
        );
      }

      return { updatedRows, protectedReservations: protectedRes.rows };
    });

    await recordAudit({
      userId: req.user!.id,
      action: 'owner_calendar_updated',
      entityType: 'property_availability_calendar',
      entityId: propertyId,
      details: { count: targetDates.length, status, reason },
    });

    res.json({
      message: `Updated calendar availability for ${targetDates.length} date(s). Confirmed reservations remain protected.`,
      ...result,
    });
  } catch (err) {
    console.error('Owner calendar update error:', err);
    res.status(500).json({ error: 'Unable to update calendar dates.' });
  }
});

// Upload ownership document metadata (owner + management only)
const docSchema = z.object({
  documentType: z.enum(['title_deed', 'tax_receipt', 'noc_fire_safety', 'identity_kyc', 'bank_mandate', 'other']),
  documentTitle: z.string().min(2).max(180),
  documentRefNumber: z.string().max(120).optional(),
  fileName: z.string().max(180).optional(),
  notes: z.string().max(500).optional(),
});

router.post('/properties/:id/documents', validateBody(docSchema), async (req, res) => {
  try {
    const propertyId = Number(req.params.id);
    const access = await verifyOwnerAccess(propertyId, req.user!);
    if (!access.ok) {
      res.status(access.status).json({ error: access.error });
      return;
    }
    const d = req.body;
    const ownerRes = await pool.query('SELECT id FROM property_owners WHERE user_id = $1', [req.user!.id]);
    const ownerId = ownerRes.rows[0]?.id ?? access.property.owner_id;
    const inserted = await pool.query(
      `INSERT INTO property_owner_documents (
         property_id, owner_id, document_type, document_title,
         document_ref_number, file_name, notes, uploaded_by
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [propertyId, ownerId, d.documentType, d.documentTitle, d.documentRefNumber ?? null, d.fileName ?? null, d.notes ?? null, req.user!.id]
    );
    await notifyManagement(
      pool,
      'Ownership Document Submitted',
      `${access.property.name} uploaded ${d.documentTitle} for private management verification.`
    );
    res.status(201).json(inserted.rows[0]);
  } catch (err) {
    console.error('Owner doc upload error:', err);
    res.status(500).json({ error: 'Unable to record ownership document.' });
  }
});

export default router;
