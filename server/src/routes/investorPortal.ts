import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { recordAudit } from '../services/auditService.js';
import { buildAuthPayloadByUserId } from '../services/authSessionService.js';

const router = Router();

function genToken(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

// ---------------------------------------------------------------------------
// INVESTOR REGISTRATION APPLICATION (Section 5.2 & 5.3)
// CRITICAL: Submitting this form NEVER auto-activates an investor relationship.
// ---------------------------------------------------------------------------
const investorRegisterSchema = z.object({
  fullOrOrgName: z.string().min(2).max(180),
  email: z.string().email(),
  mobile: z.string().min(5).max(40),
  password: z.string().min(6).max(120).optional(),
  address: z.string().min(2).max(400),
  investorType: z.enum(['individual', 'organization', 'business_partner']),
  preferredInvestmentCategory: z.string().min(2).max(140),
  proposedContributionAmount: z.coerce.number().positive(),
  investmentInterest: z.string().min(3).max(2500),
  supportingDocuments: z
    .array(
      z.object({
        title: z.string().min(2).max(160),
        ref: z.string().max(100).optional(),
        type: z.string().max(60).optional(),
      })
    )
    .default([]),
});

router.post('/register', optionalAuth, validateBody(investorRegisterSchema), async (req, res) => {
  try {
    const d = req.body;
    const normalizedEmail = d.email.toLowerCase().trim();
    if (!req.user && !d.password) {
      res.status(400).json({ error: 'Password is required to track your investor application.' });
      return;
    }

    const tx = await withTransaction(async (client) => {
      const invRoleQ = await client.query(`SELECT id FROM roles WHERE code = 'investor'`);
      const invRoleId = invRoleQ.rows[0].id;
      const planQ = await client.query(`SELECT id, duration_days FROM membership_plans WHERE plan_code = 'PLN-INV-PROG' LIMIT 1`);
      const invPlanId = planQ.rows[0].id;

      let userId: number;
      if (req.user) {
        userId = req.user.id;
        await client.query(
          `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [userId, invRoleId]
        );
      } else {
        const existing = await client.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
        if ((existing.rowCount ?? 0) > 0) {
          throw Object.assign(
            new Error('An account with this email already exists. Please sign in first to submit an investor application.'),
            { statusCode: 409 }
          );
        }
        const hash = await bcrypt.hash(String(d.password), 10);
        const uRes = await client.query(
          `INSERT INTO users (email, password_hash, full_name, phone, role_id)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [normalizedEmail, hash, d.fullOrOrgName, d.mobile, invRoleId]
        );
        userId = uRes.rows[0].id;
        await client.query(
          `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [userId, invRoleId]
        );
      }

      // Membership stays 'pending_verification' — NEVER active on form submission!
      const memCode = `BRV-MEM-INV-${Math.floor(1000 + Math.random() * 9000)}`;
      const existingMem = await client.query(
        `SELECT * FROM memberships WHERE user_id = $1 AND membership_type = 'investor' LIMIT 1`,
        [userId]
      );
      const membership =
        (existingMem.rowCount ?? 0) > 0
          ? existingMem.rows[0]
          : (
              await client.query(
                `INSERT INTO memberships (
                   membership_code, user_id, plan_id, membership_type, tier, status,
                   qr_verification_token, notes
                 ) VALUES ($1, $2, $3, 'investor', 'Investor', 'pending_verification', $4, 'Awaiting management review & due diligence')
                 RETURNING *`,
                [memCode, userId, invPlanId, genToken('VRF')]
              )
            ).rows[0];

      // Create Investor Profile in 'application' / 'pending_review' state
      const existingInv = await client.query('SELECT * FROM investors WHERE user_id = $1 LIMIT 1', [userId]);
      const investor =
        (existingInv.rowCount ?? 0) > 0
          ? existingInv.rows[0]
          : (
              await client.query(
                `INSERT INTO investors (
                   investor_code, user_id, membership_id, entity_name, investor_type,
                   preferred_category, legal_structure, relationship_stage, relationship_status
                 ) VALUES ($1, $2, $3, $4, $5, $6, 'unassigned_pending_agreement', 'application', 'pending_review')
                 RETURNING *`,
                [
                  `BRV-INV-${Math.floor(1000 + Math.random() * 9000)}`,
                  userId,
                  membership.id,
                  d.fullOrOrgName,
                  d.investorType,
                  d.preferredInvestmentCategory,
                ]
              )
            ).rows[0];

      const appRef = `INV-APP-${Math.floor(10000 + Math.random() * 90000)}`;
      const appRes = await client.query(
        `INSERT INTO investor_applications (
           application_ref, user_id, investor_id, full_or_org_name, email, mobile, address,
           investor_type, preferred_investment_category, proposed_contribution_amount,
           investment_interest, supporting_documents, application_status
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, 'submitted')
         RETURNING *`,
        [
          appRef,
          userId,
          investor.id,
          d.fullOrOrgName,
          normalizedEmail,
          d.mobile,
          d.address,
          d.investorType,
          d.preferredInvestmentCategory,
          d.proposedContributionAmount,
          d.investmentInterest,
          JSON.stringify(d.supportingDocuments),
        ]
      );

      // Notify Executive Management & Finance ONLY
      const mgrUsers = await client.query(
        `SELECT DISTINCT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.code IN ('admin', 'finance')`
      );
      for (const m of mgrUsers.rows) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, category)
           VALUES ($1, 'New Investor Application Submitted', $2, 'investors')`,
          [m.id, `${d.fullOrOrgName} submitted investor application ${appRef} for management review.`]
        );
      }

      return { userId, investor, application: appRes.rows[0], membership };
    });

    await recordAudit({
      userId: tx.userId,
      action: 'investor_application_submitted',
      entityType: 'investor_applications',
      entityId: tx.application.id,
      details: { applicationRef: tx.application.application_ref, status: 'submitted' },
    });

    const authSession = await buildAuthPayloadByUserId(tx.userId);
    res.status(201).json({
      message:
        'Investor application submitted for management review and due diligence. Investor relationships are activated only after approval, agreement execution, and contribution verification.',
      application: tx.application,
      investor: tx.investor,
      membership: tx.membership,
      token: authSession.token,
      user: authSession.user,
    });
  } catch (err: any) {
    console.error('Investor registration error:', err);
    res.status(err.statusCode || 500).json({ error: err.message || 'Unable to submit investor application.' });
  }
});

// ---------------------------------------------------------------------------
// STRICT SINGLE-INVESTOR PORTAL DASHBOARD (Section 5.4 & 5.6 Privacy)
// Investors NEVER see any other investor's personal details or contributions!
// ---------------------------------------------------------------------------
router.get('/dashboard', requireAuth, requireRole('investor', 'admin'), async (req, res) => {
  try {
    // Strictly isolate to the calling user's investor record — NEVER expose other investors here
    const userId = req.user!.id;
    const [invRes, appsRes, disclosuresRes, notifRes, mgrRes] = await Promise.all([
      pool.query(
        `SELECT i.*, m.membership_code, m.status AS membership_status, m.start_date, m.expiry_date,
                u_mgr.full_name AS assigned_manager_name, u_mgr.email AS assigned_manager_email
         FROM investors i
         LEFT JOIN memberships m ON m.id = i.membership_id
         LEFT JOIN users u_mgr ON u_mgr.id = i.assigned_manager_id
         WHERE i.user_id = $1
         LIMIT 1`,
        [userId]
      ),
      pool.query(
        `SELECT * FROM investor_applications WHERE user_id = $1 ORDER BY created_at DESC`,
        [userId]
      ),
      pool.query(`SELECT value FROM business_settings WHERE key = 'investor_program_disclosures'`),
      pool.query(`SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`, [userId]),
      pool.query(
        `SELECT u.full_name, u.email, u.phone, r.name AS role_name
         FROM users u JOIN roles r ON r.id = u.role_id
         WHERE r.code IN ('admin', 'finance') AND u.is_active = TRUE
         ORDER BY u.id ASC LIMIT 3`
      ),
    ]);

    const investor = invRes.rows[0] ?? null;
    let contributions: any[] = [];
    let records: any[] = [];

    if (investor) {
      const [cRes, rRes] = await Promise.all([
        pool.query(
          `SELECT * FROM investor_contributions
           WHERE investor_id = $1
           ORDER BY contribution_date DESC, id DESC`,
          [investor.id]
        ),
        pool.query(
          `SELECT * FROM investor_records
           WHERE is_authorized_for_investor = TRUE
             AND (investor_id = $1 OR investor_id IS NULL)
           ORDER BY created_at DESC`,
          [investor.id]
        ),
      ]);
      contributions = cRes.rows;
      records = rRes.rows;
    }

    res.json({
      investor,
      applications: appsRes.rows,
      contributions,
      authorizedRecords: records,
      notifications: notifRes.rows,
      managementContacts: mgrRes.rows,
      disclosures: disclosuresRes.rows[0]?.value ?? { legalStructures: [], disclosureNote: '' },
    });
  } catch (err) {
    console.error('Investor dashboard error:', err);
    res.status(500).json({ error: 'Unable to load investor dashboard.' });
  }
});

export default router;
