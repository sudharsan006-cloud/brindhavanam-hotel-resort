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
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

test('health endpoint reports postgresql connected', async () => {
  const { status, body } = await api('/api/health');
  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
  assert.equal(body.database, 'postgresql_connected');
});

test('public overview returns all 6 pillars and distinguishes partner properties', async () => {
  const { status, body } = await api('/api/public/overview');
  assert.equal(status, 200);
  assert.ok(body.roomCategories.length >= 4);
  assert.ok(body.menus.length >= 4);
  assert.ok(body.venues.length >= 4);
  assert.ok(body.experiences.length >= 4);
  assert.ok(body.packages.length >= 4);
  assert.ok(body.ancillaryServices.length >= 4);
  const partnerProp = body.properties.find((p: any) => p.ownership_type === 'partner_aggregated');
  assert.ok(partnerProp, 'Expected published partner_aggregated property');
});

test('RBAC blocks unauthenticated and guest access to management financials', async () => {
  const unauth = await api('/api/management/financials');
  assert.equal(unauth.status, 401);

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'guest@brindhavanam.com', password: 'Brindhavanam@2026' }),
  });
  assert.equal(login.status, 200);
  const guestToken = login.body.token;

  const forbidden = await api('/api/management/financials', {
    headers: { Authorization: `Bearer ${guestToken}` },
  });
  assert.equal(forbidden.status, 403);
});

test('financial model calculates EBITDA and Net Profit accurately', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'finance@brindhavanam.com', password: 'Brindhavanam@2026' }),
  });
  assert.equal(login.status, 200);
  const token = login.body.token;

  const fin = await api('/api/management/financials', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(fin.status, 200);
  const s = fin.body.summary;
  assert.ok(s.grossRevenue > 0);
  assert.equal(Number((s.grossRevenue - s.operatingCosts).toFixed(2)), s.ebitda);
  assert.equal(
    Number((s.ebitda - s.depreciationCosts - s.financingCosts).toFixed(2)),
    s.netProfit
  );
  const expectedMargin = Number(((s.netProfit / s.grossRevenue) * 100).toFixed(2));
  assert.equal(s.netProfitMargin, expectedMargin);
});

test('out_of_service room cannot be booked and availability rejects overlap', async () => {
  const roomsRes = await api('/api/public/rooms');
  const oosRoom = roomsRes.body.find((r: any) => r.status === 'out_of_service');
  assert.ok(oosRoom, 'Seed should include out_of_service room 203');

  const oosAttempt = await api('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      roomId: oosRoom.id,
      checkInDate: '2027-02-10',
      checkOutDate: '2027-02-12',
      adults: 1,
      guestName: 'Test Evaluator',
      guestEmail: 'eval@example.com',
      channelCode: 'website',
    }),
  });
  assert.equal(oosAttempt.status, 409);

  const availRoom = roomsRes.body.find((r: any) => r.status === 'available' && r.is_bookable);
  assert.ok(availRoom);

  const uniqueYear = 2030 + Math.floor(Math.random() * 50);
  const ci = `${uniqueYear}-03-10`;
  const co = `${uniqueYear}-03-12`;

  const firstBook = await api('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({
      roomId: availRoom.id,
      checkInDate: ci,
      checkOutDate: co,
      adults: 2,
      guestName: 'Booking Evaluator',
      guestEmail: 'bookeval@example.com',
      channelCode: 'direct',
    }),
  });
  assert.equal(firstBook.status, 201);

  try {
    const overlapBook = await api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        roomId: availRoom.id,
        checkInDate: `${uniqueYear}-03-11`,
        checkOutDate: `${uniqueYear}-03-13`,
        adults: 2,
        guestName: 'Overlap Evaluator',
        guestEmail: 'overlap@example.com',
        channelCode: 'ota',
      }),
    });
    assert.equal(overlapBook.status, 409);
  } finally {
    const resId = firstBook.body.reservation?.id;
    if (resId) {
      await pool.query(`DELETE FROM revenue_records WHERE reference_type = 'reservation' AND reference_id = $1`, [resId]);
      await pool.query(`DELETE FROM reservations WHERE id = $1`, [resId]);
    }
  }
});

test('KPI analytics compute Occupancy, ADR, RevPAR, Repeat Rate and Reviews from DB', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@brindhavanam.com', password: 'Brindhavanam@2026' }),
  });
  const token = login.body.token;
  const kpiRes = await api('/api/management/analytics', {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(kpiRes.status, 200);
  const k = kpiRes.body.kpis;
  assert.ok(k.availableRoomNights > 0);
  assert.ok(k.occupiedRoomNights > 0);
  assert.ok(k.occupancyRate > 0 && k.occupancyRate <= 100);
  assert.ok(k.adr > 0);
  assert.ok(k.revPar > 0);
  assert.ok(k.repeatGuestRate > 0);
  assert.ok(k.onlineReviewRating >= 4);
});
