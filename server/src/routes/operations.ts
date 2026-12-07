import { Router } from 'express';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole, STAFF_ROLES } from '../middleware/rbac.js';
import { validateBody } from '../middleware/validate.js';
import { recordAudit } from '../services/auditService.js';

const router = Router();
router.use(requireAuth, requireRole(...STAFF_ROLES));

// ---------------------------------------------------------------------------
// RESERVATIONS & FRONT OFFICE
// ---------------------------------------------------------------------------
router.get('/reservations', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : null;
  const channel = typeof req.query.channel === 'string' ? req.query.channel : null;
  const result = await pool.query(
    `SELECT r.*, g.full_name AS guest_name, g.email AS guest_email, g.phone AS guest_phone,
            g.loyalty_tier, rm.room_number, rm.room_name, rm.status AS room_status,
            p.name AS property_name, p.ownership_type,
            bc.name AS channel_name, bc.code AS channel_code,
            b.id AS bill_id, b.bill_number, b.total_amount AS bill_total, b.paid_amount AS bill_paid, b.status AS bill_status
     FROM reservations r
     JOIN guests g ON g.id = r.guest_id
     JOIN rooms rm ON rm.id = r.room_id
     JOIN properties p ON p.id = r.property_id
     JOIN booking_channels bc ON bc.id = r.channel_id
     LEFT JOIN bills b ON b.reservation_id = r.id
     WHERE ($1::text IS NULL OR r.status = $1)
       AND ($2::text IS NULL OR bc.code = $2)
     ORDER BY r.check_in_date DESC, r.id DESC`,
    [status, channel]
  );
  res.json(result.rows);
});

const statusUpdateSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled']),
  roomId: z.coerce.number().int().optional(),
  cancellationReason: z.string().max(500).optional(),
});

router.patch(
  '/reservations/:id/status',
  requireRole('admin', 'front_office'),
  validateBody(statusUpdateSchema),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { status, roomId, cancellationReason } = req.body;

      const updated = await withTransaction(async (client) => {
        const currentRes = await client.query('SELECT * FROM reservations WHERE id = $1', [id]);
        if (currentRes.rowCount === 0) {
          throw Object.assign(new Error('Reservation not found'), { statusCode: 404 });
        }
        const current = currentRes.rows[0];
        const targetRoomId = roomId ?? current.room_id;

        if (status === 'checked_in') {
          const rmCheck = await client.query('SELECT status, is_bookable, room_name FROM rooms WHERE id = $1', [targetRoomId]);
          const rm = rmCheck.rows[0];
          if (!rm || rm.status === 'out_of_service' || !rm.is_bookable) {
            throw Object.assign(new Error(`Room ${rm?.room_name ?? ''} is out of service and cannot be assigned.`), { statusCode: 409 });
          }
          await client.query(`UPDATE rooms SET status = 'occupied', updated_at = NOW() WHERE id = $1`, [targetRoomId]);
        }

        if (status === 'checked_out') {
          await client.query(
            `UPDATE rooms SET status = 'cleaning', hygiene_status = 'needs_cleaning', updated_at = NOW() WHERE id = $1`,
            [targetRoomId]
          );
          await client.query(
            `INSERT INTO housekeeping_tasks (room_id, task_type, status, notes)
             VALUES ($1, 'turnover_clean', 'pending', $2)`,
            [targetRoomId, `Post check-out turnover for ${current.booking_ref}`]
          );
          if (current.status !== 'checked_out') {
            await client.query(
              `UPDATE guests
               SET completed_stays_count = completed_stays_count + 1,
                   loyalty_points = loyalty_points + GREATEST(50, FLOOR($1 / 100))::int,
                   updated_at = NOW()
               WHERE id = $2`,
              [current.total_amount, current.guest_id]
            );
          }
        }

        const resRow = await client.query(
          `UPDATE reservations
           SET status = $1,
               room_id = $2,
               cancellation_reason = COALESCE($3, cancellation_reason),
               checked_in_at = CASE WHEN $1 = 'checked_in' THEN COALESCE(checked_in_at, NOW()) ELSE checked_in_at END,
               checked_out_at = CASE WHEN $1 = 'checked_out' THEN COALESCE(checked_out_at, NOW()) ELSE checked_out_at END,
               pre_arrival_status = CASE WHEN $1 = 'confirmed' THEN 'pre_arrival_ready' WHEN $1 = 'checked_in' THEN 'checked_in' ELSE pre_arrival_status END,
               updated_at = NOW()
           WHERE id = $4
           RETURNING *`,
          [status, targetRoomId, cancellationReason ?? null, id]
        );

        if (status === 'confirmed' || status === 'checked_in') {
          const revCheck = await client.query(
            `SELECT id FROM revenue_records WHERE reference_type = 'reservation' AND reference_id = $1`,
            [id]
          );
          if (revCheck.rowCount === 0) {
            await client.query(
              `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
               VALUES ('room_accommodation', $1, 'reservation', $2, $3, $4, CURRENT_DATE, $5)`,
              [current.property_id, id, `Room stay ${current.booking_ref}`, current.total_amount, req.user!.id]
            );
          }
        }

        return resRow.rows[0];
      });

      await recordAudit({
        userId: req.user!.id,
        action: `reservation_${status}`,
        entityType: 'reservations',
        entityId: id,
      });

      res.json(updated);
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Failed to update reservation status' });
    }
  }
);

const paymentSchema = z.object({
  amount: z.coerce.number().positive(),
  paymentMethod: z.enum(['cash', 'bank_transfer', 'card_terminal', 'corporate_invoice', 'coordinated_offline']),
  referenceNote: z.string().max(120).optional(),
});

router.post(
  '/billing/:reservationId/payment',
  requireRole('admin', 'front_office', 'finance'),
  validateBody(paymentSchema),
  async (req, res) => {
    try {
      const reservationId = Number(req.params.reservationId);
      const { amount, paymentMethod, referenceNote } = req.body;

      const bill = await withTransaction(async (client) => {
        const bRes = await client.query('SELECT * FROM bills WHERE reservation_id = $1', [reservationId]);
        if (bRes.rowCount === 0) {
          throw Object.assign(new Error('Folio bill not found'), { statusCode: 404 });
        }
        const currentBill = bRes.rows[0];

        await client.query(
          `INSERT INTO payments (bill_id, reservation_id, amount, payment_method, reference_note, recorded_by)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [currentBill.id, reservationId, amount, paymentMethod, referenceNote ?? null, req.user!.id]
        );

        const newPaid = Number(currentBill.paid_amount) + amount;
        const settled = newPaid >= Number(currentBill.total_amount);

        const updBill = await client.query(
          `UPDATE bills SET paid_amount = $1, status = $2, updated_at = NOW() WHERE id = $3 RETURNING *`,
          [newPaid, settled ? 'settled' : 'open', currentBill.id]
        );

        await client.query(
          `UPDATE reservations SET payment_status = $1, updated_at = NOW() WHERE id = $2`,
          [settled ? 'paid' : 'partially_paid', reservationId]
        );

        return updBill.rows[0];
      });

      res.status(201).json(bill);
    } catch (err: any) {
      res.status(err.statusCode || 500).json({ error: err.message || 'Payment recording failed' });
    }
  }
);

// ---------------------------------------------------------------------------
// ROOMS & ROOM CATEGORIES
// ---------------------------------------------------------------------------
router.get('/rooms', async (_req, res) => {
  const result = await pool.query(
    `SELECT r.*, rc.name AS category_name, rc.tier_group, p.name AS property_name, p.ownership_type
     FROM rooms r
     JOIN room_categories rc ON rc.id = r.category_id
     JOIN properties p ON p.id = r.property_id
     ORDER BY p.is_flagship DESC, r.room_number ASC`
  );
  res.json(result.rows);
});

const createRoomSchema = z.object({
  propertyId: z.coerce.number().int().positive(),
  categoryId: z.coerce.number().int().positive(),
  roomNumber: z.string().min(1).max(30),
  roomName: z.string().min(2).max(140),
  floorLabel: z.string().max(40).default('First Floor'),
  bedsCount: z.coerce.number().int().min(1).default(1),
  guestCapacity: z.coerce.number().int().min(1).default(2),
  nightlyRate: z.coerce.number().positive(),
  description: z.string().max(1000).optional(),
});

router.post('/rooms', requireRole('admin', 'front_office'), validateBody(createRoomSchema), async (req, res) => {
  try {
    const d = req.body;
    const result = await pool.query(
      `INSERT INTO rooms (property_id, category_id, room_number, room_name, floor_label, beds_count, guest_capacity, nightly_rate, description, images)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, '["/images/room-luxury.jpg"]'::jsonb)
       RETURNING *`,
      [d.propertyId, d.categoryId, d.roomNumber, d.roomName, d.floorLabel, d.bedsCount, d.guestCapacity, d.nightlyRate, d.description ?? '']
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not create room' });
  }
});

const updateRoomSchema = z.object({
  status: z.enum(['available', 'occupied', 'cleaning', 'maintenance', 'out_of_service']).optional(),
  hygieneStatus: z.enum(['inspected', 'needs_cleaning', 'in_progress', 'sanitize_required']).optional(),
  nightlyRate: z.coerce.number().positive().optional(),
  roomName: z.string().min(2).max(140).optional(),
});

router.patch('/rooms/:id', requireRole('admin', 'front_office', 'housekeeping'), validateBody(updateRoomSchema), async (req, res) => {
  const id = Number(req.params.id);
  const { status, hygieneStatus, nightlyRate, roomName } = req.body;
  const bookableOverride = status ? !['out_of_service', 'maintenance'].includes(status) : null;

  const result = await pool.query(
    `UPDATE rooms
     SET status = COALESCE($1, status),
         hygiene_status = COALESCE($2, hygiene_status),
         nightly_rate = COALESCE($3, nightly_rate),
         room_name = COALESCE($4, room_name),
         is_bookable = COALESCE($5, is_bookable),
         updated_at = NOW()
     WHERE id = $6
     RETURNING *`,
    [status ?? null, hygieneStatus ?? null, nightlyRate ?? null, roomName ?? null, bookableOverride, id]
  );
  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Room not found' });
    return;
  }
  await recordAudit({
    userId: req.user!.id,
    action: 'room_updated',
    entityType: 'rooms',
    entityId: id,
    details: { status, hygieneStatus, nightlyRate },
  });
  res.json(result.rows[0]);
});

const createCategorySchema = z.object({
  name: z.string().min(2).max(120),
  tierGroup: z.enum(['Luxury Rooms', 'Suites & Villas', 'Long Stay / Packages', 'Corporate Stays']),
  description: z.string().min(5),
  baseRate: z.coerce.number().positive(),
  maxGuests: z.coerce.number().int().min(1).default(2),
  bedConfiguration: z.string().min(2).max(100),
  areaSqft: z.coerce.number().int().optional(),
  checkInPolicy: z.string().min(3),
  checkOutPolicy: z.string().min(3),
});

router.post('/room-categories', requireRole('admin'), validateBody(createCategorySchema), async (req, res) => {
  const d = req.body;
  const slug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(10 + Math.random() * 89);
  const result = await pool.query(
    `INSERT INTO room_categories (slug, name, tier_group, description, base_rate, max_guests, bed_configuration, area_sqft, check_in_policy, check_out_policy, images)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, '["/images/room-luxury.jpg"]'::jsonb)
     RETURNING *`,
    [slug, d.name, d.tierGroup, d.description, d.baseRate, d.maxGuests, d.bedConfiguration, d.areaSqft ?? 450, d.checkInPolicy, d.checkOutPolicy]
  );
  res.status(201).json(result.rows[0]);
});

// ---------------------------------------------------------------------------
// HOUSEKEEPING & MAINTENANCE
// ---------------------------------------------------------------------------
router.get('/housekeeping', async (_req, res) => {
  const result = await pool.query(
    `SELECT ht.*, rm.room_number, rm.room_name, rm.status AS room_status, rm.hygiene_status, u.full_name AS assigned_name
     FROM housekeeping_tasks ht
     JOIN rooms rm ON rm.id = ht.room_id
     LEFT JOIN users u ON u.id = ht.assigned_to
     ORDER BY ht.scheduled_for DESC`
  );
  res.json(result.rows);
});

router.post('/housekeeping', requireRole('admin', 'housekeeping', 'front_office'), async (req, res) => {
  const { roomId, taskType, notes } = req.body;
  const result = await pool.query(
    `INSERT INTO housekeeping_tasks (room_id, assigned_to, task_type, status, notes)
     VALUES ($1, $2, $3, 'pending', $4)
     RETURNING *`,
    [Number(roomId), req.user!.id, taskType || 'daily_refresh', notes || null]
  );
  res.status(201).json(result.rows[0]);
});

router.patch('/housekeeping/:id', requireRole('admin', 'housekeeping'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, hygieneScore, notes } = req.body;

  const updated = await withTransaction(async (client) => {
    const resRow = await client.query(
      `UPDATE housekeeping_tasks
       SET status = COALESCE($1, status),
           hygiene_score = COALESCE($2, hygiene_score),
           notes = COALESCE($3, notes),
           completed_at = CASE WHEN $1 IN ('completed', 'verified') THEN COALESCE(completed_at, NOW()) ELSE completed_at END
       WHERE id = $4
       RETURNING *`,
      [status ?? null, hygieneScore ?? null, notes ?? null, id]
    );
    if (resRow.rowCount === 0) return null;
    const task = resRow.rows[0];
    if (status === 'verified') {
      await client.query(
        `UPDATE rooms
         SET hygiene_status = 'inspected',
             status = CASE WHEN status = 'cleaning' THEN 'available' ELSE status END,
             updated_at = NOW()
         WHERE id = $1`,
        [task.room_id]
      );
    } else if (status === 'in_progress') {
      await client.query(`UPDATE rooms SET hygiene_status = 'in_progress' WHERE id = $1`, [task.room_id]);
    }
    return task;
  });

  if (!updated) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  res.json(updated);
});

router.get('/maintenance', async (_req, res) => {
  const result = await pool.query(
    `SELECT mr.*, p.name AS property_name, rm.room_number, rm.room_name
     FROM maintenance_requests mr
     JOIN properties p ON p.id = mr.property_id
     LEFT JOIN rooms rm ON rm.id = mr.room_id
     ORDER BY mr.created_at DESC`
  );
  res.json(result.rows);
});

router.post('/maintenance', requireRole('admin', 'housekeeping', 'front_office'), async (req, res) => {
  const { propertyId, roomId, issueTitle, description, priority, putsRoomOutOfService } = req.body;
  const created = await withTransaction(async (client) => {
    const resRow = await client.query(
      `INSERT INTO maintenance_requests (property_id, room_id, reported_by, issue_title, description, priority, puts_room_out_of_service)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        Number(propertyId),
        roomId ? Number(roomId) : null,
        req.user!.id,
        issueTitle,
        description,
        priority || 'normal',
        Boolean(putsRoomOutOfService),
      ]
    );
    if (roomId && putsRoomOutOfService) {
      await client.query(
        `UPDATE rooms SET status = 'out_of_service', is_bookable = FALSE, updated_at = NOW() WHERE id = $1`,
        [Number(roomId)]
      );
    }
    return resRow.rows[0];
  });
  res.status(201).json(created);
});

router.patch('/maintenance/:id', requireRole('admin', 'housekeeping'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, restoreRoomBookable } = req.body;
  const updated = await withTransaction(async (client) => {
    const resRow = await client.query(
      `UPDATE maintenance_requests
       SET status = COALESCE($1, status),
           resolved_at = CASE WHEN $1 IN ('resolved', 'closed') THEN COALESCE(resolved_at, NOW()) ELSE resolved_at END
       WHERE id = $2
       RETURNING *`,
      [status ?? null, id]
    );
    if (resRow.rowCount === 0) return null;
    const item = resRow.rows[0];
    if (restoreRoomBookable && item.room_id && ['resolved', 'closed'].includes(status)) {
      await client.query(
        `UPDATE rooms SET status = 'cleaning', hygiene_status = 'needs_cleaning', is_bookable = TRUE, updated_at = NOW() WHERE id = $1`,
        [item.room_id]
      );
    }
    return item;
  });
  if (!updated) {
    res.status(404).json({ error: 'Maintenance request not found' });
    return;
  }
  res.json(updated);
});

// ---------------------------------------------------------------------------
// FOOD & BEVERAGE MANAGEMENT
// ---------------------------------------------------------------------------
router.get('/menus', async (_req, res) => {
  const result = await pool.query(`SELECT * FROM food_menus ORDER BY category, id`);
  res.json(result.rows);
});

const menuItemSchema = z.object({
  propertyId: z.coerce.number().int().default(1),
  name: z.string().min(2).max(140),
  category: z.enum(['Multi-Cuisine Restaurant', 'Café & Bar', 'In-Room Dining', 'Banquets & Catering']),
  course: z.string().min(2).max(60),
  description: z.string().min(3),
  price: z.coerce.number().positive(),
  dietaryTags: z.array(z.string()).default([]),
  prepMinutes: z.coerce.number().int().min(1).default(20),
});

router.post('/menus', requireRole('admin', 'fb_staff'), validateBody(menuItemSchema), async (req, res) => {
  const d = req.body;
  const result = await pool.query(
    `INSERT INTO food_menus (property_id, name, category, course, description, price, dietary_tags, prep_minutes, image_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, '/images/dining-restaurant.jpg')
     RETURNING *`,
    [d.propertyId, d.name, d.category, d.course, d.description, d.price, JSON.stringify(d.dietaryTags), d.prepMinutes]
  );
  res.status(201).json(result.rows[0]);
});

router.patch('/menus/:id', requireRole('admin', 'fb_staff'), async (req, res) => {
  const id = Number(req.params.id);
  const { price, isAvailable, isActive, name, description } = req.body;
  const result = await pool.query(
    `UPDATE food_menus
     SET price = COALESCE($1, price),
         is_available = COALESCE($2, is_available),
         is_active = COALESCE($3, is_active),
         name = COALESCE($4, name),
         description = COALESCE($5, description),
         updated_at = NOW()
     WHERE id = $6
     RETURNING *`,
    [price ?? null, isAvailable ?? null, isActive ?? null, name ?? null, description ?? null, id]
  );
  res.json(result.rows[0]);
});

router.get('/food-orders', async (_req, res) => {
  const result = await pool.query(`SELECT * FROM food_orders ORDER BY created_at DESC`);
  res.json(result.rows);
});

router.patch('/food-orders/:id', requireRole('admin', 'fb_staff'), async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  const updated = await withTransaction(async (client) => {
    const resRow = await client.query(`UPDATE food_orders SET status = $1 WHERE id = $2 RETURNING *`, [status, id]);
    if (resRow.rowCount === 0) return null;
    const order = resRow.rows[0];
    if (status === 'served' && Number(order.total_amount) > 0) {
      const check = await client.query(
        `SELECT id FROM revenue_records WHERE reference_type = 'food_order' AND reference_id = $1`,
        [id]
      );
      if (check.rowCount === 0) {
        await client.query(
          `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
           VALUES ('food_beverage', 1, 'food_order', $1, $2, $3, CURRENT_DATE, $4)`,
          [id, `F&B Order ${order.order_ref}`, order.total_amount, req.user!.id]
        );
      }
    }
    return order;
  });
  res.json(updated);
});

// ---------------------------------------------------------------------------
// EVENTS & BANQUETS MANAGEMENT
// ---------------------------------------------------------------------------
router.get('/event-bookings', async (_req, res) => {
  const result = await pool.query(
    `SELECT eb.*, e.venue_name, e.category AS venue_category, e.base_rate
     FROM event_bookings eb
     JOIN events e ON e.id = eb.event_id
     ORDER BY eb.event_date ASC`
  );
  res.json(result.rows);
});

router.patch('/event-bookings/:id', requireRole('admin', 'fb_staff', 'marketing'), async (req, res) => {
  const id = Number(req.params.id);
  const { status, quotedAmount, quotationNotes } = req.body;
  const updated = await withTransaction(async (client) => {
    const resRow = await client.query(
      `UPDATE event_bookings
       SET status = COALESCE($1, status),
           quoted_amount = COALESCE($2, quoted_amount),
           quotation_notes = COALESCE($3, quotation_notes),
           handled_by = $4,
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [status ?? null, quotedAmount ?? null, quotationNotes ?? null, req.user!.id, id]
    );
    if (resRow.rowCount === 0) return null;
    const booking = resRow.rows[0];
    if (status === 'confirmed' && Number(booking.quoted_amount) > 0) {
      const revCheck = await client.query(
        `SELECT id FROM revenue_records WHERE reference_type = 'event_booking' AND reference_id = $1`,
        [id]
      );
      if (revCheck.rowCount === 0) {
        await client.query(
          `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
           VALUES ('events_banquets', 1, 'event_booking', $1, $2, $3, CURRENT_DATE, $4)`,
          [id, `Confirmed event ${booking.enquiry_ref}: ${booking.event_type}`, booking.quoted_amount, req.user!.id]
        );
      }
    }
    return booking;
  });
  res.json(updated);
});

// ---------------------------------------------------------------------------
// LEISURE, PACKAGES & ANCILLARY SERVICES
// ---------------------------------------------------------------------------
router.get('/experience-bookings', async (_req, res) => {
  const result = await pool.query(
    `SELECT eb.*, ex.title AS experience_title, ex.category
     FROM experience_bookings eb
     JOIN experiences ex ON ex.id = eb.experience_id
     ORDER BY eb.scheduled_date DESC`
  );
  res.json(result.rows);
});

router.patch('/experience-bookings/:id', requireRole('admin', 'concierge'), async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  const updated = await withTransaction(async (client) => {
    const resRow = await client.query(
      `UPDATE experience_bookings SET status = $1 WHERE id = $2 RETURNING *`,
      [status, id]
    );
    const eb = resRow.rows[0];
    if (eb && status === 'participated' && Number(eb.total_amount) > 0) {
      const check = await client.query(
        `SELECT id FROM revenue_records WHERE reference_type = 'experience_booking' AND reference_id = $1`,
        [id]
      );
      if (check.rowCount === 0) {
        await client.query(
          `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
           VALUES ('leisure_experiences', 1, 'experience_booking', $1, $2, $3, CURRENT_DATE, $4)`,
          [id, `Experience ${eb.booking_ref}`, eb.total_amount, req.user!.id]
        );
      }
    }
    return eb;
  });
  res.json(updated);
});

router.post('/packages', requireRole('admin', 'marketing'), async (req, res) => {
  const { title, category, description, durationNights, price, partnerName, services } = req.body;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.floor(10 + Math.random() * 89);
  const pkg = await withTransaction(async (client) => {
    const pRes = await client.query(
      `INSERT INTO packages (slug, title, category, description, duration_nights, price, partner_name, images)
       VALUES ($1, $2, $3, $4, $5, $6, $7, '["/images/resort-hero.jpg"]'::jsonb)
       RETURNING *`,
      [slug, title, category, description, Number(durationNights || 2), Number(price), partnerName || 'Brindhavanam Direct']
    );
    if (Array.isArray(services)) {
      for (const s of services) {
        await client.query(
          `INSERT INTO package_services (package_id, pillar_type, service_label) VALUES ($1, $2, $3)`,
          [pRes.rows[0].id, s.pillarType || 'Room Accommodation', s.serviceLabel]
        );
      }
    }
    return pRes.rows[0];
  });
  res.status(201).json(pkg);
});

router.get('/package-enquiries', async (_req, res) => {
  const result = await pool.query(
    `SELECT pe.*, p.title AS package_title, p.category
     FROM package_enquiries pe
     JOIN packages p ON p.id = pe.package_id
     ORDER BY pe.created_at DESC`
  );
  res.json(result.rows);
});

router.get('/service-requests', async (_req, res) => {
  const result = await pool.query(
    `SELECT sr.*, g.full_name AS guest_name, d.name AS department_name, u.full_name AS assigned_name, a.name AS ancillary_name
     FROM service_requests sr
     LEFT JOIN guests g ON g.id = sr.guest_id
     LEFT JOIN departments d ON d.id = sr.department_id
     LEFT JOIN users u ON u.id = sr.assigned_to
     LEFT JOIN ancillary_services a ON a.id = sr.ancillary_service_id
     ORDER BY sr.created_at DESC`
  );
  res.json(result.rows);
});

router.patch('/service-requests/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { status, assignedTo } = req.body;
  const updated = await withTransaction(async (client) => {
    const resRow = await client.query(
      `UPDATE service_requests
       SET status = COALESCE($1, status),
           assigned_to = COALESCE($2, assigned_to),
           resolved_at = CASE WHEN $1 = 'completed' THEN COALESCE(resolved_at, NOW()) ELSE resolved_at END
       WHERE id = $3
       RETURNING *`,
      [status ?? null, assignedTo ?? null, id]
    );
    const sr = resRow.rows[0];
    if (sr && status === 'completed' && Number(sr.charge_amount) > 0) {
      const check = await client.query(
        `SELECT id FROM revenue_records WHERE reference_type = 'service_request' AND reference_id = $1`,
        [id]
      );
      if (check.rowCount === 0) {
        await client.query(
          `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
           VALUES ('ancillary', 1, 'service_request', $1, $2, $3, CURRENT_DATE, $4)`,
          [id, `Ancillary Service ${sr.request_ref}: ${sr.title}`, sr.charge_amount, req.user!.id]
        );
      }
    }
    return sr;
  });
  res.json(updated);
});

router.post('/ancillary', requireRole('admin', 'concierge'), async (req, res) => {
  const { name, category, description, price, pricingUnit } = req.body;
  const result = await pool.query(
    `INSERT INTO ancillary_services (name, category, description, price, pricing_unit)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [name, category, description, Number(price), pricingUnit || 'per request']
  );
  res.status(201).json(result.rows[0]);
});

export default router;

