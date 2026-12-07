import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { recordAudit } from '../services/auditService.js';

const router = Router();
router.use(requireAuth, requireRole('admin', 'marketing', 'front_office', 'partner_owner', 'aggregator'));

router.get('/properties', async (req, res) => {
  const isExternalPartner = ['partner_owner', 'aggregator'].includes(req.user!.roleCode);
  const result = await pool.query(
    `SELECT p.*, po.owner_name, po.company_name AS owner_company, ag.name AS aggregator_name, ag.partner_type,
            (SELECT COUNT(*)::int FROM rooms rm WHERE rm.property_id = p.id) AS rooms_count
     FROM properties p
     LEFT JOIN property_owners po ON po.id = p.owner_id
     LEFT JOIN aggregators ag ON ag.id = p.aggregator_id
     WHERE ($1::boolean = FALSE OR po.user_id = $2 OR ag.user_id = $2)
     ORDER BY p.is_flagship DESC, p.created_at DESC`,
    [isExternalPartner, req.user!.id]
  );
  res.json(result.rows);
});

const createPropertySchema = z.object({
  name: z.string().min(2).max(180),
  ownershipType: z.enum(['brindhavanam_owned', 'brindhavanam_managed', 'partner_aggregated']).default('partner_aggregated'),
  ownerId: z.coerce.number().int().optional(),
  aggregatorId: z.coerce.number().int().optional(),
  category: z.string().min(2).max(80),
  destination: z.string().min(2).max(120),
  locationAddress: z.string().min(4).max(400),
  description: z.string().min(10),
  accommodationSummary: z.string().optional(),
  facilities: z.array(z.string()).default([]),
  baseNightlyRate: z.coerce.number().min(0),
  totalUnits: z.coerce.number().int().min(1).default(1),
  ownerContactName: z.string().optional(),
  ownerContactPhone: z.string().optional(),
  ownerContactEmail: z.string().optional(),
});

router.post('/properties', validateBody(createPropertySchema), async (req, res) => {
  const d = req.body;
  const code = `${d.ownershipType === 'partner_aggregated' ? 'PART' : 'BRIND'}-${Math.floor(1000 + Math.random() * 9000)}`;
  const result = await pool.query(
    `INSERT INTO properties (
       property_code, name, ownership_type, owner_id, aggregator_id, category,
       destination, location_address, description, accommodation_summary,
       facilities, images, base_nightly_rate, total_units,
       owner_contact_name, owner_contact_phone, owner_contact_email,
       onboarding_stage, verification_status, listing_status
     ) VALUES (
       $1, $2, $3, $4, $5, $6,
       $7, $8, $9, $10,
       $11::jsonb, '["/images/partner-estate.jpg"]'::jsonb, $12, $13,
       $14, $15, $16,
       'lead', 'pending', 'draft'
     ) RETURNING *`,
    [
      code,
      d.name,
      d.ownershipType,
      d.ownerId ?? null,
      d.aggregatorId ?? null,
      d.category,
      d.destination,
      d.locationAddress,
      d.description,
      d.accommodationSummary ?? '',
      JSON.stringify(d.facilities),
      d.baseNightlyRate,
      d.totalUnits,
      d.ownerContactName ?? null,
      d.ownerContactPhone ?? null,
      d.ownerContactEmail ?? null,
    ]
  );
  res.status(201).json(result.rows[0]);
});

const stageUpdateSchema = z.object({
  onboardingStage: z.enum([
    'lead',
    'owner_contacted',
    'info_collected',
    'verification',
    'inventory_added',
    'management_approval',
    'published',
    'rejected',
  ]),
  verificationStatus: z.enum(['pending', 'in_review', 'verified', 'rejected']).optional(),
  listingStatus: z.enum(['draft', 'pending_approval', 'published', 'paused', 'rejected']).optional(),
});

router.patch('/properties/:id/stage', requireRole('admin', 'marketing'), validateBody(stageUpdateSchema), async (req, res) => {
  const id = Number(req.params.id);
  const { onboardingStage, verificationStatus, listingStatus } = req.body;

  if (['published', 'rejected'].includes(onboardingStage) && req.user!.roleCode !== 'admin') {
    res.status(403).json({ error: 'Only Executive Management (admin) can approve, publish, or reject partner properties.' });
    return;
  }

  const autoVerify =
    verificationStatus ??
    (onboardingStage === 'published'
      ? 'verified'
      : onboardingStage === 'rejected'
      ? 'rejected'
      : onboardingStage === 'verification'
      ? 'in_review'
      : undefined);

  const autoListing =
    listingStatus ??
    (onboardingStage === 'published'
      ? 'published'
      : onboardingStage === 'rejected'
      ? 'rejected'
      : onboardingStage === 'management_approval'
      ? 'pending_approval'
      : undefined);

  const result = await pool.query(
    `UPDATE properties
     SET onboarding_stage = $1,
         verification_status = COALESCE($2, verification_status),
         listing_status = COALESCE($3, listing_status),
         updated_at = NOW()
     WHERE id = $4
     RETURNING *`,
    [onboardingStage, autoVerify ?? null, autoListing ?? null, id]
  );

  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Property not found' });
    return;
  }

  await recordAudit({
    userId: req.user!.id,
    action: `property_stage_${onboardingStage}`,
    entityType: 'properties',
    entityId: id,
    details: { onboardingStage, verificationStatus: autoVerify, listingStatus: autoListing },
  });

  res.json(result.rows[0]);
});

router.get('/owners', requireRole('admin', 'marketing', 'front_office'), async (_req, res) => {
  const result = await pool.query(
    `SELECT po.*, (SELECT COUNT(*)::int FROM properties p WHERE p.owner_id = po.id) AS properties_count
     FROM property_owners po ORDER BY po.created_at DESC`
  );
  res.json(result.rows);
});

router.post('/owners', requireRole('admin', 'marketing'), async (req, res) => {
  const { ownerName, companyName, email, phone, address, kycStatus, notes } = req.body;
  const result = await pool.query(
    `INSERT INTO property_owners (owner_name, company_name, email, phone, address, kyc_status, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [ownerName, companyName ?? null, email, phone, address ?? null, kycStatus || 'pending', notes ?? null]
  );
  res.status(201).json(result.rows[0]);
});

router.get('/aggregators', requireRole('admin', 'marketing'), async (_req, res) => {
  const result = await pool.query(
    `SELECT ag.*, (SELECT COUNT(*)::int FROM properties p WHERE p.aggregator_id = ag.id) AS active_listings_count
     FROM aggregators ag ORDER BY ag.created_at DESC`
  );
  res.json(result.rows);
});

router.post('/aggregators', requireRole('admin', 'marketing'), async (req, res) => {
  const { name, partnerType, region, email, phone } = req.body;
  const result = await pool.query(
    `INSERT INTO aggregators (name, partner_type, region, email, phone)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [name, partnerType || 'aggregator', region ?? null, email, phone ?? null]
  );
  res.status(201).json(result.rows[0]);
});

export default router;
