import { pool } from '../db/pool.js';
import { getFinancialSummary } from './financeService.js';

export interface HospitalityKpis {
  periodStart: string;
  periodEnd: string;
  periodDays: number;
  totalRooms: number;
  bookableRooms: number;
  outOfServiceRooms: number;
  availableRoomNights: number;
  occupiedRoomNights: number;
  occupancyRate: number;
  roomRevenue: number;
  adr: number;
  revPar: number;
  guestSatisfactionScore: number;
  eligibleFeedbackCount: number;
  repeatGuestRate: number;
  repeatGuestsCount: number;
  totalCompletedGuests: number;
  onlineReviewRating: number;
  publishedReviewsCount: number;
  netProfitMargin: number;
  grossRevenue: number;
  ebitda: number;
  netProfit: number;
  reservationsByChannel: Array<{ channel: string; count: number; revenue: number }>;
}

export async function getHospitalityKpis(
  startDate: string,
  endDate: string,
  propertyId?: number
): Promise<HospitalityKpis> {
  // 1. Period length in room nights (inclusive startDate through endDate)
  const daysRes = await pool.query(
    `SELECT GREATEST(1, ($2::date - $1::date) + 1) AS period_days`,
    [startDate, endDate]
  );
  const periodDays = Number(daysRes.rows[0].period_days);

  // 2. Room inventory counts
  const roomCountRes = await pool.query(
    `SELECT
       COUNT(*)::int AS total_rooms,
       COUNT(*) FILTER (WHERE status <> 'out_of_service' AND is_bookable = TRUE)::int AS bookable_rooms,
       COUNT(*) FILTER (WHERE status = 'out_of_service' OR is_bookable = FALSE)::int AS out_of_service_rooms
     FROM rooms
     WHERE ($1::int IS NULL OR property_id = $1)`,
    [propertyId ?? null]
  );
  const { total_rooms, bookable_rooms, out_of_service_rooms } =
    roomCountRes.rows[0];
  const availableRoomNights = Number(bookable_rooms) * periodDays;

  // 3. Occupied room nights overlapping [startDate, endDate]
  // Note: A stay from check_in_date to check_out_date occupies nights [check_in_date, check_out_date - 1]
  // We compute overlap with [startDate, endDate + 1 day)
  const occRes = await pool.query(
    `SELECT
       COALESCE(
         SUM(
           GREATEST(
             0,
             LEAST(check_out_date, ($2::date + INTERVAL '1 day')::date)
             - GREATEST(check_in_date, $1::date)
           )
         ),
         0
       )::int AS occupied_nights,
       COALESCE(
         SUM(
           GREATEST(
             0,
             LEAST(check_out_date, ($2::date + INTERVAL '1 day')::date)
             - GREATEST(check_in_date, $1::date)
           ) * nightly_rate_snapshot
         ),
         0
       ) AS earned_room_revenue
     FROM reservations
     WHERE status IN ('confirmed', 'checked_in', 'checked_out')
       AND ($3::int IS NULL OR property_id = $3)
       AND check_in_date <= $2::date
       AND check_out_date > $1::date`,
    [startDate, endDate, propertyId ?? null]
  );

  const occupiedRoomNights = Number(occRes.rows[0].occupied_nights);
  const proratedRoomRevenue = Number(occRes.rows[0].earned_room_revenue);

  // Also check recorded room_accommodation revenue in period; use recorded if > 0 else prorated
  const recordedRoomRevRes = await pool.query(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM revenue_records
     WHERE pillar = 'room_accommodation'
       AND recorded_date BETWEEN $1::date AND $2::date
       AND ($3::int IS NULL OR property_id = $3)`,
    [startDate, endDate, propertyId ?? null]
  );
  const recordedRoomRevenue = Number(recordedRoomRevRes.rows[0].total);
  const roomRevenue =
    recordedRoomRevenue > 0 ? recordedRoomRevenue : proratedRoomRevenue;

  const occupancyRate =
    availableRoomNights > 0
      ? Number(((occupiedRoomNights / availableRoomNights) * 100).toFixed(2))
      : 0;

  // Standard USALI definitions:
  // ADR = Room Revenue / Occupied Room Nights
  // RevPAR = Room Revenue / Available Room Nights
  const adr =
    occupiedRoomNights > 0
      ? Number((roomRevenue / occupiedRoomNights).toFixed(2))
      : 0;
  const revPar =
    availableRoomNights > 0
      ? Number((roomRevenue / availableRoomNights).toFixed(2))
      : 0;

  // 4. Guest Satisfaction Score from eligible guest feedback in period
  const fbRes = await pool.query(
    `SELECT
       COUNT(*)::int AS count,
       COALESCE(AVG(overall_rating), 0) AS avg_rating
     FROM feedback
     WHERE is_eligible_stay = TRUE
       AND created_at::date BETWEEN $1::date AND $2::date
       AND ($3::int IS NULL OR property_id = $3)`,
    [startDate, endDate, propertyId ?? null]
  );
  const eligibleFeedbackCount = Number(fbRes.rows[0].count);
  const guestSatisfactionScore = Number(
    Number(fbRes.rows[0].avg_rating).toFixed(2)
  );

  // 5. Repeat Guest Rate (guests with >1 completed/confirmed stays vs >=1)
  const repeatRes = await pool.query(
    `WITH stay_counts AS (
       SELECT g.id,
              GREATEST(
                g.completed_stays_count,
                COUNT(r.id) FILTER (WHERE r.status IN ('confirmed', 'checked_in', 'checked_out'))
              ) AS total_stays
       FROM guests g
       LEFT JOIN reservations r ON r.guest_id = g.id
         AND ($1::int IS NULL OR r.property_id = $1)
       GROUP BY g.id, g.completed_stays_count
     )
     SELECT
       COUNT(*) FILTER (WHERE total_stays >= 1)::int AS total_completed_guests,
       COUNT(*) FILTER (WHERE total_stays > 1)::int AS repeat_guests_count
     FROM stay_counts`,
    [propertyId ?? null]
  );
  const totalCompletedGuests = Number(repeatRes.rows[0].total_completed_guests);
  const repeatGuestsCount = Number(repeatRes.rows[0].repeat_guests_count);
  const repeatGuestRate =
    totalCompletedGuests > 0
      ? Number(((repeatGuestsCount / totalCompletedGuests) * 100).toFixed(2))
      : 0;

  // 6. Online Review Rating from published reviews
  const revStatsRes = await pool.query(
    `SELECT
       COUNT(*)::int AS count,
       COALESCE(AVG(rating), 0) AS avg_rating
     FROM reviews
     WHERE published = TRUE
       AND ($1::int IS NULL OR property_id = $1)`,
    [propertyId ?? null]
  );
  const publishedReviewsCount = Number(revStatsRes.rows[0].count);
  const onlineReviewRating = Number(
    Number(revStatsRes.rows[0].avg_rating).toFixed(2)
  );

  // 7. Financial KPIs
  const finance = await getFinancialSummary(startDate, endDate, propertyId);

  // 8. Reservations breakdown by booking channel
  const channelRes = await pool.query(
    `SELECT
       bc.name AS channel,
       COUNT(r.id)::int AS count,
       COALESCE(SUM(r.total_amount), 0) AS revenue
     FROM booking_channels bc
     LEFT JOIN reservations r ON r.channel_id = bc.id
       AND r.status <> 'cancelled'
       AND r.check_in_date <= $2::date
       AND r.check_out_date >= $1::date
       AND ($3::int IS NULL OR r.property_id = $3)
     GROUP BY bc.id, bc.name
     ORDER BY count DESC, bc.name ASC`,
    [startDate, endDate, propertyId ?? null]
  );

  return {
    periodStart: startDate,
    periodEnd: endDate,
    periodDays,
    totalRooms: Number(total_rooms),
    bookableRooms: Number(bookable_rooms),
    outOfServiceRooms: Number(out_of_service_rooms),
    availableRoomNights,
    occupiedRoomNights,
    occupancyRate,
    roomRevenue: Number(roomRevenue.toFixed(2)),
    adr,
    revPar,
    guestSatisfactionScore,
    eligibleFeedbackCount,
    repeatGuestRate,
    repeatGuestsCount,
    totalCompletedGuests,
    onlineReviewRating,
    publishedReviewsCount,
    netProfitMargin: finance.netProfitMargin,
    grossRevenue: finance.grossRevenue,
    ebitda: finance.ebitda,
    netProfit: finance.netProfit,
    reservationsByChannel: channelRes.rows.map((row) => ({
      channel: row.channel,
      count: Number(row.count),
      revenue: Number(Number(row.revenue).toFixed(2)),
    })),
  };
}
