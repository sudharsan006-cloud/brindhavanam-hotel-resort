import { pool } from '../db/pool.js';

export interface AvailabilitySearchParams {
  checkIn: string;
  checkOut: string;
  guests?: number;
  categoryId?: number;
  propertyId?: number;
  ownershipType?: string;
}

export async function findAvailableRooms(params: AvailabilitySearchParams) {
  const { checkIn, checkOut, guests = 1, categoryId, propertyId, ownershipType } = params;

  const query = `
    SELECT
      r.*,
      rc.name AS category_name,
      rc.tier_group,
      rc.slug AS category_slug,
      rc.bed_configuration,
      rc.area_sqft,
      rc.check_in_policy,
      rc.check_out_policy,
      p.name AS property_name,
      p.ownership_type,
      p.destination,
      p.location_address,
      COALESCE(
        (
          SELECT json_agg(json_build_object('id', a.id, 'name', a.name, 'category', a.category))
          FROM room_category_amenities rca
          JOIN room_amenities a ON a.id = rca.amenity_id
          WHERE rca.category_id = rc.id
        ),
        '[]'::json
      ) AS amenities
    FROM rooms r
    JOIN room_categories rc ON rc.id = r.category_id
    JOIN properties p ON p.id = r.property_id
    WHERE r.is_bookable = TRUE
      AND r.status <> 'out_of_service'
      AND r.status <> 'maintenance'
      AND p.listing_status = 'published'
      AND p.owner_availability_status NOT IN ('not_available', 'temporarily_closed')
      AND r.guest_capacity >= $3
      AND ($4::int IS NULL OR r.category_id = $4)
      AND ($5::int IS NULL OR r.property_id = $5)
      AND ($6::text IS NULL OR p.ownership_type = $6)
      AND NOT EXISTS (
        SELECT 1
        FROM reservations res
        WHERE res.room_id = r.id
          AND res.status IN ('pending', 'confirmed', 'checked_in')
          AND res.check_in_date < $2::date
          AND res.check_out_date > $1::date
      )
      AND NOT EXISTS (
        SELECT 1
        FROM room_availability ra
        WHERE ra.room_id = r.id
          AND ra.status IN ('blocked', 'maintenance', 'seasonal_hold')
          AND ra.date_from < $2::date
          AND ra.date_to > $1::date
      )
      AND NOT EXISTS (
        SELECT 1
        FROM property_availability_calendar pac
        WHERE pac.property_id = p.id
          AND pac.status IN ('blocked', 'not_available', 'temporarily_closed')
          AND pac.calendar_date >= $1::date
          AND pac.calendar_date < $2::date
      )
    ORDER BY p.is_flagship DESC, r.nightly_rate ASC, r.room_number ASC
  `;

  const result = await pool.query(query, [
    checkIn,
    checkOut,
    guests,
    categoryId ?? null,
    propertyId ?? null,
    ownershipType ?? null,
  ]);
  return result.rows;
}

export async function assertRoomBookable(
  roomId: number,
  checkIn: string,
  checkOut: string,
  excludeReservationId?: number
): Promise<{
  ok: boolean;
  reason?: string;
  room?: {
    id: number;
    property_id: number;
    nightly_rate: number;
    guest_capacity: number;
    status: string;
    is_bookable: boolean;
    room_name: string;
  };
}> {
  const roomRes = await pool.query(
    `SELECT r.id, r.property_id, r.nightly_rate, r.guest_capacity, r.status, r.is_bookable, r.room_name,
            p.listing_status, p.owner_availability_status, p.name AS property_name
     FROM rooms r
     JOIN properties p ON p.id = r.property_id
     WHERE r.id = $1`,
    [roomId]
  );

  if (roomRes.rowCount === 0) {
    return { ok: false, reason: 'Room not found' };
  }

  const room = roomRes.rows[0];
  if (room.status === 'out_of_service' || !room.is_bookable) {
    return {
      ok: false,
      reason: `Room '${room.room_name}' is currently out of service and cannot be booked.`,
    };
  }
  if (room.status === 'maintenance') {
    return {
      ok: false,
      reason: `Room '${room.room_name}' is under maintenance and cannot be booked.`,
    };
  }
  if (room.listing_status !== 'published') {
    return {
      ok: false,
      reason: 'Selected property is not currently published for booking.',
    };
  }
  if (['not_available', 'temporarily_closed'].includes(room.owner_availability_status)) {
    return {
      ok: false,
      reason: `${room.property_name} is currently marked '${room.owner_availability_status.replace(/_/g, ' ')}' by its property owner and cannot accept new bookings.`,
    };
  }

  const overlapRes = await pool.query(
    `SELECT id, booking_ref
     FROM reservations
     WHERE room_id = $1
       AND status IN ('pending', 'confirmed', 'checked_in')
       AND ($4::int IS NULL OR id <> $4)
       AND check_in_date < $3::date
       AND check_out_date > $2::date
     LIMIT 1`,
    [roomId, checkIn, checkOut, excludeReservationId ?? null]
  );

  if ((overlapRes.rowCount ?? 0) > 0) {
    return {
      ok: false,
      reason: `Room is already reserved for overlapping dates (Ref: ${overlapRes.rows[0].booking_ref}).`,
    };
  }

  const blockRes = await pool.query(
    `SELECT reason
     FROM room_availability
     WHERE room_id = $1
       AND status IN ('blocked', 'maintenance', 'seasonal_hold')
       AND date_from < $3::date
       AND date_to > $2::date
     LIMIT 1`,
    [roomId, checkIn, checkOut]
  );

  if ((blockRes.rowCount ?? 0) > 0) {
    return {
      ok: false,
      reason: `Room is blocked during selected dates: ${blockRes.rows[0].reason || 'Unavailable'}.`,
    };
  }

  const propBlockRes = await pool.query(
    `SELECT to_char(calendar_date, 'YYYY-MM-DD') AS blocked_date, status, reason
     FROM property_availability_calendar
     WHERE property_id = $1
       AND status IN ('blocked', 'not_available', 'temporarily_closed')
       AND calendar_date >= $2::date
       AND calendar_date < $3::date
     ORDER BY calendar_date ASC
     LIMIT 1`,
    [room.property_id, checkIn, checkOut]
  );

  if ((propBlockRes.rowCount ?? 0) > 0) {
    const b = propBlockRes.rows[0];
    return {
      ok: false,
      reason: `Property dates are unavailable on ${b.blocked_date}${b.reason ? ` (${b.reason})` : ''}.`,
    };
  }

  return { ok: true, room };
}
