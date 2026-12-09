import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { optionalAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { findAvailableRooms } from '../services/availabilityService.js';

const router = Router();

router.get('/overview', async (_req, res) => {
  try {
    const [properties, categories, menus, venues, experiences, packages, ancillary, reviews, campaigns, settings] =
      await Promise.all([
        pool.query(
          `SELECT id, property_code, name, ownership_type, category, destination, location_address,
                  description, accommodation_summary, facilities, images, base_nightly_rate, total_units, is_flagship,
                  owner_availability_status, availability_notes
           FROM properties WHERE listing_status = 'published' ORDER BY is_flagship DESC, id ASC`
        ),
        pool.query(
          `SELECT rc.*,
             COALESCE((
               SELECT json_agg(json_build_object('id', a.id, 'name', a.name, 'category', a.category))
               FROM room_category_amenities rca JOIN room_amenities a ON a.id = rca.amenity_id
               WHERE rca.category_id = rc.id
             ), '[]'::json) AS amenities
           FROM room_categories rc ORDER BY rc.base_rate ASC`
        ),
        pool.query(
          `SELECT * FROM food_menus WHERE is_active = TRUE AND is_available = TRUE ORDER BY category, id LIMIT 12`
        ),
        pool.query(`SELECT * FROM events WHERE is_available = TRUE ORDER BY capacity_max DESC`),
        pool.query(`SELECT * FROM experiences WHERE is_available = TRUE ORDER BY id ASC`),
        pool.query(
          `SELECT p.*,
             COALESCE((
               SELECT json_agg(json_build_object('id', ps.id, 'pillarType', ps.pillar_type, 'serviceLabel', ps.service_label))
               FROM package_services ps WHERE ps.package_id = p.id
             ), '[]'::json) AS services
           FROM packages p WHERE p.is_active = TRUE ORDER BY p.id ASC`
        ),
        pool.query(`SELECT * FROM ancillary_services WHERE is_available = TRUE ORDER BY id ASC`),
        pool.query(
          `SELECT r.*, p.name AS property_name
           FROM reviews r
           LEFT JOIN properties p ON p.id = r.property_id
           WHERE r.published = TRUE
           ORDER BY r.created_at DESC LIMIT 8`
        ),
        pool.query(
          `SELECT id, name, channel, banner_title, banner_subtitle, promo_code, start_date, end_date
           FROM marketing_campaigns WHERE status = 'active' ORDER BY id ASC`
        ),
        pool.query(`SELECT key, value, category, description, is_configurable_assumption FROM business_settings`),
      ]);

    res.json({
      properties: properties.rows,
      roomCategories: categories.rows,
      menus: menus.rows,
      venues: venues.rows,
      experiences: experiences.rows,
      packages: packages.rows,
      ancillaryServices: ancillary.rows,
      reviews: reviews.rows,
      campaigns: campaigns.rows,
      settings: settings.rows,
    });
  } catch (err) {
    console.error('Overview fetch error:', err);
    res.status(500).json({ error: 'Unable to load hospitality overview.' });
  }
});

router.get('/properties', async (req, res) => {
  try {
    const ownershipType = typeof req.query.ownershipType === 'string' ? req.query.ownershipType : null;
    const destination = typeof req.query.destination === 'string' ? req.query.destination : null;

    const result = await pool.query(
      `SELECT p.*, po.owner_name, ag.name AS aggregator_name,
              (SELECT COUNT(*)::int FROM rooms r WHERE r.property_id = p.id AND r.status <> 'out_of_service') AS active_rooms_count
       FROM properties p
       LEFT JOIN property_owners po ON po.id = p.owner_id
       LEFT JOIN aggregators ag ON ag.id = p.aggregator_id
       WHERE p.listing_status = 'published'
         AND ($1::text IS NULL OR p.ownership_type = $1)
         AND ($2::text IS NULL OR p.destination ILIKE '%' || $2 || '%')
       ORDER BY p.is_flagship DESC, p.id ASC`,
      [ownershipType, destination]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Public properties error:', err);
    res.status(500).json({ error: 'Failed to load properties' });
  }
});

router.get('/room-categories', async (_req, res) => {
  const result = await pool.query(
    `SELECT rc.*,
       COALESCE((
         SELECT json_agg(json_build_object('id', a.id, 'name', a.name, 'category', a.category))
         FROM room_category_amenities rca JOIN room_amenities a ON a.id = rca.amenity_id
         WHERE rca.category_id = rc.id
       ), '[]'::json) AS amenities
     FROM room_categories rc ORDER BY rc.base_rate ASC`
  );
  res.json(result.rows);
});

router.get('/rooms', async (req, res) => {
  try {
    const checkIn = typeof req.query.checkIn === 'string' ? req.query.checkIn : undefined;
    const checkOut = typeof req.query.checkOut === 'string' ? req.query.checkOut : undefined;
    const guests = req.query.guests ? Number(req.query.guests) : 1;
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const propertyId = req.query.propertyId ? Number(req.query.propertyId) : undefined;
    const ownershipType = typeof req.query.ownershipType === 'string' ? req.query.ownershipType : undefined;

    if (checkIn && checkOut) {
      const available = await findAvailableRooms({
        checkIn,
        checkOut,
        guests,
        categoryId,
        propertyId,
        ownershipType,
      });
      res.json(available);
      return;
    }

    const result = await pool.query(
      `SELECT r.*, rc.name AS category_name, rc.tier_group, rc.bed_configuration, rc.area_sqft,
              rc.check_in_policy, rc.check_out_policy,
              p.name AS property_name, p.ownership_type, p.destination,
              COALESCE((
                SELECT json_agg(json_build_object('id', a.id, 'name', a.name, 'category', a.category))
                FROM room_category_amenities rca JOIN room_amenities a ON a.id = rca.amenity_id
                WHERE rca.category_id = rc.id
              ), '[]'::json) AS amenities
       FROM rooms r
       JOIN room_categories rc ON rc.id = r.category_id
       JOIN properties p ON p.id = r.property_id
       WHERE p.listing_status = 'published'
         AND r.guest_capacity >= $1
         AND ($2::int IS NULL OR r.category_id = $2)
         AND ($3::int IS NULL OR r.property_id = $3)
         AND ($4::text IS NULL OR p.ownership_type = $4)
       ORDER BY p.is_flagship DESC, r.nightly_rate ASC, r.room_number ASC`,
      [guests, categoryId ?? null, propertyId ?? null, ownershipType ?? null]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Public rooms error:', err);
    res.status(500).json({ error: 'Failed to load rooms' });
  }
});

router.get('/rooms/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      `SELECT r.*, rc.name AS category_name, rc.tier_group, rc.description AS category_description,
              rc.bed_configuration, rc.area_sqft, rc.check_in_policy, rc.check_out_policy,
              p.name AS property_name, p.ownership_type, p.destination, p.location_address,
              p.owner_availability_status, p.availability_notes,
              COALESCE((
                SELECT json_agg(json_build_object('id', a.id, 'name', a.name, 'category', a.category))
                FROM room_category_amenities rca JOIN room_amenities a ON a.id = rca.amenity_id
                WHERE rca.category_id = rc.id
              ), '[]'::json) AS amenities
       FROM rooms r
       JOIN room_categories rc ON rc.id = r.category_id
       JOIN properties p ON p.id = r.property_id
       WHERE r.id = $1`,
      [id]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    const [upcoming, blockedProperty] = await Promise.all([
      pool.query(
        `SELECT check_in_date, check_out_date, status
         FROM reservations
         WHERE room_id = $1 AND status IN ('pending', 'confirmed', 'checked_in') AND check_out_date >= CURRENT_DATE
         ORDER BY check_in_date ASC`,
        [id]
      ),
      pool.query(
        `SELECT to_char(calendar_date, 'YYYY-MM-DD') AS calendar_date, status, reason
         FROM property_availability_calendar
         WHERE property_id = $1 AND status IN ('blocked', 'not_available', 'temporarily_closed') AND calendar_date >= CURRENT_DATE
         ORDER BY calendar_date ASC`,
        [result.rows[0].property_id]
      ),
    ]);
    res.json({
      ...result.rows[0],
      bookedRanges: upcoming.rows,
      blockedPropertyDates: blockedProperty.rows,
    });
  } catch (err) {
    console.error('Room detail error:', err);
    res.status(500).json({ error: 'Failed to load room details' });
  }
});

router.get('/menus', async (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category : null;
  const result = await pool.query(
    `SELECT * FROM food_menus
     WHERE is_active = TRUE AND ($1::text IS NULL OR category = $1)
     ORDER BY category ASC, course ASC, id ASC`,
    [category]
  );
  res.json(result.rows);
});

router.get('/venues', async (_req, res) => {
  const result = await pool.query(
    `SELECT e.*, p.name AS property_name, p.destination
     FROM events e
     JOIN properties p ON p.id = e.property_id
     ORDER BY e.capacity_max DESC`
  );
  res.json(result.rows);
});

router.get('/venues/:id', async (req, res) => {
  const id = Number(req.params.id);
  const result = await pool.query(
    `SELECT e.*, p.name AS property_name, p.destination, p.location_address
     FROM events e
     JOIN properties p ON p.id = e.property_id
     WHERE e.id = $1`,
    [id]
  );
  if (result.rowCount === 0) {
    res.status(404).json({ error: 'Venue not found' });
    return;
  }
  const bookedDates = await pool.query(
    `SELECT event_date, status FROM event_bookings WHERE event_id = $1 AND status IN ('confirmed', 'quoted') AND event_date >= CURRENT_DATE`,
    [id]
  );
  res.json({ ...result.rows[0], bookedDates: bookedDates.rows });
});

router.get('/experiences', async (_req, res) => {
  const result = await pool.query(
    `SELECT ex.*, p.name AS property_name, p.destination
     FROM experiences ex
     JOIN properties p ON p.id = ex.property_id
     ORDER BY ex.id ASC`
  );
  res.json(result.rows);
});

router.get('/packages', async (_req, res) => {
  const result = await pool.query(
    `SELECT p.*,
       COALESCE((
         SELECT json_agg(json_build_object('id', ps.id, 'pillarType', ps.pillar_type, 'serviceLabel', ps.service_label))
         FROM package_services ps WHERE ps.package_id = p.id
       ), '[]'::json) AS services
     FROM packages p
     WHERE p.is_active = TRUE
     ORDER BY p.id ASC`
  );
  res.json(result.rows);
});

router.get('/ancillary', async (_req, res) => {
  const result = await pool.query(
    `SELECT a.*, d.name AS department_name
     FROM ancillary_services a
     LEFT JOIN departments d ON d.id = a.department_id
     WHERE a.is_available = TRUE
     ORDER BY a.id ASC`
  );
  res.json(result.rows);
});

router.get('/reviews', async (_req, res) => {
  const result = await pool.query(
    `SELECT r.*, p.name AS property_name
     FROM reviews r
     LEFT JOIN properties p ON p.id = r.property_id
     WHERE r.published = TRUE
     ORDER BY r.created_at DESC`
  );
  res.json(result.rows);
});

router.get('/settings', async (_req, res) => {
  const result = await pool.query(`SELECT key, value, category, description, is_configurable_assumption FROM business_settings`);
  res.json(result.rows);
});

const enquirySchema = z.object({
  leadType: z.enum(['guest_enquiry', 'event_enquiry', 'corporate_tie_up', 'package_enquiry']).default('guest_enquiry'),
  fullName: z.string().min(2).max(150),
  email: z.string().email(),
  phone: z.string().max(40).optional(),
  source: z.string().max(60).default('Website'),
  subject: z.string().max(180).optional(),
  message: z.string().min(5).max(2500),
  packageId: z.coerce.number().int().optional(),
  preferredStartDate: z.string().optional(),
  guestsCount: z.coerce.number().int().min(1).optional(),
  organizationName: z.string().max(150).optional(),
});

router.post('/enquiries', optionalAuth, validateBody(enquirySchema), async (req, res) => {
  try {
    const d = req.body;
    const leadRes = await pool.query(
      `INSERT INTO leads (lead_type, full_name, email, phone, source, subject, message)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [d.leadType, d.fullName, d.email.toLowerCase(), d.phone ?? null, d.source, d.subject ?? null, d.message]
    );

    if (d.packageId) {
      await pool.query(
        `INSERT INTO package_enquiries (package_id, guest_id, contact_name, contact_email, contact_phone, preferred_start_date, guests_count, organization_name, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          d.packageId,
          req.user?.guestId ?? null,
          d.fullName,
          d.email.toLowerCase(),
          d.phone ?? null,
          d.preferredStartDate || null,
          d.guestsCount ?? 2,
          d.organizationName ?? null,
          d.message,
        ]
      );
    }

    res.status(201).json({
      message: 'Your enquiry has been received by the Brindhavanam hospitality desk.',
      lead: leadRes.rows[0],
    });
  } catch (err) {
    console.error('Enquiry error:', err);
    res.status(500).json({ error: 'Unable to submit enquiry.' });
  }
});

const eventEnquirySchema = z.object({
  eventId: z.coerce.number().int().positive(),
  organizerName: z.string().min(2).max(150),
  organizerEmail: z.string().email(),
  organizerPhone: z.string().min(6).max(40),
  eventType: z.string().min(2).max(80),
  eventDate: z.string().min(8),
  expectedGuests: z.coerce.number().int().min(5),
  requirements: z.string().max(2000).optional(),
});

router.post('/events/enquire', optionalAuth, validateBody(eventEnquirySchema), async (req, res) => {
  try {
    const d = req.body;
    const ref = `EVT-${Math.floor(1000 + Math.random() * 9000)}`;
    const result = await pool.query(
      `INSERT INTO event_bookings (
         enquiry_ref, event_id, guest_id, organizer_name, organizer_email, organizer_phone,
         event_type, event_date, expected_guests, requirements, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'enquiry')
       RETURNING *`,
      [
        ref,
        d.eventId,
        req.user?.guestId ?? null,
        d.organizerName,
        d.organizerEmail.toLowerCase(),
        d.organizerPhone,
        d.eventType,
        d.eventDate,
        d.expectedGuests,
        d.requirements ?? null,
      ]
    );

    await pool.query(
      `INSERT INTO leads (lead_type, full_name, email, phone, source, subject, message)
       VALUES ('event_enquiry', $1, $2, $3, 'Website Events Portal', $4, $5)`,
      [
        d.organizerName,
        d.organizerEmail.toLowerCase(),
        d.organizerPhone,
        `${d.eventType} (${d.expectedGuests} guests on ${d.eventDate})`,
        d.requirements || 'Event quotation requested',
      ]
    );

    res.status(201).json({
      message: 'Event enquiry submitted. Our Banquets & Events team will prepare your quotation.',
      booking: result.rows[0],
    });
  } catch (err) {
    console.error('Event enquiry error:', err);
    res.status(500).json({ error: 'Unable to submit event enquiry.' });
  }
});

const diningReqSchema = z.object({
  guestName: z.string().min(2).max(140),
  orderType: z.enum(['table_reservation', 'room_service', 'banquet_catering_enquiry']),
  diningVenue: z.string().max(80).optional(),
  roomNumber: z.string().max(30).optional(),
  scheduledFor: z.string().optional(),
  partySize: z.coerce.number().int().min(1).default(2),
  items: z.array(z.object({ menuId: z.number().optional(), name: z.string(), qty: z.number().int().min(1), price: z.number().min(0) })).default([]),
  specialNotes: z.string().max(1000).optional(),
  reservationId: z.coerce.number().int().optional(),
});

router.post('/dining/request', optionalAuth, validateBody(diningReqSchema), async (req, res) => {
  try {
    const d = req.body;
    const totalAmount = d.items.reduce((acc: number, item: any) => acc + item.qty * item.price, 0);
    const ref = `FB-${Math.floor(1000 + Math.random() * 9000)}`;
    const result = await pool.query(
      `INSERT INTO food_orders (
         order_ref, reservation_id, guest_id, guest_name, order_type, dining_venue,
         room_number, scheduled_for, party_size, items, total_amount, special_notes, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8::timestamptz, NOW()), $9, $10::jsonb, $11, $12, 'pending')
       RETURNING *`,
      [
        ref,
        d.reservationId ?? null,
        req.user?.guestId ?? null,
        d.guestName,
        d.orderType,
        d.diningVenue ?? (d.orderType === 'room_service' ? 'In-Room Dining' : 'Vana Multi-Cuisine Pavilion'),
        d.roomNumber ?? null,
        d.scheduledFor ?? null,
        d.partySize,
        JSON.stringify(d.items),
        totalAmount,
        d.specialNotes ?? null,
      ]
    );
    res.status(201).json({
      message: 'Dining request received by our Food & Beverage team.',
      order: result.rows[0],
    });
  } catch (err) {
    console.error('Dining request error:', err);
    res.status(500).json({ error: 'Unable to record dining request.' });
  }
});

const experienceBookSchema = z.object({
  experienceId: z.coerce.number().int().positive(),
  guestName: z.string().min(2).max(140),
  guestEmail: z.string().email().optional(),
  scheduledDate: z.string().min(8),
  timeSlot: z.string().min(2).max(40),
  participants: z.coerce.number().int().min(1).default(1),
  reservationId: z.coerce.number().int().optional(),
  notes: z.string().max(1000).optional(),
});

router.post('/experiences/book', optionalAuth, validateBody(experienceBookSchema), async (req, res) => {
  try {
    const d = req.body;
    const expRes = await pool.query('SELECT id, price, is_available FROM experiences WHERE id = $1', [d.experienceId]);
    if (expRes.rowCount === 0 || !expRes.rows[0].is_available) {
      res.status(404).json({ error: 'Selected experience is currently unavailable.' });
      return;
    }
    const totalAmount = Number(expRes.rows[0].price) * d.participants;
    const ref = `EXP-${Math.floor(1000 + Math.random() * 9000)}`;
    const result = await pool.query(
      `INSERT INTO experience_bookings (
         booking_ref, experience_id, reservation_id, guest_id, guest_name, guest_email,
         scheduled_date, time_slot, participants, total_amount, notes, status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'requested')
       RETURNING *`,
      [
        ref,
        d.experienceId,
        d.reservationId ?? null,
        req.user?.guestId ?? null,
        d.guestName,
        d.guestEmail ?? req.user?.email ?? null,
        d.scheduledDate,
        d.timeSlot,
        d.participants,
        totalAmount,
        d.notes ?? null,
      ]
    );
    res.status(201).json({
      message: 'Leisure experience request confirmed in queue.',
      booking: result.rows[0],
    });
  } catch (err) {
    console.error('Experience booking error:', err);
    res.status(500).json({ error: 'Unable to book experience.' });
  }
});

export default router;
