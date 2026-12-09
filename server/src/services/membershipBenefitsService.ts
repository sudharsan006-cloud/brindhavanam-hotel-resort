import type { PoolClient } from 'pg';
import { pool } from '../db/pool.js';

export interface BenefitEvaluationResult {
  eligible: boolean;
  membershipId: number | null;
  membershipCode: string | null;
  tier: string | null;
  planName: string | null;
  bestBenefitId: number | null;
  bestBenefitName: string | null;
  discountPercent: number;
  discountAmount: number;
  applicableBenefits: Array<{
    id: number;
    benefit_code: string;
    benefit_name: string;
    benefit_type: string;
    discount_percent: number;
    benefit_value: string | null;
    remaining_uses: number | null;
    stackable_with_promo: boolean;
    reason?: string;
  }>;
  reason?: string;
}

export async function getConfiguredGracePeriodDays(): Promise<number> {
  const res = await pool.query(
    `SELECT value FROM business_settings WHERE key = 'membership_grace_period_days'`
  );
  const days = Number(res.rows[0]?.value?.days ?? 0);
  return Number.isFinite(days) && days >= 0 ? days : 0;
}

export async function findActiveGuestMembership(userId: number) {
  const globalGrace = await getConfiguredGracePeriodDays();
  const res = await pool.query(
    `SELECT m.*, mp.plan_name, mp.price AS plan_price, mp.duration_days
     FROM memberships m
     JOIN membership_plans mp ON mp.id = m.plan_id
     WHERE m.user_id = $1
       AND m.membership_type = 'guest'
       AND m.status = 'active'
       AND (m.start_date IS NULL OR m.start_date <= CURRENT_DATE)
       AND (
         m.expiry_date IS NULL
         OR CURRENT_DATE <= (m.expiry_date + (GREATEST(m.grace_period_days, $2) * INTERVAL '1 day'))
       )
     ORDER BY mp.sort_order DESC, m.id DESC
     LIMIT 1`,
    [userId, globalGrace]
  );
  return res.rows[0] ?? null;
}

export async function evaluateMembershipBenefitsForUser(params: {
  userId: number;
  serviceType:
    | 'room_accommodation'
    | 'food_beverage'
    | 'leisure_experiences'
    | 'events_banquets'
    | 'packages'
    | 'ancillary';
  baseAmount: number;
  categoryId?: number;
  promoCode?: string | null;
  bookingDate?: string;
}): Promise<BenefitEvaluationResult> {
  const { userId, serviceType, baseAmount, categoryId, promoCode, bookingDate } = params;
  const active = await findActiveGuestMembership(userId);
  if (!active) {
    return {
      eligible: false,
      membershipId: null,
      membershipCode: null,
      tier: null,
      planName: null,
      bestBenefitId: null,
      bestBenefitName: null,
      discountPercent: 0,
      discountAmount: 0,
      applicableBenefits: [],
      reason: 'No active non-expired guest membership found.',
    };
  }

  const targetDate = bookingDate || new Date().toISOString().slice(0, 10);
  const benRes = await pool.query(
    `SELECT mb.*,
            (SELECT COUNT(*)::int FROM membership_usage mu
             WHERE mu.membership_id = $1 AND mu.benefit_id = mb.id
               AND ($2::date IS NULL OR mu.usage_date >= $2::date)) AS used_count
     FROM membership_benefits mb
     WHERE mb.plan_id = $3
       AND mb.status = 'active'
       AND mb.applicable_service IN ($4, 'all')
       AND (mb.valid_from IS NULL OR $5::date >= mb.valid_from)
       AND (mb.valid_to IS NULL OR $5::date <= mb.valid_to)
     ORDER BY mb.discount_percent DESC, mb.reservation_priority DESC, mb.id ASC`,
    [active.id, active.start_date, active.plan_id, serviceType, targetDate]
  );

  const hasPromo = Boolean(promoCode && promoCode.trim().length > 0);
  const eligibleList: BenefitEvaluationResult['applicableBenefits'] = [];
  let bestDiscountPct = 0;
  let bestBenefitId: number | null = null;
  let bestBenefitName: string | null = null;

  for (const b of benRes.rows) {
    const eligibleCats: number[] = Array.isArray(b.eligible_room_categories)
      ? b.eligible_room_categories.map(Number)
      : [];
    if (categoryId && eligibleCats.length > 0 && !eligibleCats.includes(categoryId)) {
      continue;
    }

    const usageLimit = b.usage_limit !== null && b.usage_limit !== undefined ? Number(b.usage_limit) : null;
    const usedCount = Number(b.used_count ?? 0);
    if (usageLimit !== null && usedCount >= usageLimit) {
      continue;
    }

    // Rule: Avoid double application of incompatible discounts
    if (hasPromo && !b.stackable_with_promo && Number(b.discount_percent) > 0) {
      eligibleList.push({
        id: b.id,
        benefit_code: b.benefit_code,
        benefit_name: b.benefit_name,
        benefit_type: b.benefit_type,
        discount_percent: Number(b.discount_percent),
        benefit_value: b.benefit_value,
        remaining_uses: usageLimit !== null ? Math.max(0, usageLimit - usedCount) : null,
        stackable_with_promo: Boolean(b.stackable_with_promo),
        reason: 'Not stackable with promotional code supplied.',
      });
      continue;
    }

    const pct = Number(b.discount_percent ?? 0);
    if (pct > bestDiscountPct) {
      bestDiscountPct = pct;
      bestBenefitId = b.id;
      bestBenefitName = b.benefit_name;
    }

    eligibleList.push({
      id: b.id,
      benefit_code: b.benefit_code,
      benefit_name: b.benefit_name,
      benefit_type: b.benefit_type,
      discount_percent: pct,
      benefit_value: b.benefit_value,
      remaining_uses: usageLimit !== null ? Math.max(0, usageLimit - usedCount) : null,
      stackable_with_promo: Boolean(b.stackable_with_promo),
    });
  }

  const discountAmount = Number(((Math.max(0, baseAmount) * bestDiscountPct) / 100).toFixed(2));
  return {
    eligible: eligibleList.length > 0,
    membershipId: active.id,
    membershipCode: active.membership_code,
    tier: active.tier,
    planName: active.plan_name,
    bestBenefitId,
    bestBenefitName,
    discountPercent: bestDiscountPct,
    discountAmount,
    applicableBenefits: eligibleList,
    reason:
      hasPromo && bestDiscountPct === 0
        ? 'Promotional discount excluded incompatible non-stackable membership discount.'
        : undefined,
  };
}

export async function recordMembershipBenefitUsage(
  client: PoolClient,
  params: {
    membershipId: number;
    benefitId: number;
    reservationId?: number | null;
    serviceType: string;
    discountApplied: number;
    notes?: string;
  }
): Promise<void> {
  await client.query(
    `INSERT INTO membership_usage (membership_id, benefit_id, reservation_id, service_type, discount_applied, notes)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      params.membershipId,
      params.benefitId,
      params.reservationId ?? null,
      params.serviceType,
      params.discountApplied,
      params.notes ?? null,
    ]
  );
}
