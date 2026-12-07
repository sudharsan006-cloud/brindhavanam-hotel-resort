import { Router } from 'express';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAudit } from '../services/auditService.js';

const router = Router();
router.use(requireAuth);

async function resolveGuestId(userId: number, email: string): Promise<number | null> {
  const res = await pool.query(
    'SELECT id FROM guests WHERE user_id = $1 OR email = $2 LIMIT 1',
    [userId, email]
  );
  return res.rows[0]?.id ?? null;
}

router.get('/dashboard', async (req, res) => {
  try {
    const guestId = await resolveGuestId(req.user!.id, req.user!.email);
    if (!guestId) {
      res.json({ guest: null, bookings: [], serviceRequests: [], diningOrders: [], experienceBookings: [], referrals: [] });
      return;
    }

    const [guestRes, bookingsRes, srRes, fbOrdersRes, expRes, referralsRes, feedbackRes] = await Promise.all([
      pool.query('SELECT * FROM guests WHERE id = $1', [guestId]),
      pool.query(
        `SELECT r.*, rm.room_number, rm.room_name, p.name AS property_name, p.ownership_type,
                bc.name AS channel_name, b.total_amount AS bill_total, b.paid_amount AS bill_paid, b.status AS bill_status
         FROM reservations r
         JOIN rooms rm ON rm.id = r.room_id
         JOIN properties p ON p.id = r.property_id
         JOIN booking_channels bc ON bc.id = r.channel_id
         LEFT JOIN bills b ON b.reservation_id = r.id
         WHERE r.guest_id = $1
         ORDER BY r.check_in_date DESC`,
        [guestId]
      ),
      pool.query(
        `SELECT sr.*, d.name AS department_name, a.name AS ancillary_name
         FROM service_requests sr
         LEFT JOIN departments d ON d.id = sr.department_id
         LEFT JOIN ancillary_services a ON a.id = sr.ancillary_service_id
         WHERE sr.guest_id = $1
         ORDER BY sr.created_at DESC`,
        [guestId]
      ),
      pool.query('SELECT * FROM food_orders WHERE guest_id = $1 ORDER BY created_at DESC', [guestId]),
      pool.query(
        `SELECT eb.*, ex.title AS experience_title, ex.category
         FROM experience_bookings eb
         JOIN experiences ex ON ex.id = eb.experience_id
         WHERE eb.guest_id = $1
         ORDER BY eb.scheduled_date DESC`,
        [guestId]
      ),
      pool.query(
        'SELECT id, full_name, loyalty_tier, created_at FROM guests WHERE referred_by_guest_id = $1 ORDER BY created_at DESC',
        [guestId]
      ),
      pool.query('SELECT * FROM feedback WHERE guest_id = $1 ORDER BY created_at DESC', [guestId]),
    ]);

    res.json({
      guest: guestRes.rows[0],
      bookings: bookingsRes.rows,
      serviceRequests: srRes.rows,
      diningOrders: fbOrdersRes.rows,
      experienceBookings: expRes.rows,
      referrals: referralsRes.rows,
      feedback: feedbackRes.rows,
    });
  } catch (err) {
    console.error('Guest dashboard error:', err);
    res.status(500).json({ error: 'Unable to load guest portal dashboard.' });
  }
});

const profileSchema = z.object({
  fullName: z.string().min(2).max(150),
  phone: z.string().max(40).optional(),
  city: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  preferences: z.record(z.unknown()).optional(),
});

router.put('/profile', validateBody(profileSchema), async (req, res) => {
  try {
    const guestId = await resolveGuestId(req.user!.id, req.user!.email);
    const d = req.body;
    await pool.query('UPDATE users SET full_name = $1, phone = COALESCE($2, phone) WHERE id = $3', [
      d.fullName,
      d.phone ?? null,
      req.user!.id,
    ]);
    if (guestId) {
      const updated = await pool.query(
        `UPDATE guests
         SET full_name = $1, phone = COALESCE($2, phone), city = COALESCE($3, city),
             country = COALESCE($4, country), preferences = COALESCE($5::jsonb, preferences), updated_at = NOW()
         WHERE id = $6
         RETURNING *`,
        [d.fullName, d.phone ?? null, d.city ?? null, d.country ?? null, d.preferences ? JSON.stringify(d.preferences) : null, guestId]
      );
      res.json(updated.rows[0]);
      return;
    }
    res.json({ full_name: d.fullName });
  } catch (err) {
    console.error('Guest profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

router.get('/bookings/:id', async (req, res) => {
  try {
    const guestId = await resolveGuestId(req.user!.id, req.user!.email);
    const id = Number(req.params.id);
    const resRow = await pool.query(
      `SELECT r.*, rm.room_number, rm.room_name, rm.floor_label, rc.name AS category_name,
              rc.check_in_policy, rc.check_out_policy,
              p.name AS property_name, p.ownership_type, p.location_address,
              bc.name AS channel_name,
              b.bill_number, b.room_charges, b.fb_charges, b.leisure_charges, b.ancillary_charges,
              b.tax_amount, b.total_amount AS bill_total, b.paid_amount AS bill_paid, b.line_items
       FROM reservations r
       JOIN rooms rm ON rm.id = r.room_id
       JOIN room_categories rc ON rc.id = rm.category_id
       JOIN properties p ON p.id = r.property_id
       JOIN booking_channels bc ON bc.id = r.channel_id
       LEFT JOIN bills b ON b.reservation_id = r.id
       WHERE r.id = $1 AND (r.guest_id = $2 OR $3 = TRUE)`,
      [id, guestId, ['admin', 'front_office'].includes(req.user!.roleCode)]
    );
    if (resRow.rowCount === 0) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    res.json(resRow.rows[0]);
  } catch (err) {
    console.error('Guest booking detail error:', err);
    res.status(500).json({ error: 'Failed to load booking details.' });
  }
});

const preArrivalSchema = z.object({
  specialRequests: z.string().max(1500).optional(),
  preArrivalNotes: z.string().max(1500).optional(),
  arrivalEta: z.string().max(60).optional(),
});

router.patch('/bookings/:id/pre-arrival', validateBody(preArrivalSchema), async (req, res) => {
  try {
    const guestId = await resolveGuestId(req.user!.id, req.user!.email);
    const id = Number(req.params.id);
    const d = req.body;
    const result = await pool.query(
      `UPDATE reservations
       SET special_requests = COALESCE($1, special_requests),
           pre_arrival_notes = COALESCE($2, pre_arrival_notes),
           arrival_eta = COALESCE($3, arrival_eta),
           pre_arrival_status = 'pre_arrival_completed',
           updated_at = NOW()
       WHERE id = $4 AND guest_id = $5
       RETURNING *`,
      [d.specialRequests ?? null, d.preArrivalNotes ?? null, d.arrivalEta ?? null, id, guestId]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Pre-arrival error:', err);
    res.status(500).json({ error: 'Failed to save pre-arrival details.' });
  }
});

router.patch('/bookings/:id/cancel', async (req, res) => {
  try {
    const guestId = await resolveGuestId(req.user!.id, req.user!.email);
    const id = Number(req.params.id);
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : 'Cancelled by guest';
    const result = await pool.query(
      `UPDATE reservations
       SET status = 'cancelled', cancellation_reason = $1, pre_arrival_status = 'cancelled', updated_at = NOW()
       WHERE id = $2 AND guest_id = $3 AND status IN ('pending', 'confirmed')
       RETURNING *`,
      [reason, id, guestId]
    );
    if (result.rowCount === 0) {
      res.status(400).json({ error: 'Reservation cannot be cancelled at its current stage.' });
      return;
    }
    await recordAudit({
      userId: req.user!.id,
      action: 'reservation_cancelled_by_guest',
      entityType: 'reservations',
      entityId: id,
    });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Guest cancel error:', err);
    res.status(500).json({ error: 'Unable to cancel reservation.' });
  }
});

const serviceRequestSchema = z.object({
  reservationId: z.coerce.number().int().optional(),
  ancillaryServiceId: z.coerce.number().int().optional(),
  requestType: z.enum(['ancillary', 'concierge', 'transport', 'special_request', 'complaint', 'room_assistance']),
  title: z.string().min(3).max(180),
  details: z.string().max(1500).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
});

router.post('/service-requests', validateBody(serviceRequestSchema), async (req, res) => {
  try {
    const guestId = await resolveGuestId(req.user!.id, req.user!.email);
    const d = req.body;

    const created = await withTransaction(async (client) => {
      let chargeAmount = 0;
      let departmentId: number | null = null;
      if (d.ancillaryServiceId) {
        const ancRes = await client.query('SELECT price, department_id FROM ancillary_services WHERE id = $1', [d.ancillaryServiceId]);
        if ((ancRes.rowCount ?? 0) > 0) {
          chargeAmount = Number(ancRes.rows[0].price);
          departmentId = ancRes.rows[0].department_id;
        }
      } else {
        const deptRes = await client.query(`SELECT id FROM departments WHERE code = 'guest_experience'`);
        departmentId = deptRes.rows[0]?.id ?? null;
      }

      const ref = `SR-${Math.floor(1000 + Math.random() * 9000)}`;
      const srRes = await client.query(
        `INSERT INTO service_requests (
           request_ref, reservation_id, guest_id, ancillary_service_id, department_id,
           request_type, title, details, priority, charge_amount, status
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'open')
         RETURNING *`,
        [
          ref,
          d.reservationId ?? null,
          guestId,
          d.ancillaryServiceId ?? null,
          departmentId,
          d.requestType,
          d.title,
          d.details ?? null,
          d.priority,
          chargeAmount,
        ]
      );

      if (chargeAmount > 0 && d.reservationId) {
        await client.query(
          `UPDATE bills
           SET ancillary_charges = ancillary_charges + $1,
               total_amount = total_amount + $1,
               line_items = line_items || $2::jsonb,
               updated_at = NOW()
           WHERE reservation_id = $3`,
          [
            chargeAmount,
            JSON.stringify([{ label: d.title, amount: chargeAmount }]),
            d.reservationId,
          ]
        );
      }

      return srRes.rows[0];
    });

    res.status(201).json(created);
  } catch (err) {
    console.error('Guest service request error:', err);
    res.status(500).json({ error: 'Unable to submit service request.' });
  }
});

const feedbackSchema = z.object({
  reservationId: z.coerce.number().int().optional(),
  overallRating: z.coerce.number().int().min(1).max(5),
  hospitalityRating: z.coerce.number().int().min(1).max(5).optional(),
  cleanlinessRating: z.coerce.number().int().min(1).max(5).optional(),
  diningRating: z.coerce.number().int().min(1).max(5).optional(),
  valueRating: z.coerce.number().int().min(1).max(5).optional(),
  title: z.string().max(180).optional(),
  comment: z.string().min(5).max(2000),
  isComplaint: z.boolean().default(false),
});

router.post('/feedback', validateBody(feedbackSchema), async (req, res) => {
  try {
    const guestId = await resolveGuestId(req.user!.id, req.user!.email);
    const d = req.body;

    let propertyId: number | null = null;
    let isEligibleStay = false;
    if (d.reservationId) {
      const rCheck = await pool.query(
        `SELECT property_id, status FROM reservations WHERE id = $1 AND guest_id = $2`,
        [d.reservationId, guestId]
      );
      if ((rCheck.rowCount ?? 0) > 0) {
        propertyId = rCheck.rows[0].property_id;
        isEligibleStay = ['checked_in', 'checked_out'].includes(rCheck.rows[0].status);
      }
    }

    const fbRes = await pool.query(
      `INSERT INTO feedback (
         reservation_id, guest_id, property_id, guest_name,
         overall_rating, hospitality_rating, cleanliness_rating, dining_rating, value_rating,
         title, comment, is_complaint, complaint_status, is_eligible_stay, moderation_status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'pending')
       RETURNING *`,
      [
        d.reservationId ?? null,
        guestId,
        propertyId,
        req.user!.fullName,
        d.overallRating,
        d.hospitalityRating ?? d.overallRating,
        d.cleanlinessRating ?? d.overallRating,
        d.diningRating ?? d.overallRating,
        d.valueRating ?? d.overallRating,
        d.title ?? null,
        d.comment,
        d.isComplaint,
        d.isComplaint ? 'open' : 'none',
        isEligibleStay,
      ]
    );

    res.status(201).json({
      message: 'Thank you for sharing your feedback with Brindhavanam.',
      feedback: fbRes.rows[0],
    });
  } catch (err) {
    console.error('Guest feedback error:', err);
    res.status(500).json({ error: 'Unable to submit feedback.' });
  }
});

export default router;
