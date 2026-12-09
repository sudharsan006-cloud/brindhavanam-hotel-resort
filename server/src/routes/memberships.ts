import crypto from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { recordAudit } from '../services/auditService.js';
import { buildAuthPayloadByUserId } from '../services/authSessionService.js';
import {
  evaluateMembershipBenefitsForUser,
  getConfiguredGracePeriodDays,
} from '../services/membershipBenefitsService.js';

const router = Router();

function genCode(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function tierRoleCode(tier: string): string {
  const t = tier.toLowerCase();
  if (t.includes('premium')) return 'member_premium';
  if (t.includes('gold')) return 'member_gold';
  return 'member_standard';
}

// ---------------------------------------------------------------------------
// PUBLIC: Plans (DB-driven pricing/benefits), Ecosystem Overview & QR Verify
// ---------------------------------------------------------------------------
router.get('/plans', async (_req, res) => {
  try {
    const [plansRes, benefitsRes] = await Promise.all([
      pool.query(
        `SELECT * FROM membership_plans
         WHERE status = 'active'
         ORDER BY sort_order ASC, id ASC`
      ),
      pool.query(
        `SELECT mb.*, mp.plan_code, mp.tier
         FROM membership_benefits mb
         JOIN membership_plans mp ON mp.id = mb.plan_id
         WHERE mb.status = 'active'
         ORDER BY mb.plan_id ASC, mb.discount_percent DESC, mb.id ASC`
      ),
    ]);

    const benefitsByPlan = new Map<number, any[]>();
    for (const b of benefitsRes.rows) {
      const list = benefitsByPlan.get(b.plan_id) || [];
      list.push(b);
      benefitsByPlan.set(b.plan_id, list);
    }

    const plans = plansRes.rows.map((p) => ({
      ...p,
      price: Number(p.price),
      configuredBenefits: benefitsByPlan.get(p.id) ?? [],
    }));

    res.json(plans);
  } catch (err) {
    console.error('Membership plans fetch error:', err);
    res.status(500).json({ error: 'Unable to load membership plans.' });
  }
});

router.get('/ecosystem-overview', async (_req, res) => {
  try {
    const [plansRes, benefitsRes, settingsRes, categoriesRes] = await Promise.all([
      pool.query(`SELECT * FROM membership_plans WHERE status = 'active' ORDER BY sort_order ASC, id ASC`),
      pool.query(
        `SELECT * FROM membership_benefits WHERE status = 'active' ORDER BY plan_id ASC, reservation_priority DESC, id ASC`
      ),
      pool.query(
        `SELECT key, value FROM business_settings
         WHERE key IN (
           'membership_grace_period_days',
           'property_owner_configurable_benefits',
           'investor_program_disclosures',
           'membership_comparison_matrix'
         )`
      ),
      pool.query(`SELECT id, slug, name, tier_group, base_rate FROM room_categories ORDER BY base_rate ASC`),
    ]);

    const settingsMap: Record<string, any> = {};
    for (const row of settingsRes.rows) {
      settingsMap[row.key] = row.value;
    }

    const benefitsByPlan = new Map<number, any[]>();
    for (const b of benefitsRes.rows) {
      const arr = benefitsByPlan.get(b.plan_id) || [];
      arr.push(b);
      benefitsByPlan.set(b.plan_id, arr);
    }

    res.json({
      plans: plansRes.rows.map((p) => ({
        ...p,
        price: Number(p.price),
        configuredBenefits: benefitsByPlan.get(p.id) ?? [],
      })),
      gracePeriodDays: Number(settingsMap.membership_grace_period_days?.days ?? 0),
      ownerBenefits: settingsMap.property_owner_configurable_benefits ?? { items: [], disclaimer: '' },
      investorDisclosures: settingsMap.investor_program_disclosures ?? { legalStructures: [], disclosureNote: '' },
      comparisonMatrix: settingsMap.membership_comparison_matrix?.rows ?? [],
      roomCategories: categoriesRes.rows,
    });
  } catch (err) {
    console.error('Membership ecosystem overview error:', err);
    res.status(500).json({ error: 'Unable to load membership ecosystem overview.' });
  }
});

// Digital Verification Endpoint: QR code stores ONLY opaque qr_verification_token (never PII)
router.get('/verify/:codeOrToken', async (req, res) => {
  try {
    const raw = String(req.params.codeOrToken || '').trim();
    if (!raw) {
      res.status(400).json({ valid: false, error: 'Verification code is required.' });
      return;
    }
    const globalGrace = await getConfiguredGracePeriodDays();
    const resRow = await pool.query(
      `SELECT m.membership_code, m.membership_type, m.tier, m.status,
              to_char(m.start_date, 'YYYY-MM-DD') AS start_date,
              to_char(m.expiry_date, 'YYYY-MM-DD') AS expiry_date,
              m.grace_period_days, mp.plan_name, u.full_name
       FROM memberships m
       JOIN membership_plans mp ON mp.id = m.plan_id
       JOIN users u ON u.id = m.user_id
       WHERE m.qr_verification_token = $1 OR UPPER(m.membership_code) = UPPER($1)
       LIMIT 1`,
      [raw]
    );

    if (resRow.rowCount === 0) {
      res.status(404).json({ valid: false, error: 'Membership verification record not found.' });
      return;
    }

    const m = resRow.rows[0];
    const now = new Date();
    const exp = m.expiry_date ? new Date(m.expiry_date) : null;
    if (exp) {
      const graceDays = Math.max(Number(m.grace_period_days || 0), globalGrace);
      exp.setDate(exp.getDate() + graceDays);
    }
    const isCurrentlyValid = m.status === 'active' && (!exp || exp >= now);
    // Display first name + initial only for external verification privacy (never email/phone/DOB)
    const parts = String(m.full_name || 'Member').trim().split(/\s+/);
    const maskedHolder = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];

    res.json({
      valid: isCurrentlyValid,
      membershipCode: m.membership_code,
      membershipType: m.membership_type,
      tier: m.tier,
      planName: m.plan_name,
      status: m.status,
      startDate: m.start_date,
      expiryDate: m.expiry_date,
      holderLabel: maskedHolder,
      verifiedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Membership verify error:', err);
    res.status(500).json({ valid: false, error: 'Verification service error.' });
  }
});

// ---------------------------------------------------------------------------
// PAID GUEST MEMBERSHIP REGISTRATION & CHECKOUT
// ---------------------------------------------------------------------------
const guestJoinSchema = z.object({
  fullName: z.string().min(2).max(150).optional(),
  email: z.string().email().optional(),
  mobile: z.string().min(6).max(40).optional(),
  password: z.string().min(6).max(120).optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().max(400).optional(),
  planId: z.coerce.number().int().positive(),
  paymentMethod: z.string().min(2).max(50).default('online_card'),
  transactionReference: z.string().max(120).optional(),
  simulateOutcome: z.enum(['success', 'failed']).default('success'),
});

router.post('/guest-join', optionalAuth, validateBody(guestJoinSchema), async (req, res) => {
  try {
    const d = req.body;
    const planQ = await pool.query(
      `SELECT * FROM membership_plans WHERE id = $1 AND membership_type = 'guest' AND status = 'active'`,
      [d.planId]
    );
    if (planQ.rowCount === 0) {
      res.status(404).json({ error: 'Selected Guest Membership plan is unavailable.' });
      return;
    }
    const plan = planQ.rows[0];
    const graceDays = await getConfiguredGracePeriodDays();

    if (!req.user && (!d.email || !d.fullName || !d.password)) {
      res.status(400).json({
        error: 'Full Name, Email, and Password are required for new guest membership registration.',
      });
      return;
    }

    const txResult = await withTransaction(async (client) => {
      let userId: number;
      if (req.user) {
        userId = req.user.id;
        // Support multi-role: existing Property Owner/Guest keeps existing user account without duplicating!
      } else {
        const normalizedEmail = String(d.email).toLowerCase().trim();
        const existingUser = await client.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
        if ((existingUser.rowCount ?? 0) > 0) {
          throw Object.assign(
            new Error('An account with this email already exists. Please sign in first to add a membership without duplicating your account.'),
            { statusCode: 409 }
          );
        }
        const roleRes = await client.query(`SELECT id FROM roles WHERE code = 'guest'`);
        const guestRoleId = roleRes.rows[0].id;
        const hash = await bcrypt.hash(String(d.password), 10);
        const uRes = await client.query(
          `INSERT INTO users (email, password_hash, full_name, phone, role_id)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [normalizedEmail, hash, d.fullName, d.mobile ?? null, guestRoleId]
        );
        userId = uRes.rows[0].id;
        await client.query(
          `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [userId, guestRoleId]
        );

        // Link/create guest profile safely
        const refCode = `BRIND-${String(d.fullName).replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 5) || 'MEM'}${Math.floor(100 + Math.random() * 900)}`;
        await client.query(
          `INSERT INTO guests (user_id, full_name, email, phone, preferences, referral_code)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6)
           ON CONFLICT (email) DO UPDATE SET user_id = EXCLUDED.user_id, phone = COALESCE(EXCLUDED.phone, guests.phone)`,
          [
            userId,
            d.fullName,
            normalizedEmail,
            d.mobile ?? null,
            JSON.stringify({
              ...(d.dateOfBirth ? { dateOfBirth: d.dateOfBirth } : {}),
              ...(d.address ? { address: d.address } : {}),
            }),
            refCode,
          ]
        );
      }

      // Prevent creating duplicate active guest memberships for the same user
      const existingActiveGuest = await client.query(
        `SELECT membership_code, tier FROM memberships
         WHERE user_id = $1 AND membership_type = 'guest' AND status = 'active' LIMIT 1`,
        [userId]
      );
      if ((existingActiveGuest.rowCount ?? 0) > 0) {
        const cur = existingActiveGuest.rows[0];
        throw Object.assign(
          new Error(
            `You already hold an active ${cur.tier} Guest Membership (${cur.membership_code}). Visit Guest Club → My Membership to upgrade or renew.`
          ),
          { statusCode: 409 }
        );
      }

      const paymentSucceeded = d.simulateOutcome === 'success';
      const membershipStatus = paymentSucceeded ? 'active' : 'pending_payment';
      const paymentStatus = paymentSucceeded ? 'successful' : 'failed';
      const membershipCode = `BRV-MEM-${Math.floor(10000 + Math.random() * 90000)}`;
      const qrToken = genCode('VRF');
      const paymentRef = genCode('PAY-MEM');
      const txnRef = d.transactionReference || genCode('TXN');

      const startDateIso = paymentSucceeded ? new Date().toISOString().slice(0, 10) : null;
      const expiryDateIso = paymentSucceeded
        ? new Date(Date.now() + Number(plan.duration_days) * 86400000).toISOString().slice(0, 10)
        : null;

      const mRes = await client.query(
        `INSERT INTO memberships (
           membership_code, user_id, plan_id, membership_type, tier, status,
           start_date, expiry_date, grace_period_days, renewal_date,
           payment_reference, qr_verification_token, notes
         ) VALUES (
           $1, $2, $3, 'guest', $4, $5,
           $6::date, $7::date, $8, $7::date,
           $9, $10, $11
         ) RETURNING *, to_char(start_date, 'YYYY-MM-DD') AS start_date,
                     to_char(expiry_date, 'YYYY-MM-DD') AS expiry_date,
                     to_char(renewal_date, 'YYYY-MM-DD') AS renewal_date`,
        [
          membershipCode,
          userId,
          plan.id,
          plan.tier,
          membershipStatus,
          startDateIso,
          expiryDateIso,
          graceDays,
          paymentRef,
          qrToken,
          paymentSucceeded
            ? `Activated ${plan.plan_name} via ${d.paymentMethod}`
            : `Membership inactive — payment failed (${txnRef})`,
        ]
      );
      const membership = mRes.rows[0];

      const payRes = await client.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference
         ) VALUES ($1, $2, $3, $4, 'guest_membership_payment', $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          paymentRef,
          userId,
          membership.id,
          plan.id,
          Number(plan.price),
          plan.currency || 'INR',
          d.paymentMethod,
          paymentStatus,
          txnRef,
        ]
      );

      if (paymentSucceeded) {
        const tierRole = tierRoleCode(plan.tier);
        const rRow = await client.query('SELECT id FROM roles WHERE code = $1', [tierRole]);
        if ((rRow.rowCount ?? 0) > 0) {
          await client.query(
            `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [userId, rRow.rows[0].id]
          );
        }

        await client.query(
          `INSERT INTO membership_renewal_history (
             membership_id, action_type, previous_plan_id, new_plan_id,
             previous_expiry_date, new_expiry_date, payment_reference, performed_by
           ) VALUES ($1, 'initial_activation', NULL, $2, NULL, $3, $4, $5)`,
          [membership.id, plan.id, membership.expiry_date, paymentRef, userId]
        );

        await client.query(
          `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
           VALUES ('membership', 1, 'membership', $1, $2, $3, CURRENT_DATE, $4)`,
          [membership.id, `${plan.plan_name} enrollment (${membershipCode})`, Number(plan.price), userId]
        );

        await client.query(
          `INSERT INTO notifications (user_id, title, message, category)
           VALUES ($1, $2, $3, 'membership')`,
          [
            userId,
            `${plan.tier} Membership Activated`,
            `Welcome to ${plan.plan_name} (${membershipCode}). Payment ${paymentRef} confirmed.`,
          ]
        );
      } else {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, category)
           VALUES ($1, 'Membership Payment Unsuccessful', $2, 'membership')`,
          [
            userId,
            `Payment ${paymentRef} for ${plan.plan_name} did not succeed. Your membership remains inactive until verified payment completes.`,
          ]
        );
      }

      return { userId, membership, payment: payRes.rows[0], paymentSucceeded };
    });

    await recordAudit({
      userId: txResult.userId,
      action: txResult.paymentSucceeded ? 'guest_membership_activated' : 'guest_membership_payment_failed',
      entityType: 'memberships',
      entityId: txResult.membership.id,
      details: {
        membershipCode: txResult.membership.membership_code,
        planCode: plan.plan_code,
        paymentStatus: txResult.payment.payment_status,
      },
    });

    const authSession = await buildAuthPayloadByUserId(txResult.userId);
    res.status(txResult.paymentSucceeded ? 201 : 402).json({
      activated: txResult.paymentSucceeded,
      message: txResult.paymentSucceeded
        ? `${plan.plan_name} activated cleanly.`
        : 'Payment failed — membership remains inactive.',
      membership: txResult.membership,
      payment: txResult.payment,
      token: authSession.token,
      user: authSession.user,
    });
  } catch (err: any) {
    console.error('Guest membership join error:', err);
    res.status(err.statusCode || 500).json({ error: err.message || 'Unable to process membership registration.' });
  }
});

// ---------------------------------------------------------------------------
// AUTHENTICATED MEMBER DASHBOARD, RENEWAL, UPGRADE & BENEFIT EVALUATION
// ---------------------------------------------------------------------------
router.get('/my', requireAuth, async (req, res) => {
  try {
    const userId = req.user!.id;
    const [
      membershipsRes,
      plansRes,
      paymentsRes,
      historyRes,
      notificationsRes,
      ticketsRes,
      graceDays,
    ] = await Promise.all([
      pool.query(
        `SELECT m.*,
                to_char(m.start_date, 'YYYY-MM-DD') AS start_date,
                to_char(m.expiry_date, 'YYYY-MM-DD') AS expiry_date,
                to_char(m.renewal_date, 'YYYY-MM-DD') AS renewal_date,
                mp.plan_name, mp.plan_code, mp.price AS plan_price, mp.duration_days, mp.duration_label,
                mp.tagline, mp.benefits AS plan_highlights
         FROM memberships m
         JOIN membership_plans mp ON mp.id = m.plan_id
         WHERE m.user_id = $1
         ORDER BY CASE m.membership_type WHEN 'guest' THEN 1 WHEN 'property_owner' THEN 2 ELSE 3 END, m.id DESC`,
        [userId]
      ),
      pool.query(`SELECT * FROM membership_plans WHERE status = 'active' ORDER BY sort_order ASC`),
      pool.query(
        `SELECT p.*, mp.plan_name
         FROM membership_payments p
         LEFT JOIN membership_plans mp ON mp.id = p.plan_id
         WHERE p.user_id = $1
         ORDER BY p.created_at DESC`,
        [userId]
      ),
      pool.query(
        `SELECT mrh.*, m.membership_code, p1.plan_name AS previous_plan_name, p2.plan_name AS new_plan_name,
                to_char(mrh.previous_expiry_date, 'YYYY-MM-DD') AS previous_expiry_date,
                to_char(mrh.new_expiry_date, 'YYYY-MM-DD') AS new_expiry_date
         FROM membership_renewal_history mrh
         JOIN memberships m ON m.id = mrh.membership_id
         LEFT JOIN membership_plans p1 ON p1.id = mrh.previous_plan_id
         LEFT JOIN membership_plans p2 ON p2.id = mrh.new_plan_id
         WHERE m.user_id = $1
         ORDER BY mrh.created_at DESC`,
        [userId]
      ),
      pool.query(
        `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20`,
        [userId]
      ),
      pool.query(
        `SELECT * FROM member_support_tickets WHERE user_id = $1 ORDER BY created_at DESC`,
        [userId]
      ),
      getConfiguredGracePeriodDays(),
    ]);

    const guestMembership =
      membershipsRes.rows.find((m) => m.membership_type === 'guest' && m.status === 'active') ||
      membershipsRes.rows.find((m) => m.membership_type === 'guest') ||
      null;

    let benefits: any[] = [];
    let usage: any[] = [];
    if (guestMembership) {
      const [bRes, uRes] = await Promise.all([
        pool.query(
          `SELECT mb.*,
                  (SELECT COUNT(*)::int FROM membership_usage mu
                   WHERE mu.membership_id = $1 AND mu.benefit_id = mb.id
                     AND ($2::date IS NULL OR mu.usage_date >= $2::date)) AS used_count
           FROM membership_benefits mb
           WHERE mb.plan_id = $3 AND mb.status = 'active'
           ORDER BY mb.discount_percent DESC, mb.id ASC`,
          [guestMembership.id, guestMembership.start_date, guestMembership.plan_id]
        ),
        pool.query(
          `SELECT mu.*, mb.benefit_name, mb.benefit_code, r.booking_ref
           FROM membership_usage mu
           JOIN membership_benefits mb ON mb.id = mu.benefit_id
           LEFT JOIN reservations r ON r.id = mu.reservation_id
           WHERE mu.membership_id = $1
           ORDER BY mu.usage_date DESC`,
          [guestMembership.id]
        ),
      ]);
      benefits = bRes.rows;
      usage = uRes.rows;
    }

    const campaignsRes = await pool.query(
      `SELECT id, name, banner_title, banner_subtitle, promo_code, start_date, end_date
       FROM marketing_campaigns WHERE status = 'active' ORDER BY id ASC`
    );

    res.json({
      allMemberships: membershipsRes.rows,
      guestMembership,
      gracePeriodDays: graceDays,
      benefits,
      usage,
      payments: paymentsRes.rows,
      renewalHistory: historyRes.rows,
      availableOffers: campaignsRes.rows,
      availableGuestPlans: plansRes.rows.filter((p) => p.membership_type === 'guest'),
      notifications: notificationsRes.rows,
      supportTickets: ticketsRes.rows,
    });
  } catch (err) {
    console.error('My membership fetch error:', err);
    res.status(500).json({ error: 'Unable to load membership dashboard.' });
  }
});

router.post('/my/evaluate-benefits', requireAuth, async (req, res) => {
  try {
    const serviceType = req.body?.serviceType || 'room_accommodation';
    const baseAmount = Number(req.body?.baseAmount ?? 10000);
    const categoryId = req.body?.categoryId ? Number(req.body.categoryId) : undefined;
    const promoCode = req.body?.promoCode ?? null;
    const result = await evaluateMembershipBenefitsForUser({
      userId: req.user!.id,
      serviceType,
      baseAmount,
      categoryId,
      promoCode,
    });
    res.json(result);
  } catch (err) {
    console.error('Benefit eval error:', err);
    res.status(500).json({ error: 'Unable to evaluate membership benefits.' });
  }
});

const renewUpgradeSchema = z.object({
  membershipId: z.coerce.number().int().positive(),
  targetPlanId: z.coerce.number().int().positive().optional(),
  paymentMethod: z.string().min(2).max(50).default('online_card'),
  simulateOutcome: z.enum(['success', 'failed']).default('success'),
});

router.post('/my/renew', requireAuth, validateBody(renewUpgradeSchema), async (req, res) => {
  try {
    const { membershipId, paymentMethod, simulateOutcome } = req.body;
    const mRes = await pool.query(
      `SELECT m.*, to_char(m.expiry_date, 'YYYY-MM-DD') AS expiry_str, mp.price, mp.duration_days, mp.plan_name
       FROM memberships m
       JOIN membership_plans mp ON mp.id = m.plan_id
       WHERE m.id = $1 AND m.user_id = $2`,
      [membershipId, req.user!.id]
    );
    if (mRes.rowCount === 0) {
      res.status(404).json({ error: 'Membership record not found.' });
      return;
    }
    const m = mRes.rows[0];
    const paymentRef = genCode('PAY-REN');
    const txnRef = genCode('TXN-REN');

    if (simulateOutcome === 'failed') {
      const failPay = await pool.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference
         ) VALUES ($1, $2, $3, $4, 'membership_renewal', $5, 'INR', $6, 'failed', $7)
         RETURNING *`,
        [paymentRef, req.user!.id, m.id, m.plan_id, Number(m.price), paymentMethod, txnRef]
      );
      res.status(402).json({
        renewed: false,
        error: 'Renewal payment failed — existing expiration date and status unchanged.',
        payment: failPay.rows[0],
      });
      return;
    }

    const renewed = await withTransaction(async (client) => {
      const prevExpiry = m.expiry_str || null;
      const todayIso = new Date().toISOString().slice(0, 10);
      const baseIso = prevExpiry && prevExpiry > todayIso ? prevExpiry : todayIso;
      const [y, mo, da] = baseIso.split('-').map(Number);
      const nextUtc = new Date(Date.UTC(y, mo - 1, da + Number(m.duration_days)));
      const newExpiryDate = nextUtc.toISOString().slice(0, 10);

      const updRes = await client.query(
        `UPDATE memberships
         SET status = 'active',
             start_date = COALESCE(start_date, CURRENT_DATE),
             expiry_date = $1::date,
             renewal_date = $1::date,
             payment_reference = $2,
             updated_at = NOW()
         WHERE id = $3
         RETURNING *, to_char(start_date, 'YYYY-MM-DD') AS start_date,
                   to_char(expiry_date, 'YYYY-MM-DD') AS expiry_date,
                   to_char(renewal_date, 'YYYY-MM-DD') AS renewal_date`,
        [newExpiryDate, paymentRef, m.id]
      );

      const payRes = await client.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference
         ) VALUES ($1, $2, $3, $4, 'membership_renewal', $5, 'INR', $6, 'successful', $7)
         RETURNING *`,
        [paymentRef, req.user!.id, m.id, m.plan_id, Number(m.price), paymentMethod, txnRef]
      );

      await client.query(
        `INSERT INTO membership_renewal_history (
           membership_id, action_type, previous_plan_id, new_plan_id,
           previous_expiry_date, new_expiry_date, payment_reference, performed_by
         ) VALUES ($1, 'renewal', $2, $2, $3, $4, $5, $6)`,
        [m.id, m.plan_id, prevExpiry, newExpiryDate, paymentRef, req.user!.id]
      );

      if (m.membership_type === 'guest' && Number(m.price) > 0) {
        await client.query(
          `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
           VALUES ('membership', 1, 'membership_renewal', $1, $2, $3, CURRENT_DATE, $4)`,
          [m.id, `Membership renewal (${m.membership_code})`, Number(m.price), req.user!.id]
        );
      }

      await client.query(
        `INSERT INTO notifications (user_id, title, message, category)
         VALUES ($1, 'Membership Renewed', $2, 'membership')`,
        [req.user!.id, `${m.plan_name} (${m.membership_code}) renewed cleanly until ${newExpiryDate}.`]
      );

      return { membership: updRes.rows[0], payment: payRes.rows[0] };
    });

    await recordAudit({
      userId: req.user!.id,
      action: 'membership_renewed',
      entityType: 'memberships',
      entityId: m.id,
      details: { paymentRef, newExpiryDate: renewed.membership.expiry_date },
    });

    res.json({ renewed: true, ...renewed });
  } catch (err) {
    console.error('Renewal error:', err);
    res.status(500).json({ error: 'Unable to process membership renewal.' });
  }
});

router.post('/my/upgrade', requireAuth, validateBody(renewUpgradeSchema), async (req, res) => {
  try {
    const { membershipId, targetPlanId, paymentMethod, simulateOutcome } = req.body;
    if (!targetPlanId) {
      res.status(400).json({ error: 'targetPlanId is required to upgrade.' });
      return;
    }

    const [mRes, targetRes] = await Promise.all([
      pool.query(
        `SELECT m.*, mp.price AS current_price, mp.plan_name AS current_plan_name, mp.sort_order AS current_order
         FROM memberships m JOIN membership_plans mp ON mp.id = m.plan_id
         WHERE m.id = $1 AND m.user_id = $2`,
        [membershipId, req.user!.id]
      ),
      pool.query(
        `SELECT * FROM membership_plans WHERE id = $1 AND membership_type = 'guest' AND status = 'active'`,
        [targetPlanId]
      ),
    ]);

    if (mRes.rowCount === 0 || targetRes.rowCount === 0) {
      res.status(404).json({ error: 'Membership or target plan not found.' });
      return;
    }
    const current = mRes.rows[0];
    const targetPlan = targetRes.rows[0];
    if (Number(targetPlan.sort_order) <= Number(current.current_order) && current.status === 'active') {
      res.status(400).json({ error: 'Select a higher tier plan to upgrade.' });
      return;
    }

    const priceDelta = Math.max(0, Number(targetPlan.price) - (current.status === 'active' ? Number(current.current_price) : 0));
    const chargeAmount = priceDelta > 0 ? priceDelta : Number(targetPlan.price);
    const paymentRef = genCode('PAY-UPG');
    const txnRef = genCode('TXN-UPG');

    if (simulateOutcome === 'failed') {
      const failPay = await pool.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference
         ) VALUES ($1, $2, $3, $4, 'membership_upgrade', $5, 'INR', $6, 'failed', $7)
         RETURNING *`,
        [paymentRef, req.user!.id, current.id, targetPlan.id, chargeAmount, paymentMethod, txnRef]
      );
      res.status(402).json({
        upgraded: false,
        error: 'Upgrade payment failed — current tier remains unchanged.',
        payment: failPay.rows[0],
      });
      return;
    }

    const upgraded = await withTransaction(async (client) => {
      const newExpiry = new Date(Date.now() + Number(targetPlan.duration_days) * 86400000)
        .toISOString()
        .slice(0, 10);

      const updRes = await client.query(
        `UPDATE memberships
         SET plan_id = $1,
             tier = $2,
             status = 'active',
             start_date = CURRENT_DATE,
             expiry_date = $3::date,
             renewal_date = $3::date,
             payment_reference = $4,
             updated_at = NOW()
         WHERE id = $5
         RETURNING *, to_char(start_date, 'YYYY-MM-DD') AS start_date,
                   to_char(expiry_date, 'YYYY-MM-DD') AS expiry_date,
                   to_char(renewal_date, 'YYYY-MM-DD') AS renewal_date`,
        [targetPlan.id, targetPlan.tier, newExpiry, paymentRef, current.id]
      );

      const roleCode = tierRoleCode(targetPlan.tier);
      const roleQ = await client.query('SELECT id FROM roles WHERE code = $1', [roleCode]);
      if ((roleQ.rowCount ?? 0) > 0) {
        await client.query(
          `INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [req.user!.id, roleQ.rows[0].id]
        );
      }

      const payRes = await client.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference
         ) VALUES ($1, $2, $3, $4, 'membership_upgrade', $5, 'INR', $6, 'successful', $7)
         RETURNING *`,
        [paymentRef, req.user!.id, current.id, targetPlan.id, chargeAmount, paymentMethod, txnRef]
      );

      await client.query(
        `INSERT INTO membership_renewal_history (
           membership_id, action_type, previous_plan_id, new_plan_id,
           previous_expiry_date, new_expiry_date, payment_reference, performed_by
         ) VALUES ($1, 'upgrade', $2, $3, $4, $5, $6, $7)`,
        [current.id, current.plan_id, targetPlan.id, current.expiry_date, newExpiry, paymentRef, req.user!.id]
      );

      await client.query(
        `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
         VALUES ('membership', 1, 'membership_upgrade', $1, $2, $3, CURRENT_DATE, $4)`,
        [current.id, `Membership upgrade to ${targetPlan.tier} (${current.membership_code})`, chargeAmount, req.user!.id]
      );

      await client.query(
        `INSERT INTO notifications (user_id, title, message, category)
         VALUES ($1, $2, $3, 'membership')`,
        [
          req.user!.id,
          `Upgraded to ${targetPlan.tier} Membership`,
          `Your membership ${current.membership_code} is now upgraded to ${targetPlan.plan_name}.`,
        ]
      );

      return { membership: updRes.rows[0], payment: payRes.rows[0] };
    });

    await recordAudit({
      userId: req.user!.id,
      action: 'membership_upgraded',
      entityType: 'memberships',
      entityId: current.id,
      details: { fromPlanId: current.plan_id, toPlanId: targetPlan.id, chargeAmount },
    });

    const authSession = await buildAuthPayloadByUserId(req.user!.id);
    res.json({ upgraded: true, ...upgraded, token: authSession.token, user: authSession.user });
  } catch (err) {
    console.error('Upgrade error:', err);
    res.status(500).json({ error: 'Unable to upgrade membership.' });
  }
});

// ---------------------------------------------------------------------------
// MEMBER SUPPORT & NOTIFICATIONS
// ---------------------------------------------------------------------------
const supportSchema = z.object({
  membershipId: z.coerce.number().int().optional(),
  pathway: z.enum(['guest', 'property_owner', 'investor']).default('guest'),
  subject: z.string().min(3).max(180),
  message: z.string().min(5).max(2000),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
});

router.post('/support', requireAuth, validateBody(supportSchema), async (req, res) => {
  try {
    const d = req.body;
    const ticketRef = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
    const inserted = await pool.query(
      `INSERT INTO member_support_tickets (ticket_ref, user_id, membership_id, pathway, subject, message, priority)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [ticketRef, req.user!.id, d.membershipId ?? null, d.pathway, d.subject, d.message, d.priority]
    );
    res.status(201).json(inserted.rows[0]);
  } catch (err) {
    console.error('Support ticket error:', err);
    res.status(500).json({ error: 'Unable to create member support ticket.' });
  }
});

router.patch('/notifications/:id/read', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const result = await pool.query(
    `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2 RETURNING *`,
    [id, req.user!.id]
  );
  res.json(result.rows[0] ?? { updated: false });
});

export default router;
