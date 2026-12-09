import { Router } from 'express';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { optionalAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { assertRoomBookable, findAvailableRooms } from '../services/availabilityService.js';
import {
  evaluateMembershipBenefitsForUser,
  recordMembershipBenefitUsage,
} from '../services/membershipBenefitsService.js';
import { recordAudit } from '../services/auditService.js';

const router = Router();

const checkAvailabilitySchema = z.object({
  checkIn: z.string().min(8),
  checkOut: z.string().min(8),
  guests: z.coerce.number().int().min(1).default(1),
  roomId: z.coerce.number().int().optional(),
  categoryId: z.coerce.number().int().optional(),
  propertyId: z.coerce.number().int().optional(),
});

router.post('/check-availability', validateBody(checkAvailabilitySchema), async (req, res) => {
  try {
    const { checkIn, checkOut, guests, roomId, categoryId, propertyId } = req.body;
    if (new Date(checkOut) <= new Date(checkIn)) {
      res.status(400).json({ error: 'Check-out date must be after check-in date.' });
      return;
    }

    if (roomId) {
      const check = await assertRoomBookable(roomId, checkIn, checkOut);
      res.json({ available: check.ok, reason: check.reason ?? null, room: check.room ?? null });
      return;
    }

    const rooms = await findAvailableRooms({ checkIn, checkOut, guests, categoryId, propertyId });
    res.json({ available: rooms.length > 0, count: rooms.length, rooms });
  } catch (err) {
    console.error('Availability check error:', err);
    res.status(500).json({ error: 'Failed to check availability' });
  }
});

const createBookingSchema = z.object({
  roomId: z.coerce.number().int().positive(),
  checkInDate: z.string().min(8),
  checkOutDate: z.string().min(8),
  adults: z.coerce.number().int().min(1).default(1),
  children: z.coerce.number().int().min(0).default(0),
  guestName: z.string().min(2).max(150),
  guestEmail: z.string().email(),
  guestPhone: z.string().min(6).max(40).optional(),
  channelCode: z.enum(['website', 'ota', 'direct', 'call_center', 'walk_in']).default('website'),
  specialRequests: z.string().max(1500).optional(),
  arrivalEta: z.string().max(60).optional(),
  promoCode: z.string().max(40).optional(),
  applyMembershipBenefit: z.boolean().optional().default(true),
  status: z.enum(['pending', 'confirmed']).optional(),
});

router.post('/quote', optionalAuth, async (req, res) => {
  try {
    const roomId = Number(req.body?.roomId);
    const checkInDate = String(req.body?.checkInDate || '');
    const checkOutDate = String(req.body?.checkOutDate || '');
    const promoCode = typeof req.body?.promoCode === 'string' ? req.body.promoCode.trim() : null;
    if (!roomId || !checkInDate || !checkOutDate) {
      res.status(400).json({ error: 'roomId, checkInDate, and checkOutDate are required.' });
      return;
    }
    const nights = Math.round((new Date(checkOutDate).getTime() - new Date(checkInDate).getTime()) / 86400000);
    if (nights <= 0) {
      res.status(400).json({ error: 'Check-out must be after check-in.' });
      return;
    }

    const roomQ = await pool.query(
      `SELECT id, category_id, nightly_rate, room_name FROM rooms WHERE id = $1`,
      [roomId]
    );
    if (roomQ.rowCount === 0) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    const room = roomQ.rows[0];
    const baseSubtotal = Number((Number(room.nightly_rate) * nights).toFixed(2));
    const check = await assertRoomBookable(roomId, checkInDate, checkOutDate);

    let membershipBenefit = null;
    if (req.user) {
      membershipBenefit = await evaluateMembershipBenefitsForUser({
        userId: req.user.id,
        serviceType: 'room_accommodation',
        baseAmount: baseSubtotal,
        categoryId: Number(room.category_id),
        promoCode,
        bookingDate: checkInDate,
      });
    }

    const discountAmount = membershipBenefit?.discountAmount ?? 0;
    const netSubtotal = Number(Math.max(0, baseSubtotal - discountAmount).toFixed(2));
    const settingsRes = await pool.query(`SELECT value FROM business_settings WHERE key = 'tax_rate_percent'`);
    const taxRate = Number(settingsRes.rows[0]?.value?.rate ?? 12);
    const taxAmount = Number(((netSubtotal * taxRate) / 100).toFixed(2));

    res.json({
      available: check.ok,
      unavailableReason: check.reason ?? null,
      nights,
      baseSubtotal,
      discountAmount,
      netSubtotal,
      taxRate,
      taxAmount,
      grandTotal: Number((netSubtotal + taxAmount).toFixed(2)),
      membershipBenefit,
    });
  } catch (err) {
    console.error('Booking quote error:', err);
    res.status(500).json({ error: 'Unable to calculate stay quote.' });
  }
});

router.post('/', optionalAuth, validateBody(createBookingSchema), async (req, res) => {
  try {
    const d = req.body;
    const ci = new Date(d.checkInDate);
    const co = new Date(d.checkOutDate);
    const nights = Math.round((co.getTime() - ci.getTime()) / (1000 * 60 * 60 * 24));
    if (nights <= 0) {
      res.status(400).json({ error: 'Check-out date must be at least 1 night after check-in.' });
      return;
    }

    const check = await assertRoomBookable(d.roomId, d.checkInDate, d.checkOutDate);
    if (!check.ok || !check.room) {
      res.status(409).json({ error: check.reason || 'Room is not available for selected dates.' });
      return;
    }

    if (d.adults + d.children > check.room.guest_capacity) {
      res.status(400).json({
        error: `Selected room accommodates up to ${check.room.guest_capacity} guests.`,
      });
      return;
    }

    const created = await withTransaction(async (client) => {
      const normalizedEmail = d.guestEmail.toLowerCase().trim();
      let guestId: number;
      const gExisting = await client.query('SELECT id FROM guests WHERE email = $1', [normalizedEmail]);
      if ((gExisting.rowCount ?? 0) > 0) {
        guestId = gExisting.rows[0].id;
      } else {
        const refCode = `BRIND-${normalizedEmail.slice(0, 4).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`;
        const gRes = await client.query(
          `INSERT INTO guests (user_id, full_name, email, phone, referral_code)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [req.user?.id ?? null, d.guestName, normalizedEmail, d.guestPhone ?? null, refCode]
        );
        guestId = gRes.rows[0].id;
      }

      const chRes = await client.query('SELECT id FROM booking_channels WHERE code = $1', [d.channelCode]);
      const channelId = chRes.rows[0].id;

      const rate = Number(check.room!.nightly_rate);
      const baseSubtotal = Number((rate * nights).toFixed(2));

      let membershipId: number | null = null;
      let membershipDiscount = 0;
      let appliedBenefitId: number | null = null;
      let appliedBenefitName: string | null = null;

      if (req.user && d.applyMembershipBenefit !== false) {
        const roomCatQ = await client.query('SELECT category_id FROM rooms WHERE id = $1', [d.roomId]);
        const evalRes = await evaluateMembershipBenefitsForUser({
          userId: req.user.id,
          serviceType: 'room_accommodation',
          baseAmount: baseSubtotal,
          categoryId: Number(roomCatQ.rows[0]?.category_id || 0) || undefined,
          promoCode: d.promoCode ?? null,
          bookingDate: d.checkInDate,
        });
        if (evalRes.eligible && evalRes.membershipId) {
          membershipId = evalRes.membershipId;
          if (evalRes.discountAmount > 0 && evalRes.bestBenefitId) {
            membershipDiscount = evalRes.discountAmount;
            appliedBenefitId = evalRes.bestBenefitId;
            appliedBenefitName = evalRes.bestBenefitName;
          }
        }
      }

      const roomSubtotal = Number(Math.max(0, baseSubtotal - membershipDiscount).toFixed(2));
      const bookingRef = `BRV-${Math.floor(10000 + Math.random() * 90000)}`;
      const isStaff = req.user && ['admin', 'front_office'].includes(req.user.roleCode);
      const initialStatus = isStaff && d.status ? d.status : d.channelCode === 'website' ? 'confirmed' : 'pending';

      const resRow = await client.query(
        `INSERT INTO reservations (
           booking_ref, guest_id, property_id, room_id, channel_id,
           check_in_date, check_out_date, nights, adults, children,
           nightly_rate_snapshot, total_amount, membership_id, membership_discount, promo_code,
           status, payment_status, pre_arrival_status, special_requests, arrival_eta, created_by
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'unpaid', $17, $18, $19, $20)
         RETURNING *`,
        [
          bookingRef,
          guestId,
          check.room!.property_id,
          d.roomId,
          channelId,
          d.checkInDate,
          d.checkOutDate,
          nights,
          d.adults,
          d.children,
          rate,
          roomSubtotal,
          membershipId,
          membershipDiscount,
          d.promoCode ?? null,
          initialStatus,
          initialStatus === 'confirmed' ? 'pre_arrival_ready' : 'pending_confirmation',
          d.specialRequests ?? null,
          d.arrivalEta ?? null,
          req.user?.id ?? null,
        ]
      );

      const reservation = resRow.rows[0];
      if (membershipId && appliedBenefitId && membershipDiscount > 0) {
        await recordMembershipBenefitUsage(client, {
          membershipId,
          benefitId: appliedBenefitId,
          reservationId: reservation.id,
          serviceType: 'room_accommodation',
          discountApplied: membershipDiscount,
          notes: `${appliedBenefitName} applied to booking ${bookingRef}`,
        });
      }

      const settingsRes = await client.query(`SELECT value FROM business_settings WHERE key = 'tax_rate_percent'`);
      const taxRate = Number(settingsRes.rows[0]?.value?.rate ?? 12);
      const taxAmount = Number(((roomSubtotal * taxRate) / 100).toFixed(2));
      const grandTotal = Number((roomSubtotal + taxAmount).toFixed(2));

      const lineItems: Array<{ label: string; amount: number }> = [
        { label: `${nights} nights — ${check.room!.room_name}`, amount: baseSubtotal },
      ];
      if (membershipDiscount > 0) {
        lineItems.push({
          label: `${appliedBenefitName || 'Membership Privilege Discount'}`,
          amount: -membershipDiscount,
        });
      }

      await client.query(
        `INSERT INTO bills (bill_number, reservation_id, guest_id, room_charges, tax_amount, total_amount, line_items)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          `BILL-${bookingRef}`,
          reservation.id,
          guestId,
          roomSubtotal,
          taxAmount,
          grandTotal,
          JSON.stringify(lineItems),
        ]
      );

      if (initialStatus === 'confirmed') {
        await client.query(
          `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
           VALUES ('room_accommodation', $1, 'reservation', $2, $3, $4, CURRENT_DATE, $5)`,
          [
            check.room!.property_id,
            reservation.id,
            `Confirmed reservation ${bookingRef}`,
            roomSubtotal,
            req.user?.id ?? null,
          ]
        );
      }

      return { reservation, billTotal: grandTotal, taxRate, membershipDiscount, appliedBenefitName };
    });

    await recordAudit({
      userId: req.user?.id ?? null,
      action: 'reservation_created',
      entityType: 'reservations',
      entityId: created.reservation.id,
      details: {
        bookingRef: created.reservation.booking_ref,
        channel: d.channelCode,
        membershipDiscount: created.membershipDiscount,
      },
    });

    res.status(201).json({
      message: `Reservation ${created.reservation.booking_ref} recorded successfully.`,
      reservation: created.reservation,
      billTotal: created.billTotal,
      taxRatePercent: created.taxRate,
      membershipDiscount: created.membershipDiscount,
      appliedBenefitName: created.appliedBenefitName,
    });
  } catch (err) {
    console.error('Create booking error:', err);
    res.status(500).json({ error: 'Unable to create reservation.' });
  }
});

router.get('/:ref', optionalAuth, async (req, res) => {
  try {
    const ref = String(req.params.ref).trim().toUpperCase();
    const result = await pool.query(
      `SELECT r.*, g.full_name AS guest_name, g.email AS guest_email, g.phone AS guest_phone,
              rm.room_number, rm.room_name, p.name AS property_name, p.ownership_type,
              bc.name AS channel_name, bc.code AS channel_code
       FROM reservations r
       JOIN guests g ON g.id = r.guest_id
       JOIN rooms rm ON rm.id = r.room_id
       JOIN properties p ON p.id = r.property_id
       JOIN booking_channels bc ON bc.id = r.channel_id
       WHERE r.booking_ref = $1`,
      [ref]
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: 'Reservation reference not found' });
      return;
    }
    const row = result.rows[0];
    const isOwner = req.user?.guestId === row.guest_id || (req.user && ['admin', 'front_office', 'concierge'].includes(req.user.roleCode));
    if (!isOwner) {
      res.json({
        booking_ref: row.booking_ref,
        status: row.status,
        check_in_date: row.check_in_date,
        check_out_date: row.check_out_date,
        property_name: row.property_name,
        room_name: row.room_name,
      });
      return;
    }
    res.json(row);
  } catch (err) {
    console.error('Lookup booking error:', err);
    res.status(500).json({ error: 'Unable to lookup reservation' });
  }
});

export default router;
