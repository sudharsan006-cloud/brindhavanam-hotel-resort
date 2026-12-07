import { Router } from 'express';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { MANAGEMENT_ROLES, requireRole } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { getFinancialSummary } from '../services/financeService.js';
import { getHospitalityKpis } from '../services/kpiService.js';
import { recordAudit } from '../services/auditService.js';

const router = Router();
router.use(requireAuth, requireRole(...MANAGEMENT_ROLES));

function defaultDateRange(req: any): { startDate: string; endDate: string; propertyId?: number } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 89);
  const startDate = typeof req.query.startDate === 'string' && req.query.startDate ? req.query.startDate : start.toISOString().slice(0, 10);
  const endDate = typeof req.query.endDate === 'string' && req.query.endDate ? req.query.endDate : end.toISOString().slice(0, 10);
  const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;
  return { startDate, endDate, propertyId };
}

// ---------------------------------------------------------------------------
// ANALYTICS & SUCCESS METRICS (Part 10)
// ---------------------------------------------------------------------------
router.get('/analytics', async (req, res) => {
  try {
    const { startDate, endDate, propertyId } = defaultDateRange(req);
    const kpis = await getHospitalityKpis(startDate, endDate, propertyId);

    const [deptStats, pipelineStats] = await Promise.all([
      pool.query(
        `SELECT d.name,
                (SELECT COUNT(*)::int FROM service_requests sr WHERE sr.department_id = d.id AND sr.status <> 'completed') AS open_tickets
         FROM departments d ORDER BY d.id ASC`
      ),
      pool.query(
        `SELECT onboarding_stage, COUNT(*)::int AS count FROM properties GROUP BY onboarding_stage`
      ),
    ]);

    res.json({
      kpis,
      departmentLoad: deptStats.rows,
      partnerPipeline: pipelineStats.rows,
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Unable to calculate hospitality analytics.' });
  }
});

// ---------------------------------------------------------------------------
// FINANCIAL MODEL (Part 7 — Strictly restricted to admin, finance, investor)
// ---------------------------------------------------------------------------
router.get('/financials', requireRole('admin', 'finance', 'investor'), async (req, res) => {
  try {
    const { startDate, endDate, propertyId } = defaultDateRange(req);
    const summary = await getFinancialSummary(startDate, endDate, propertyId);

    const [revenues, expenses, savedReports] = await Promise.all([
      pool.query(
        `SELECT rr.*, p.name AS property_name
         FROM revenue_records rr
         LEFT JOIN properties p ON p.id = rr.property_id
         WHERE rr.recorded_date BETWEEN $1::date AND $2::date
           AND ($3::int IS NULL OR rr.property_id = $3)
         ORDER BY rr.recorded_date DESC, rr.id DESC`,
        [startDate, endDate, propertyId ?? null]
      ),
      pool.query(
        `SELECT ex.*, p.name AS property_name, v.name AS vendor_name
         FROM expenses ex
         LEFT JOIN properties p ON p.id = ex.property_id
         LEFT JOIN vendors v ON v.id = ex.vendor_id
         WHERE ex.recorded_date BETWEEN $1::date AND $2::date
           AND ($3::int IS NULL OR ex.property_id = $3)
         ORDER BY ex.recorded_date DESC, ex.id DESC`,
        [startDate, endDate, propertyId ?? null]
      ),
      pool.query(`SELECT * FROM financial_reports ORDER BY created_at DESC LIMIT 10`),
    ]);

    res.json({
      summary,
      revenueRecords: revenues.rows,
      expenseRecords: expenses.rows,
      savedReports: savedReports.rows,
    });
  } catch (err) {
    console.error('Financials error:', err);
    res.status(500).json({ error: 'Unable to compute financial report.' });
  }
});

const revenueSchema = z.object({
  pillar: z.enum([
    'room_accommodation',
    'food_beverage',
    'events_banquets',
    'leisure_experiences',
    'packages_partnerships',
    'ancillary',
  ]),
  propertyId: z.coerce.number().int().optional(),
  description: z.string().min(3).max(220),
  amount: z.coerce.number().positive(),
  recordedDate: z.string().optional(),
});

router.post('/financials/revenue', requireRole('admin', 'finance'), validateBody(revenueSchema), async (req, res) => {
  const d = req.body;
  const result = await pool.query(
    `INSERT INTO revenue_records (pillar, property_id, description, amount, recorded_date, recorded_by)
     VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE), $6)
     RETURNING *`,
    [d.pillar, d.propertyId ?? 1, d.description, d.amount, d.recordedDate ?? null, req.user!.id]
  );
  await recordAudit({ userId: req.user!.id, action: 'revenue_recorded', entityType: 'revenue_records', entityId: result.rows[0].id });
  res.status(201).json(result.rows[0]);
});

const expenseSchema = z.object({
  costGroup: z.enum(['operating', 'depreciation', 'financing']),
  category: z.enum(['Operations', 'Payroll', 'Marketing', 'Administration', 'Depreciation', 'Financing Costs']),
  propertyId: z.coerce.number().int().optional(),
  vendorId: z.coerce.number().int().optional(),
  description: z.string().min(3).max(220),
  amount: z.coerce.number().positive(),
  recordedDate: z.string().optional(),
});

router.post('/financials/expenses', requireRole('admin', 'finance'), validateBody(expenseSchema), async (req, res) => {
  const d = req.body;
  const result = await pool.query(
    `INSERT INTO expenses (cost_group, category, property_id, vendor_id, description, amount, recorded_date, recorded_by)
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::date, CURRENT_DATE), $8)
     RETURNING *`,
    [d.costGroup, d.category, d.propertyId ?? 1, d.vendorId ?? null, d.description, d.amount, d.recordedDate ?? null, req.user!.id]
  );
  await recordAudit({ userId: req.user!.id, action: 'expense_recorded', entityType: 'expenses', entityId: result.rows[0].id });
  res.status(201).json(result.rows[0]);
});

router.post('/financials/reports', requireRole('admin', 'finance'), async (req, res) => {
  const { reportName, startDate, endDate, propertyId } = req.body;
  const summary = await getFinancialSummary(startDate, endDate, propertyId ? Number(propertyId) : undefined);
  const result = await pool.query(
    `INSERT INTO financial_reports (
       report_name, period_start, period_end, gross_revenue, operating_costs,
       ebitda, depreciation_costs, financing_costs, net_profit, net_profit_margin, generated_by
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      reportName || `Financial Statement ${startDate} to ${endDate}`,
      startDate,
      endDate,
      summary.grossRevenue,
      summary.operatingCosts,
      summary.ebitda,
      summary.depreciationCosts,
      summary.financingCosts,
      summary.netProfit,
      summary.netProfitMargin,
      req.user!.id,
    ]
  );
  res.status(201).json(result.rows[0]);
});

// ---------------------------------------------------------------------------
// GUESTS CRM, LEADS, FEEDBACK, MARKETING, STAFF & SETTINGS
// ---------------------------------------------------------------------------
router.get('/guests', async (_req, res) => {
  const result = await pool.query(
    `SELECT g.*,
       (SELECT COUNT(*)::int FROM reservations r WHERE r.guest_id = g.id AND r.status <> 'cancelled') AS reservations_count,
       (SELECT COUNT(*)::int FROM guests ref WHERE ref.referred_by_guest_id = g.id) AS referrals_made
     FROM guests g
     ORDER BY g.completed_stays_count DESC, g.loyalty_points DESC`
  );
  res.json(result.rows);
});

router.get('/leads', async (_req, res) => {
  const result = await pool.query(
    `SELECT l.*, u.full_name AS assigned_name
     FROM leads l
     LEFT JOIN users u ON u.id = l.assigned_to
     ORDER BY l.created_at DESC`
  );
  res.json(result.rows);
});

router.patch('/leads/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { status, assignedTo } = req.body;
  const result = await pool.query(
    `UPDATE leads SET status = COALESCE($1, status), assigned_to = COALESCE($2, assigned_to), updated_at = NOW() WHERE id = $3 RETURNING *`,
    [status ?? null, assignedTo ?? null, id]
  );
  res.json(result.rows[0]);
});

router.get('/feedback', async (_req, res) => {
  const result = await pool.query(
    `SELECT f.*, p.name AS property_name, res.booking_ref
     FROM feedback f
     LEFT JOIN properties p ON p.id = f.property_id
     LEFT JOIN reservations res ON res.id = f.reservation_id
     ORDER BY f.created_at DESC`
  );
  res.json(result.rows);
});

router.patch('/feedback/:id', requireRole('admin', 'concierge', 'marketing'), async (req, res) => {
  const id = Number(req.params.id);
  const { moderationStatus, complaintStatus, managementResponse, followUpSent } = req.body;

  const updated = await withTransaction(async (client) => {
    const resRow = await client.query(
      `UPDATE feedback
       SET moderation_status = COALESCE($1, moderation_status),
           complaint_status = COALESCE($2, complaint_status),
           management_response = COALESCE($3, management_response),
           follow_up_sent = COALESCE($4, follow_up_sent)
       WHERE id = $5
       RETURNING *`,
      [moderationStatus ?? null, complaintStatus ?? null, managementResponse ?? null, followUpSent ?? null, id]
    );
    if (resRow.rowCount === 0) return null;
    const fb = resRow.rows[0];
    if (moderationStatus === 'approved') {
      await client.query(
        `INSERT INTO reviews (feedback_id, property_id, source_channel, author_name, rating, headline, body, published)
         VALUES ($1, $2, 'Brindhavanam Guest Portal', $3, $4, $5, $6, TRUE)
         ON CONFLICT (feedback_id) DO UPDATE SET published = TRUE, rating = EXCLUDED.rating, body = EXCLUDED.body`,
        [fb.id, fb.property_id, fb.guest_name, fb.overall_rating, fb.title || 'Guest Stay Review', fb.comment]
      );
    } else if (moderationStatus === 'hidden') {
      await client.query(`UPDATE reviews SET published = FALSE WHERE feedback_id = $1`, [fb.id]);
    }
    return fb;
  });
  res.json(updated);
});

router.get('/marketing', async (_req, res) => {
  const result = await pool.query(`SELECT * FROM marketing_campaigns ORDER BY created_at DESC`);
  res.json(result.rows);
});

router.post('/marketing', requireRole('admin', 'marketing'), async (req, res) => {
  const { name, channel, bannerTitle, bannerSubtitle, promoCode, budget, startDate, endDate } = req.body;
  const result = await pool.query(
    `INSERT INTO marketing_campaigns (name, channel, banner_title, banner_subtitle, promo_code, budget, start_date, end_date)
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::date, CURRENT_DATE), $8::date)
     RETURNING *`,
    [name, channel, bannerTitle ?? null, bannerSubtitle ?? null, promoCode ?? null, Number(budget || 0), startDate ?? null, endDate ?? null]
  );
  res.status(201).json(result.rows[0]);
});

router.get('/staff', requireRole('admin', 'front_office', 'finance'), async (_req, res) => {
  const [employees, departments, roles, suppliers, vendors] = await Promise.all([
    pool.query(
      `SELECT e.*, u.full_name, u.email, u.phone, u.is_active, r.name AS role_name, r.code AS role_code, d.name AS department_name
       FROM employees e
       JOIN users u ON u.id = e.user_id
       JOIN roles r ON r.id = u.role_id
       JOIN departments d ON d.id = e.department_id
       ORDER BY e.id ASC`
    ),
    pool.query(`SELECT * FROM departments ORDER BY id ASC`),
    pool.query(`SELECT * FROM roles ORDER BY id ASC`),
    pool.query(`SELECT * FROM suppliers ORDER BY id ASC`),
    pool.query(`SELECT * FROM vendors ORDER BY id ASC`),
  ]);
  res.json({
    employees: employees.rows,
    departments: departments.rows,
    roles: roles.rows,
    suppliers: suppliers.rows,
    vendors: vendors.rows,
  });
});

router.post('/suppliers', requireRole('admin', 'finance'), async (req, res) => {
  const { name, category, contactPerson, email, phone, address } = req.body;
  const result = await pool.query(
    `INSERT INTO suppliers (name, category, contact_person, email, phone, address) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [name, category, contactPerson ?? null, email ?? null, phone ?? null, address ?? null]
  );
  res.status(201).json(result.rows[0]);
});

router.post('/vendors', requireRole('admin', 'finance'), async (req, res) => {
  const { name, serviceType, contactPerson, email, phone, contractNotes } = req.body;
  const result = await pool.query(
    `INSERT INTO vendors (name, service_type, contact_person, email, phone, contract_notes) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [name, serviceType, contactPerson ?? null, email ?? null, phone ?? null, contractNotes ?? null]
  );
  res.status(201).json(result.rows[0]);
});

router.get('/settings', requireRole('admin'), async (_req, res) => {
  const [settings, logs] = await Promise.all([
    pool.query(`SELECT * FROM business_settings ORDER BY category, key`),
    pool.query(
      `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
       FROM audit_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC LIMIT 40`
    ),
  ]);
  res.json({ settings: settings.rows, auditLogs: logs.rows });
});

router.patch('/settings/:key', requireRole('admin'), async (req, res) => {
  const key = String(req.params.key);
  const { value, description } = req.body;
  const result = await pool.query(
    `UPDATE business_settings
     SET value = $1::jsonb,
         description = COALESCE($2, description),
         updated_by = $3,
         updated_at = NOW()
     WHERE key = $4
     RETURNING *`,
    [JSON.stringify(value), description ?? null, req.user!.id, key]
  );
  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Setting not found' });
    return;
  }
  await recordAudit({ userId: req.user!.id, action: 'setting_updated', entityType: 'business_settings', entityId: key });
  res.json(result.rows[0]);
});

export default router;
