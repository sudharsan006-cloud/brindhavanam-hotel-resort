import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole, userHasAnyRole } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { recordAudit } from '../services/auditService.js';

const router = Router();
router.use(
  requireAuth,
  requireRole('admin', 'finance', 'marketing', 'front_office', 'concierge', 'operator')
);

function genCode(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

// ---------------------------------------------------------------------------
// 1. OVERVIEW METRICS & FULL 15-SECTION WORKSPACE DATASET
// ---------------------------------------------------------------------------
router.get('/overview', async (req, res) => {
  try {
    const canViewInvestorData = userHasAnyRole(req.user, ['admin', 'finance']);

    const [
      membershipsRes,
      plansRes,
      benefitsRes,
      ownerMembershipsRes,
      ownerDocsRes,
      paymentsRes,
      renewalsRes,
      supportRes,
      auditRes,
      settingsRes,
      ownerAvailAlertsRes,
    ] = await Promise.all([
      pool.query(
        `SELECT m.*, to_char(m.start_date, 'YYYY-MM-DD') AS start_date,
                to_char(m.expiry_date, 'YYYY-MM-DD') AS expiry_date,
                to_char(m.renewal_date, 'YYYY-MM-DD') AS renewal_date,
                mp.plan_name, mp.plan_code, mp.price AS plan_price, mp.duration_days,
                u.full_name, u.email, u.phone
         FROM memberships m
         JOIN membership_plans mp ON mp.id = m.plan_id
         JOIN users u ON u.id = m.user_id
         ORDER BY m.created_at DESC, m.id DESC`
      ),
      pool.query(`SELECT * FROM membership_plans ORDER BY sort_order ASC, id ASC`),
      pool.query(
        `SELECT mb.*, mp.plan_name, mp.tier
         FROM membership_benefits mb
         JOIN membership_plans mp ON mp.id = mb.plan_id
         ORDER BY mb.plan_id ASC, mb.discount_percent DESC, mb.id ASC`
      ),
      pool.query(
        `SELECT pom.*, m.membership_code, m.status AS membership_status,
                po.owner_name, po.email AS owner_email, po.phone AS owner_phone, po.kyc_status, po.user_id AS owner_user_id,
                p.property_code, p.name AS property_name, p.destination, p.listing_status, p.onboarding_stage,
                p.owner_availability_status, p.total_units, p.base_nightly_rate
         FROM property_owner_memberships pom
         JOIN memberships m ON m.id = pom.membership_id
         JOIN property_owners po ON po.id = pom.owner_id
         JOIN properties p ON p.id = pom.property_id
         ORDER BY pom.created_at DESC`
      ),
      pool.query(
        `SELECT pod.*, p.name AS property_name, p.property_code, po.owner_name
         FROM property_owner_documents pod
         JOIN properties p ON p.id = pod.property_id
         JOIN property_owners po ON po.id = pod.owner_id
         ORDER BY pod.created_at DESC`
      ),
      pool.query(
        `SELECT mp.*, u.full_name, u.email, m.membership_code, pl.plan_name
         FROM membership_payments mp
         JOIN users u ON u.id = mp.user_id
         LEFT JOIN memberships m ON m.id = mp.membership_id
         LEFT JOIN membership_plans pl ON pl.id = mp.plan_id
         WHERE ($1::boolean = TRUE OR mp.payment_category <> 'approved_investor_contribution')
         ORDER BY mp.created_at DESC`,
        [canViewInvestorData]
      ),
      pool.query(
        `SELECT mrh.*, m.membership_code, m.membership_type, u.full_name,
                p1.plan_name AS previous_plan_name, p2.plan_name AS new_plan_name,
                to_char(mrh.previous_expiry_date, 'YYYY-MM-DD') AS previous_expiry_date,
                to_char(mrh.new_expiry_date, 'YYYY-MM-DD') AS new_expiry_date
         FROM membership_renewal_history mrh
         JOIN memberships m ON m.id = mrh.membership_id
         JOIN users u ON u.id = m.user_id
         LEFT JOIN membership_plans p1 ON p1.id = mrh.previous_plan_id
         LEFT JOIN membership_plans p2 ON p2.id = mrh.new_plan_id
         ORDER BY mrh.created_at DESC`
      ),
      pool.query(
        `SELECT mst.*, u.full_name, u.email, m.membership_code
         FROM member_support_tickets mst
         JOIN users u ON u.id = mst.user_id
         LEFT JOIN memberships m ON m.id = mst.membership_id
         ORDER BY mst.created_at DESC`
      ),
      pool.query(
        `SELECT al.*, u.full_name AS actor_name
         FROM audit_logs al
         LEFT JOIN users u ON u.id = al.user_id
         WHERE al.entity_type IN ('memberships', 'membership_plans', 'membership_benefits', 'investor_applications', 'investors', 'investor_contributions', 'property_owner_memberships', 'property_availability_calendar', 'properties')
         ORDER BY al.created_at DESC LIMIT 40`
      ),
      pool.query(
        `SELECT key, value FROM business_settings
         WHERE key IN ('membership_grace_period_days', 'property_owner_configurable_benefits', 'investor_program_disclosures', 'membership_comparison_matrix')`
      ),
      pool.query(
        `SELECT pac.*, to_char(pac.calendar_date, 'YYYY-MM-DD') AS date_str, p.name AS property_name, p.property_code
         FROM property_availability_calendar pac
         JOIN properties p ON p.id = pac.property_id
         WHERE pac.calendar_date >= CURRENT_DATE
         ORDER BY pac.calendar_date ASC LIMIT 60`
      ),
    ]);

    // Strictly isolate confidential investor records to admin & finance roles only
    let investorApplications: any[] = [];
    let investors: any[] = [];
    let investorContributions: any[] = [];
    let investorRecords: any[] = [];
    let investorMetricsCounts = { apps: 0, activeInvestors: 0 };

    if (canViewInvestorData) {
      const [appQ, invQ, contribQ, recQ] = await Promise.all([
        pool.query(`SELECT * FROM investor_applications ORDER BY created_at DESC`),
        pool.query(
          `SELECT i.*, u.email, u.phone, m.membership_code, m.status AS membership_status,
                  COALESCE((SELECT SUM(ic.amount) FROM investor_contributions ic WHERE ic.investor_id = i.id AND ic.verification_status = 'verified'), 0)::numeric AS total_verified_contribution
           FROM investors i
           JOIN users u ON u.id = i.user_id
           LEFT JOIN memberships m ON m.id = i.membership_id
           ORDER BY i.created_at DESC`
        ),
        pool.query(
          `SELECT ic.*, i.entity_name, i.investor_code
           FROM investor_contributions ic
           JOIN investors i ON i.id = ic.investor_id
           ORDER BY ic.created_at DESC`
        ),
        pool.query(
          `SELECT ir.*, i.entity_name
           FROM investor_records ir
           LEFT JOIN investors i ON i.id = ir.investor_id
           ORDER BY ir.created_at DESC`
        ),
      ]);
      investorApplications = appQ.rows;
      investors = invQ.rows;
      investorContributions = contribQ.rows;
      investorRecords = recQ.rows;
      investorMetricsCounts = {
        apps: investorApplications.length,
        activeInvestors: investors.filter((inv) => inv.relationship_status === 'active').length,
      };
    } else {
      const [appCountQ, invCountQ] = await Promise.all([
        pool.query(`SELECT COUNT(*)::int AS cnt FROM investor_applications`),
        pool.query(`SELECT COUNT(*)::int AS cnt FROM investors WHERE relationship_status = 'active'`),
      ]);
      investorMetricsCounts = {
        apps: appCountQ.rows[0].cnt,
        activeInvestors: invCountQ.rows[0].cnt,
      };
    }

    const allMemberships = membershipsRes.rows;
    const paidGuest = allMemberships.filter((m) => m.membership_type === 'guest');
    const activePaid = paidGuest.filter((m) => m.status === 'active');
    const expiredCount = allMemberships.filter((m) => m.status === 'expired').length;
    const pendingPayments = paymentsRes.rows.filter((p) => p.payment_status === 'pending').length;

    // Guest Membership Revenue strictly excludes approved_investor_contribution!
    const guestRevRes = await pool.query(
      `SELECT COALESCE(SUM(amount), 0)::numeric AS total
       FROM membership_payments
       WHERE payment_status = 'successful'
         AND payment_category IN ('guest_membership_payment', 'membership_renewal', 'membership_upgrade', 'other_membership_payment')`
    );
    const renewalsCount = renewalsRes.rows.filter((r) => r.action_type === 'renewal').length;
    const renewableDenominator = Math.max(1, activePaid.length + expiredCount);
    const renewalRate =
      paidGuest.length > 0 ? Number(Math.min(100, (renewalsCount / renewableDenominator) * 100).toFixed(2)) : 0;

    const metrics = {
      totalMembers: allMemberships.length,
      propertyOwnerMembers: ownerMembershipsRes.rows.length,
      standardMembers: paidGuest.filter((m) => m.tier.toLowerCase() === 'standard').length,
      goldMembers: paidGuest.filter((m) => m.tier.toLowerCase() === 'gold').length,
      premiumMembers: paidGuest.filter((m) => m.tier.toLowerCase() === 'premium').length,
      investorApplications: investorMetricsCounts.apps,
      activeInvestors: investorMetricsCounts.activeInvestors,
      activePaidMemberships: activePaid.length,
      expiredMemberships: expiredCount,
      pendingMembershipPayments: pendingPayments,
      membershipRevenue: Number(guestRevRes.rows[0].total),
      membershipRenewalRate: renewalRate,
    };

    const settings: Record<string, any> = {};
    for (const row of settingsRes.rows) settings[row.key] = row.value;

    res.json({
      canViewInvestorData,
      metrics,
      memberships: allMemberships,
      plans: plansRes.rows.map((p) => ({ ...p, price: Number(p.price) })),
      benefits: benefitsRes.rows,
      ownerMemberships: ownerMembershipsRes.rows,
      ownerDocuments: ownerDocsRes.rows,
      ownerCalendarBlocks: ownerAvailAlertsRes.rows,
      investorApplications,
      investors,
      investorContributions,
      investorRecords,
      payments: paymentsRes.rows,
      renewalHistory: renewalsRes.rows,
      supportTickets: supportRes.rows,
      auditLogs: auditRes.rows,
      config: {
        gracePeriodDays: Number(settings.membership_grace_period_days?.days ?? 7),
        ownerBenefits: settings.property_owner_configurable_benefits ?? { items: [], disclaimer: '' },
        investorDisclosures: settings.investor_program_disclosures ?? { legalStructures: [], disclosureNote: '' },
        comparisonMatrix: settings.membership_comparison_matrix?.rows ?? [],
      },
    });
  } catch (err) {
    console.error('Admin membership overview error:', err);
    res.status(500).json({ error: 'Unable to load Membership Management workspace.' });
  }
});

// ---------------------------------------------------------------------------
// PLANS & CONFIG MANAGEMENT (Rules 4 & 15)
// ---------------------------------------------------------------------------
const planSchema = z.object({
  planName: z.string().min(2).max(120),
  membershipType: z.enum(['guest', 'property_owner', 'investor']).default('guest'),
  tier: z.string().min(2).max(40),
  tagline: z.string().max(220).optional(),
  description: z.string().min(5),
  price: z.coerce.number().min(0),
  currency: z.string().default('INR'),
  durationDays: z.coerce.number().int().min(1).default(365),
  durationLabel: z.string().min(2).max(60).default('12 Months'),
  benefits: z.array(z.string()).default([]),
  eligibilityNotes: z.string().optional(),
  status: z.enum(['active', 'inactive', 'draft']).default('active'),
});

router.post('/plans', requireRole('admin', 'marketing', 'finance'), validateBody(planSchema), async (req, res) => {
  const d = req.body;
  const code = `PLN-${d.tier.toUpperCase().slice(0, 4)}-${Math.floor(10 + Math.random() * 90)}`;
  const inserted = await pool.query(
    `INSERT INTO membership_plans (
       plan_code, plan_name, membership_type, tier, tagline, description,
       price, currency, duration_days, duration_label, benefits, eligibility_notes, status
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13)
     RETURNING *`,
    [
      code,
      d.planName,
      d.membershipType,
      d.tier,
      d.tagline ?? null,
      d.description,
      d.price,
      d.currency,
      d.durationDays,
      d.durationLabel,
      JSON.stringify(d.benefits),
      d.eligibilityNotes ?? null,
      d.status,
    ]
  );
  await recordAudit({ userId: req.user!.id, action: 'membership_plan_created', entityType: 'membership_plans', entityId: inserted.rows[0].id });
  res.status(201).json(inserted.rows[0]);
});

router.put('/plans/:id', requireRole('admin', 'marketing', 'finance'), async (req, res) => {
  const id = Number(req.params.id);
  const { planName, tagline, description, price, durationDays, durationLabel, benefits, eligibilityNotes, status } = req.body;
  const updated = await pool.query(
    `UPDATE membership_plans
     SET plan_name = COALESCE($1, plan_name),
         tagline = COALESCE($2, tagline),
         description = COALESCE($3, description),
         price = COALESCE($4, price),
         duration_days = COALESCE($5, duration_days),
         duration_label = COALESCE($6, duration_label),
         benefits = COALESCE($7::jsonb, benefits),
         eligibility_notes = COALESCE($8, eligibility_notes),
         status = COALESCE($9, status),
         updated_at = NOW()
     WHERE id = $10
     RETURNING *`,
    [
      planName ?? null,
      tagline ?? null,
      description ?? null,
      price !== undefined ? Number(price) : null,
      durationDays !== undefined ? Number(durationDays) : null,
      durationLabel ?? null,
      Array.isArray(benefits) ? JSON.stringify(benefits) : null,
      eligibilityNotes ?? null,
      status ?? null,
      id,
    ]
  );
  if (updated.rowCount === 0) {
    res.status(404).json({ error: 'Plan not found' });
    return;
  }
  await recordAudit({
    userId: req.user!.id,
    action: 'membership_plan_updated',
    entityType: 'membership_plans',
    entityId: id,
    details: { price, status },
  });
  res.json(updated.rows[0]);
});

// Configurable Benefits Engine Rules CRUD
const benefitSchema = z.object({
  planId: z.coerce.number().int().positive(),
  benefitName: z.string().min(2).max(160),
  benefitType: z.enum([
    'discount_percent',
    'complimentary_service',
    'dining_privilege',
    'leisure_privilege',
    'priority_booking',
    'package_access',
    'room_upgrade',
    'owner_support',
    'other',
  ]),
  description: z.string().optional(),
  discountPercent: z.coerce.number().min(0).max(100).default(0),
  benefitValue: z.string().max(140).optional(),
  usageLimit: z.union([z.coerce.number().int().positive(), z.null()]).optional(),
  applicableService: z.enum([
    'all',
    'room_accommodation',
    'food_beverage',
    'leisure_experiences',
    'events_banquets',
    'packages',
    'ancillary',
    'owner_network',
  ]),
  eligibleRoomCategories: z.array(z.coerce.number().int()).default([]),
  reservationPriority: z.coerce.number().int().default(0),
  upgradeEligible: z.boolean().default(false),
  renewalEligible: z.boolean().default(true),
  bookingConditions: z.string().optional(),
  stackableWithPromo: z.boolean().default(false),
  status: z.enum(['active', 'inactive']).default('active'),
});

router.post('/benefits', requireRole('admin', 'marketing'), validateBody(benefitSchema), async (req, res) => {
  const d = req.body;
  const code = genCode('BEN');
  const inserted = await pool.query(
    `INSERT INTO membership_benefits (
       plan_id, benefit_code, benefit_name, benefit_type, description,
       discount_percent, benefit_value, usage_limit, applicable_service,
       eligible_room_categories, reservation_priority, upgrade_eligible,
       renewal_eligible, booking_conditions, stackable_with_promo, status
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16)
     RETURNING *`,
    [
      d.planId,
      code,
      d.benefitName,
      d.benefitType,
      d.description ?? null,
      d.discountPercent,
      d.benefitValue ?? null,
      d.usageLimit ?? null,
      d.applicableService,
      JSON.stringify(d.eligibleRoomCategories),
      d.reservationPriority,
      d.upgradeEligible,
      d.renewalEligible,
      d.bookingConditions ?? null,
      d.stackableWithPromo,
      d.status,
    ]
  );
  await recordAudit({ userId: req.user!.id, action: 'membership_benefit_created', entityType: 'membership_benefits', entityId: inserted.rows[0].id });
  res.status(201).json(inserted.rows[0]);
});

router.put('/benefits/:id', requireRole('admin', 'marketing'), async (req, res) => {
  const id = Number(req.params.id);
  const d = req.body;
  const updated = await pool.query(
    `UPDATE membership_benefits
     SET benefit_name = COALESCE($1, benefit_name),
         discount_percent = COALESCE($2, discount_percent),
         benefit_value = COALESCE($3, benefit_value),
         usage_limit = $4,
         applicable_service = COALESCE($5, applicable_service),
         stackable_with_promo = COALESCE($6, stackable_with_promo),
         status = COALESCE($7, status),
         updated_at = NOW()
     WHERE id = $8
     RETURNING *`,
    [
      d.benefitName ?? null,
      d.discountPercent !== undefined ? Number(d.discountPercent) : null,
      d.benefitValue ?? null,
      d.usageLimit === '' || d.usageLimit === null || d.usageLimit === undefined ? null : Number(d.usageLimit),
      d.applicableService ?? null,
      d.stackableWithPromo !== undefined ? Boolean(d.stackableWithPromo) : null,
      d.status ?? null,
      id,
    ]
  );
  await recordAudit({ userId: req.user!.id, action: 'membership_benefit_updated', entityType: 'membership_benefits', entityId: id });
  res.json(updated.rows[0]);
});

// Configurable ecosystem matrix, grace period, owner benefits & disclosures
router.put('/config', requireRole('admin', 'marketing'), async (req, res) => {
  const { gracePeriodDays, ownerBenefits, comparisonMatrix, investorDisclosures } = req.body;
  if (gracePeriodDays !== undefined) {
    await pool.query(
      `UPDATE business_settings SET value = $1::jsonb, updated_by = $2, updated_at = NOW() WHERE key = 'membership_grace_period_days'`,
      [JSON.stringify({ days: Number(gracePeriodDays) }), req.user!.id]
    );
  }
  if (ownerBenefits) {
    await pool.query(
      `UPDATE business_settings SET value = $1::jsonb, updated_by = $2, updated_at = NOW() WHERE key = 'property_owner_configurable_benefits'`,
      [JSON.stringify(ownerBenefits), req.user!.id]
    );
  }
  if (comparisonMatrix) {
    await pool.query(
      `UPDATE business_settings SET value = $1::jsonb, updated_by = $2, updated_at = NOW() WHERE key = 'membership_comparison_matrix'`,
      [JSON.stringify({ rows: comparisonMatrix }), req.user!.id]
    );
  }
  if (investorDisclosures && userHasAnyRole(req.user, ['admin'])) {
    await pool.query(
      `UPDATE business_settings SET value = $1::jsonb, updated_by = $2, updated_at = NOW() WHERE key = 'investor_program_disclosures'`,
      [JSON.stringify(investorDisclosures), req.user!.id]
    );
  }
  await recordAudit({ userId: req.user!.id, action: 'membership_config_updated', entityType: 'memberships', details: { updatedKeys: Object.keys(req.body) } });
  res.json({ updated: true });
});

// ---------------------------------------------------------------------------
// PROPERTY OWNER VERIFICATION, INSPECTION & APPROVAL
// ---------------------------------------------------------------------------
router.patch('/owners/:id/review', requireRole('admin', 'marketing', 'front_office'), async (req, res) => {
  const pomId = Number(req.params.id);
  const { verificationStatus, approvalStatus, inspectionNotes } = req.body;

  if (['approved', 'rejected'].includes(approvalStatus) && !userHasAnyRole(req.user, ['admin'])) {
    res.status(403).json({ error: 'Only Executive Management (admin) can grant final approval or rejection for Property Owner Memberships.' });
    return;
  }

  const updated = await withTransaction(async (client) => {
    const curQ = await client.query('SELECT * FROM property_owner_memberships WHERE id = $1', [pomId]);
    if (curQ.rowCount === 0) throw Object.assign(new Error('Owner membership link not found'), { statusCode: 404 });
    const cur = curQ.rows[0];

    const isApproved = approvalStatus === 'approved';
    const uRes = await client.query(
      `UPDATE property_owner_memberships
       SET verification_status = COALESCE($1, verification_status),
           approval_status = COALESCE($2, approval_status),
           inspection_notes = COALESCE($3, inspection_notes),
           approved_by = COALESCE($4, approved_by),
           approved_at = COALESCE($5::timestamptz, approved_at),
           updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [
        verificationStatus ?? null,
        approvalStatus ?? null,
        inspectionNotes ?? null,
        isApproved ? req.user!.id : null,
        isApproved ? new Date().toISOString() : null,
        pomId,
      ]
    );

    if (approvalStatus === 'approved') {
      await client.query(
        `UPDATE properties
         SET onboarding_stage = 'published', verification_status = 'verified', listing_status = 'published', updated_at = NOW()
         WHERE id = $1`,
        [cur.property_id]
      );
      await client.query(`UPDATE property_owners SET kyc_status = 'verified' WHERE id = $1`, [cur.owner_id]);
      await client.query(`UPDATE memberships SET status = 'active', updated_at = NOW() WHERE id = $1`, [cur.membership_id]);
      const poUser = await client.query(`SELECT user_id FROM property_owners WHERE id = $1`, [cur.owner_id]);
      if (poUser.rows[0]?.user_id) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, category)
           VALUES ($1, 'Property Approved & Published', 'Your property passed inspection and is now published in Brindhavanam inventory.', 'partners')`,
          [poUser.rows[0].user_id]
        );
      }
    } else if (approvalStatus === 'rejected') {
      await client.query(
        `UPDATE properties SET onboarding_stage = 'rejected', verification_status = 'rejected', listing_status = 'rejected', updated_at = NOW() WHERE id = $1`,
        [cur.property_id]
      );
    }

    return uRes.rows[0];
  });

  await recordAudit({
    userId: req.user!.id,
    action: 'owner_membership_reviewed',
    entityType: 'property_owner_memberships',
    entityId: pomId,
    details: { verificationStatus, approvalStatus },
  });
  res.json(updated);
});

router.patch('/owner-documents/:docId', requireRole('admin', 'front_office', 'marketing'), async (req, res) => {
  const docId = Number(req.params.docId);
  const { verificationStatus, notes } = req.body;
  const upd = await pool.query(
    `UPDATE property_owner_documents
     SET verification_status = $1, notes = COALESCE($2, notes), verified_by = $3
     WHERE id = $4 RETURNING *`,
    [verificationStatus, notes ?? null, req.user!.id, docId]
  );
  res.json(upd.rows[0]);
});

// ---------------------------------------------------------------------------
// STRICT INVESTOR WORKFLOW MANAGEMENT (Admin & Finance ONLY)
// ---------------------------------------------------------------------------
router.patch('/investor-applications/:id', requireRole('admin', 'finance'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const {
      applicationStatus,
      dueDiligenceNotes,
      proposalSummary,
      agreementReference,
      reviewNotes,
      legalStructure,
    } = req.body;

    if (['approved', 'rejected'].includes(applicationStatus) && !userHasAnyRole(req.user, ['admin'])) {
      res.status(403).json({ error: 'Only Executive Management (admin) can finalize investor approval or rejection.' });
      return;
    }

    const updated = await withTransaction(async (client) => {
      const appQ = await client.query('SELECT * FROM investor_applications WHERE id = $1', [id]);
      if (appQ.rowCount === 0) throw Object.assign(new Error('Investor application not found'), { statusCode: 404 });
      const app = appQ.rows[0];

      const isAppApproved = applicationStatus === 'approved';
      const uApp = await client.query(
        `UPDATE investor_applications
         SET application_status = COALESCE($1, application_status),
             due_diligence_notes = COALESCE($2, due_diligence_notes),
             proposal_summary = COALESCE($3, proposal_summary),
             agreement_reference = COALESCE($4, agreement_reference),
             review_notes = COALESCE($5, review_notes),
             reviewed_by = $6,
             approval_date = COALESCE($7::timestamptz, approval_date),
             updated_at = NOW()
         WHERE id = $8
         RETURNING *`,
        [
          applicationStatus ?? null,
          dueDiligenceNotes ?? null,
          proposalSummary ?? null,
          agreementReference ?? null,
          reviewNotes ?? null,
          req.user!.id,
          isAppApproved ? new Date().toISOString() : null,
          id,
        ]
      );

      if (app.investor_id) {
        const nextStage =
          applicationStatus === 'approved'
            ? 'approved_investor'
            : applicationStatus === 'rejected'
            ? 'rejected'
            : 'application';
        const nextStatus =
          applicationStatus === 'approved'
            ? 'approved'
            : applicationStatus === 'rejected'
            ? 'rejected'
            : 'pending_review';
        await client.query(
          `UPDATE investors
           SET relationship_stage = $1,
               relationship_status = $2,
               legal_structure = COALESCE($3, legal_structure),
               approved_by = COALESCE($4, approved_by),
               approved_at = COALESCE($5::timestamptz, approved_at),
               updated_at = NOW()
           WHERE id = $6`,
          [
            nextStage,
            nextStatus,
            legalStructure ?? null,
            nextStatus === 'approved' ? req.user!.id : null,
            nextStatus === 'approved' ? new Date().toISOString() : null,
            app.investor_id,
          ]
        );
      }

      if (app.user_id && applicationStatus) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, category)
           VALUES ($1, 'Investor Application Status Updated', $2, 'investors')`,
          [app.user_id, `Application ${app.application_ref} updated to status: ${applicationStatus.replace(/_/g, ' ')}.`]
        );
      }

      return uApp.rows[0];
    });

    await recordAudit({
      userId: req.user!.id,
      action: 'investor_application_updated',
      entityType: 'investor_applications',
      entityId: id,
      details: { applicationStatus, legalStructure },
    });

    res.json(updated);
  } catch (err: any) {
    console.error('Investor application review error:', err);
    res.status(err.statusCode || 500).json({ error: err.message || 'Unable to update investor application.' });
  }
});

const contributionSchema = z.object({
  amount: z.coerce.number().positive(),
  contributionDate: z.string().optional(),
  investmentCategory: z.string().min(2).max(120),
  agreementReference: z.string().min(2).max(160),
  arrangementStructure: z.enum([
    'equity',
    'debt',
    'partnership_contribution',
    'revenue_participation',
    'custom_legal_arrangement',
  ]),
  reportingPeriod: z.string().max(80).optional(),
  transactionReference: z.string().min(2).max(120),
  notes: z.string().max(600).optional(),
});

router.post('/investors/:id/contributions', requireRole('admin', 'finance'), validateBody(contributionSchema), async (req, res) => {
  try {
    const investorId = Number(req.params.id);
    const d = req.body;

    const tx = await withTransaction(async (client) => {
      const invQ = await client.query('SELECT * FROM investors WHERE id = $1', [investorId]);
      if (invQ.rowCount === 0) throw Object.assign(new Error('Investor not found'), { statusCode: 404 });
      const inv = invQ.rows[0];

      const planQ = await client.query(`SELECT id FROM membership_plans WHERE plan_code = 'PLN-INV-PROG' LIMIT 1`);
      const payRef = genCode('PAY-INV');
      // Category: approved_investor_contribution — strictly NOT added to revenue_records!
      const payRes = await client.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference,
           related_agreement, verified_by
         ) VALUES ($1, $2, $3, $4, 'approved_investor_contribution', $5, 'INR', 'bank_wire_rtgs', 'successful', $6, $7, $8)
         RETURNING *`,
        [
          payRef,
          inv.user_id,
          inv.membership_id,
          planQ.rows[0]?.id ?? null,
          d.amount,
          d.transactionReference,
          d.agreementReference,
          req.user!.id,
        ]
      );

      const contribRef = `CONTRIB-${Math.floor(10000 + Math.random() * 90000)}`;
      const cRes = await client.query(
        `INSERT INTO investor_contributions (
           contribution_ref, investor_id, payment_id, amount, currency,
           contribution_date, investment_category, agreement_reference,
           arrangement_structure, reporting_period, verification_status, verified_by, verified_at, notes
         ) VALUES (
           $1, $2, $3, $4, 'INR', COALESCE($5::date, CURRENT_DATE), $6, $7, $8, $9, 'verified', $10, NOW(), $11
         ) RETURNING *`,
        [
          contribRef,
          investorId,
          payRes.rows[0].id,
          d.amount,
          d.contributionDate ?? null,
          d.investmentCategory,
          d.agreementReference,
          d.arrangementStructure,
          d.reportingPeriod ?? inv.reporting_period ?? 'FY 2026-27',
          req.user!.id,
          d.notes ?? null,
        ]
      );

      await client.query(
        `UPDATE investors
         SET relationship_stage = CASE WHEN relationship_stage = 'active_relationship' THEN 'active_relationship' ELSE 'contribution_recorded' END,
             legal_structure = $1,
             reporting_period = COALESCE($2, reporting_period),
             updated_at = NOW()
         WHERE id = $3`,
        [d.arrangementStructure, d.reportingPeriod ?? null, investorId]
      );

      await client.query(
        `INSERT INTO notifications (user_id, title, message, category)
         VALUES ($1, 'Verified Capital Contribution Recorded', $2, 'investors')`,
        [inv.user_id, `Contribution ${contribRef} under agreement ${d.agreementReference} has been verified and recorded.`]
      );

      return cRes.rows[0];
    });

    await recordAudit({
      userId: req.user!.id,
      action: 'investor_contribution_recorded',
      entityType: 'investor_contributions',
      entityId: tx.id,
      details: { amount: d.amount, agreementReference: d.agreementReference },
    });

    res.status(201).json(tx);
  } catch (err: any) {
    console.error('Investor contribution error:', err);
    res.status(err.statusCode || 500).json({ error: err.message || 'Unable to record investor contribution.' });
  }
});

router.patch('/investors/:id/activate', requireRole('admin'), async (req, res) => {
  const investorId = Number(req.params.id);
  const { legalStructure, reportingPeriod } = req.body;
  const tx = await withTransaction(async (client) => {
    const iRes = await client.query(
      `UPDATE investors
       SET relationship_stage = 'active_relationship',
           relationship_status = 'active',
           legal_structure = COALESCE($1, legal_structure),
           reporting_period = COALESCE($2, reporting_period),
           activated_at = NOW(),
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [legalStructure ?? null, reportingPeriod ?? null, investorId]
    );
    if (iRes.rowCount === 0) throw Object.assign(new Error('Investor not found'), { statusCode: 404 });
    const inv = iRes.rows[0];
    if (inv.membership_id) {
      await client.query(
        `UPDATE memberships
         SET status = 'active', start_date = COALESCE(start_date, CURRENT_DATE),
             expiry_date = COALESCE(expiry_date, (CURRENT_DATE + INTERVAL '365 days')::date),
             updated_at = NOW()
         WHERE id = $1`,
        [inv.membership_id]
      );
    }
    await client.query(
      `INSERT INTO notifications (user_id, title, message, category)
       VALUES ($1, 'Investor Account Activated', 'Your Brindhavanam Investor Dashboard and authorized reporting vault are now active.', 'investors')`,
      [inv.user_id]
    );
    return inv;
  });

  await recordAudit({ userId: req.user!.id, action: 'investor_relationship_activated', entityType: 'investors', entityId: investorId });
  res.json(tx);
});

router.post('/investors/:id/records', requireRole('admin', 'finance'), async (req, res) => {
  const investorId = Number(req.params.id);
  const { recordType, title, referenceCode, reportingPeriod, summary, isAuthorized } = req.body;
  const inserted = await pool.query(
    `INSERT INTO investor_records (
       investor_id, record_type, title, reference_code, reporting_period, summary, is_authorized_for_investor, uploaded_by
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [investorId || null, recordType, title, referenceCode ?? null, reportingPeriod ?? null, summary, Boolean(isAuthorized), req.user!.id]
  );
  await recordAudit({ userId: req.user!.id, action: 'investor_record_published', entityType: 'investor_records', entityId: inserted.rows[0].id });
  res.status(201).json(inserted.rows[0]);
});

// ---------------------------------------------------------------------------
// MEMBERSHIP EXPIRY SWEEP, REMINDERS, STATUS & SUPPORT TICKETS
// ---------------------------------------------------------------------------
router.patch('/:id/status', requireRole('admin', 'front_office'), async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  const upd = await pool.query(
    `UPDATE memberships SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [status, id]
  );
  if (upd.rowCount === 0) {
    res.status(404).json({ error: 'Membership not found' });
    return;
  }
  await recordAudit({ userId: req.user!.id, action: `membership_status_${status}`, entityType: 'memberships', entityId: id });
  res.json(upd.rows[0]);
});

router.post('/send-expiry-reminders', requireRole('admin', 'marketing', 'front_office'), async (_req, res) => {
  const expSoon = await pool.query(
    `SELECT id, user_id, membership_code, expiry_date
     FROM memberships
     WHERE status = 'active' AND expiry_date IS NOT NULL AND expiry_date <= CURRENT_DATE + INTERVAL '30 days'`
  );
  for (const m of expSoon.rows) {
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, category)
       VALUES ($1, 'Membership Renewal Reminder', $2, 'membership')`,
      [m.user_id, `Your membership (${m.membership_code}) expires on ${String(m.expiry_date).slice(0, 10)}. Renew to retain continuous privileges.`]
    );
  }
  res.json({ remindersSent: expSoon.rows.length });
});

router.patch('/payments/:id', requireRole('admin', 'finance'), async (req, res) => {
  const id = Number(req.params.id);
  const { paymentStatus } = req.body;
  const upd = await pool.query(
    `UPDATE membership_payments SET payment_status = $1, verified_by = $2 WHERE id = $3 RETURNING *`,
    [paymentStatus, req.user!.id, id]
  );
  await recordAudit({ userId: req.user!.id, action: 'membership_payment_status_changed', entityType: 'membership_payments', entityId: id, details: { paymentStatus } });
  res.json(upd.rows[0]);
});

router.patch('/support/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { status, managementReply } = req.body;
  const upd = await pool.query(
    `UPDATE member_support_tickets
     SET status = COALESCE($1, status),
         management_reply = COALESCE($2, management_reply),
         assigned_to = $3,
         updated_at = NOW()
     WHERE id = $4 RETURNING *`,
    [status ?? null, managementReply ?? null, req.user!.id, id]
  );
  if (upd.rows[0]) {
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, category)
       VALUES ($1, 'Member Support Reply', $2, 'membership')`,
      [upd.rows[0].user_id, `Update on ${upd.rows[0].ticket_ref}: ${managementReply || status}`]
    );
  }
  res.json(upd.rows[0]);
});

export default router;
