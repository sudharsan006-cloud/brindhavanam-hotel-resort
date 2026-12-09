import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/db/seed.js';
import { pool } from '../src/db/pool.js';

let baseUrl = '';
let server: ReturnType<ReturnType<typeof createApp>['listen']>;

test.before(async () => {
  await seedDatabase();
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  await pool.end();
});

async function api(path: string, init?: RequestInit) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function loginAs(email: string) {
  const res = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password: 'Brindhavanam@2026' }),
  });
  assert.equal(res.status, 200);
  return res.body.token as string;
}

test('ecosystem overview returns DB-driven plans, comparison matrix, and investor disclosures', async () => {
  const { status, body } = await api('/api/memberships/ecosystem-overview');
  assert.equal(status, 200);
  const tiers = body.plans.map((p: any) => p.tier);
  assert.ok(tiers.includes('Standard'));
  assert.ok(tiers.includes('Gold'));
  assert.ok(tiers.includes('Premium'));
  assert.ok(tiers.includes('Property Owner'));
  assert.ok(tiers.includes('Investor'));
  assert.ok(Array.isArray(body.comparisonMatrix) && body.comparisonMatrix.length >= 4);
  assert.ok(body.ownerBenefits?.items?.length >= 4);
});

test('QR digital verification returns credential status without exposing sensitive PII', async () => {
  const { status, body } = await api('/api/memberships/verify/BRV-MEM-GLD-1001');
  assert.equal(status, 200);
  assert.equal(body.valid, true);
  assert.equal(body.membershipCode, 'BRV-MEM-GLD-1001');
  assert.equal(body.tier, 'Gold');
  assert.equal(body.email, undefined);
  assert.equal(body.phone, undefined);
});

test('failed payment keeps guest membership inactive while expired memberships receive no benefits', async () => {
  const plansRes = await api('/api/memberships/plans');
  const stdPlan = plansRes.body.find((p: any) => p.plan_code === 'PLN-GUEST-STD');
  assert.ok(stdPlan);

  const uniqueEmail = `failtest-${Date.now()}@example.com`;
  let createdUserId: number | null = null;
  try {
    const failJoin = await api('/api/memberships/guest-join', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Payment Fail Guest',
        email: uniqueEmail,
        mobile: '+91 98400 99001',
        password: 'TestUser@2026',
        planId: stdPlan.id,
        simulateOutcome: 'failed',
      }),
    });
    assert.equal(failJoin.status, 402);
    assert.equal(failJoin.body.activated, false);
    assert.equal(failJoin.body.membership.status, 'pending_payment');
    createdUserId = failJoin.body.user?.id;

    // Expired member (rohan.mehta@example.com) must NOT receive benefits
    const rohanToken = await loginAs('rohan.mehta@example.com');
    const expEval = await api('/api/memberships/my/evaluate-benefits', {
      method: 'POST',
      headers: { Authorization: `Bearer ${rohanToken}` },
      body: JSON.stringify({ serviceType: 'room_accommodation', baseAmount: 10000 }),
    });
    assert.equal(expEval.status, 200);
    assert.equal(expEval.body.eligible, false);
    assert.equal(expEval.body.discountPercent, 0);
  } finally {
    if (createdUserId) {
      await pool.query('DELETE FROM users WHERE id = $1', [createdUserId]);
    }
  }
});

test('Benefits Engine applies Gold discount cleanly and prevents promo double-stacking', async () => {
  const karthikToken = await loginAs('guest@brindhavanam.com');

  const noPromo = await api('/api/memberships/my/evaluate-benefits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${karthikToken}` },
    body: JSON.stringify({ serviceType: 'room_accommodation', baseAmount: 10000 }),
  });
  assert.equal(noPromo.status, 200);
  assert.equal(noPromo.body.eligible, true);
  assert.equal(noPromo.body.discountPercent, 12);
  assert.equal(noPromo.body.discountAmount, 1200);

  const withPromo = await api('/api/memberships/my/evaluate-benefits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${karthikToken}` },
    body: JSON.stringify({ serviceType: 'room_accommodation', baseAmount: 10000, promoCode: 'SANCTUARY3' }),
  });
  assert.equal(withPromo.status, 200);
  assert.equal(withPromo.body.discountAmount, 0);
});

test('multi-role user keeps existing account without duplication when adding Gold membership', async () => {
  const ownerToken = await loginAs('owner@brindhavanam-network.com');
  const plansRes = await api('/api/memberships/plans');
  const goldPlan = plansRes.body.find((p: any) => p.plan_code === 'PLN-GUEST-GLD');
  assert.ok(goldPlan);

  const countBefore = await pool.query(`SELECT COUNT(*)::int AS cnt FROM users WHERE email = 'owner@brindhavanam-network.com'`);
  assert.equal(countBefore.rows[0].cnt, 1);

  let createdMemId: number | null = null;
  let createdPayId: number | null = null;
  try {
    const joinRes = await api('/api/memberships/guest-join', {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ planId: goldPlan.id, simulateOutcome: 'success' }),
    });
    assert.equal(joinRes.status, 201);
    assert.equal(joinRes.body.activated, true);
    assert.ok(joinRes.body.user.roles.includes('partner_owner'));
    assert.ok(joinRes.body.user.roles.includes('member_gold'));
    createdMemId = joinRes.body.membership.id;
    createdPayId = joinRes.body.payment.id;

    const countAfter = await pool.query(`SELECT COUNT(*)::int AS cnt FROM users WHERE email = 'owner@brindhavanam-network.com'`);
    assert.equal(countAfter.rows[0].cnt, 1);
  } finally {
    if (createdMemId) {
      await pool.query(`DELETE FROM revenue_records WHERE reference_type = 'membership' AND reference_id = $1`, [createdMemId]);
      await pool.query(`DELETE FROM membership_renewal_history WHERE membership_id = $1`, [createdMemId]);
      if (createdPayId) await pool.query(`DELETE FROM membership_payments WHERE id = $1`, [createdPayId]);
      await pool.query(`DELETE FROM memberships WHERE id = $1`, [createdMemId]);
      await pool.query(
        `DELETE FROM user_roles WHERE user_id = (SELECT id FROM users WHERE email = 'owner@brindhavanam-network.com') AND role_id = (SELECT id FROM roles WHERE code = 'member_gold')`
      );
    }
  }
});

test('property owner manages own property calendar only and blocks new dates safely', async () => {
  const ownerToken = await loginAs('owner@brindhavanam-network.com');
  const dash = await api('/api/owner/dashboard', {
    headers: { Authorization: `Bearer ${ownerToken}` },
  });
  assert.equal(dash.status, 200);
  assert.ok(dash.body.properties.length >= 1);

  // Flagship property id 1 is owned by Brindhavanam, NOT this partner owner
  const forbidden = await api('/api/owner/properties/1/availability', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${ownerToken}` },
    body: JSON.stringify({ status: 'not_available' }),
  });
  assert.equal(forbidden.status, 403);

  const ownProp = dash.body.properties[0];
  const blockDate = '2035-06-15';
  try {
    const calRes = await api(`/api/owner/properties/${ownProp.id}/calendar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ dates: [blockDate], status: 'blocked', reason: 'Owner test block' }),
    });
    assert.equal(calRes.status, 200);

    // Confirm check-availability rejects blocked date if rooms exist under ownProp
    const propRooms = await pool.query('SELECT id FROM rooms WHERE property_id = $1 LIMIT 1', [ownProp.id]);
    if ((propRooms.rowCount ?? 0) > 0) {
      const check = await api('/api/bookings/check-availability', {
        method: 'POST',
        body: JSON.stringify({
          roomId: propRooms.rows[0].id,
          checkIn: '2035-06-15',
          checkOut: '2035-06-16',
          guests: 1,
        }),
      });
      assert.equal(check.status, 200);
      assert.equal(check.body.available, false);
    }
  } finally {
    await pool.query(
      `DELETE FROM property_availability_calendar WHERE property_id = $1 AND calendar_date = $2::date`,
      [ownProp.id, blockDate]
    );
  }
});

test('investor registration never auto-activates and keeps single-investor isolation strict', async () => {
  const uniqueInvEmail = `pendinginv-${Date.now()}@example.com`;
  let invUserId: number | null = null;
  try {
    const reg = await api('/api/investor/register', {
      method: 'POST',
      body: JSON.stringify({
        fullOrOrgName: 'Horizon Test Capital',
        email: uniqueInvEmail,
        mobile: '+91 98400 88991',
        password: 'TestInvestor@2026',
        address: '100 Residency Road, Bengaluru',
        investorType: 'organization',
        preferredInvestmentCategory: 'Boutique Villa Wing',
        proposedContributionAmount: 3000000,
        investmentInterest: 'Seeking formal due diligence review for heritage suite co-development.',
      }),
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.application.application_status, 'submitted');
    assert.equal(reg.body.investor.relationship_status, 'pending_review');
    assert.equal(reg.body.membership.status, 'pending_verification');
    invUserId = reg.body.user?.id;

    // Seeded investor Lakshmi Capital Advisory must see ONLY own records, and cannot hit Admin Hub
    const invToken = await loginAs('investor@brindhavanam.com');
    const invDash = await api('/api/investor/dashboard', {
      headers: { Authorization: `Bearer ${invToken}` },
    });
    assert.equal(invDash.status, 200);
    assert.equal(invDash.body.investor.investor_code, 'BRV-INV-1001');
    assert.ok(invDash.body.applications.every((a: any) => a.email === 'investor@brindhavanam.com'));

    const adminForbidden = await api('/api/management/memberships/overview', {
      headers: { Authorization: `Bearer ${invToken}` },
    });
    assert.equal(adminForbidden.status, 403);

    // Admin sees metrics where Guest Membership Revenue excludes 5,000,000 investor contribution
    const adminToken = await loginAs('admin@brindhavanam.com');
    const adminOverview = await api('/api/management/memberships/overview', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminOverview.status, 200);
    assert.ok(adminOverview.body.metrics.totalMembers >= 4);
    assert.ok(adminOverview.body.metrics.membershipRevenue < 5000000);
  } finally {
    if (invUserId) {
      await pool.query('DELETE FROM users WHERE id = $1', [invUserId]);
    }
  }
});
