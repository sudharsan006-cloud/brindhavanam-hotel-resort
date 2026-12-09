import crypto from 'node:crypto';
import { pool, withTransaction } from './pool.js';

function randomToken(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

export async function seedMembershipEcosystem(): Promise<void> {
  // 1. Ensure new membership roles exist even on previously seeded databases
  const extraRoles = [
    [
      'member_standard',
      'Standard Member',
      'guests',
      ['guest_portal:rw', 'membership:standard'],
      'Paid entry-level guest membership with member-only offers and base booking privileges',
    ],
    [
      'member_gold',
      'Gold Member',
      'guests',
      ['guest_portal:rw', 'membership:gold'],
      'Paid mid-level guest membership with priority reservations, room and dining discounts',
    ],
    [
      'member_premium',
      'Premium Member',
      'guests',
      ['guest_portal:rw', 'membership:premium'],
      'Paid top-tier guest membership with enhanced room, dining, wellness, and concierge privileges',
    ],
    [
      'operator',
      'Hospitality Operator',
      'employees',
      ['reservations:rw', 'front_office:rw', 'partners:rw', 'memberships:rw'],
      'Ecosystem operator coordinating hotel operations, property partners, and memberships',
    ],
  ] as const;

  for (const [code, name, group, perms, desc] of extraRoles) {
    await pool.query(
      `INSERT INTO roles (code, name, stakeholder_group, permissions, description)
       VALUES ($1, $2, $3, $4::jsonb, $5)
       ON CONFLICT (code) DO NOTHING`,
      [code, name, group, JSON.stringify(perms), desc]
    );
  }

  // 2. Backfill user_roles from users.role_id for multi-role support
  await pool.query(
    `INSERT INTO user_roles (user_id, role_id)
     SELECT id, role_id FROM users
     ON CONFLICT DO NOTHING`
  );

  // 3. Seed configurable membership settings (only if absent so Admin edits persist)
  const settings = [
    [
      'membership_grace_period_days',
      { days: 7, description: 'Default renewal grace period after expiry before benefits suspend.' },
      'membership',
      'Configurable grace period (days) after membership expiry date',
      true,
    ],
    [
      'property_owner_configurable_benefits',
      {
        disclaimer: 'Ownership participation provides structured platform distribution without implying guaranteed occupancy or fixed financial income unless governed by a separate written contract.',
        items: [
          'Access to the Brindhavanam property network',
          'Property listing and digital presentation support',
          'Centralized reservation and inquiry coordination',
          'Digital property showcase on Brindhavanam destinations',
          'Dedicated Property Owner Dashboard & calendar locks',
          'Date-specific availability toggles with instant protection of confirmed stays',
          'Transparent property performance and stay history reports',
          'Owner concierge & partner onboarding support team',
        ],
      },
      'membership',
      'Configurable benefits and disclaimer shown on Property Owner Membership sections',
      true,
    ],
    [
      'investor_program_disclosures',
      {
        legalStructures: [
          { code: 'unassigned_pending_agreement', label: 'To Be Finalized During Due Diligence' },
          { code: 'equity', label: 'Equity Participation' },
          { code: 'debt', label: 'Structured Debt Facility' },
          { code: 'partnership_contribution', label: 'Hospitality Partnership Contribution' },
          { code: 'revenue_participation', label: 'Property Revenue Participation' },
          { code: 'custom_legal_arrangement', label: 'Custom Executed Agreement' },
        ],
        disclosureNote:
          'Participation is open exclusively to vetted applicants subject to management review, due diligence, and signed legal documentation. The platform does not publicly advertise guaranteed returns or automatic equity.',
      },
      'membership',
      'Approved investor relationship structures and compliance disclosures',
      true,
    ],
    [
      'membership_comparison_matrix',
      {
        rows: [
          {
            dimension: 'Who It Is For',
            owner: 'Independent estate, villa & resort owners',
            guest: 'Frequent travelers & sanctuary guests (Standard / Gold / Premium)',
            investor: 'Qualified individuals, institutions & capital partners',
          },
          {
            dimension: 'Primary Relationship',
            owner: 'Inventory contribution & availability control',
            guest: 'Paid annual hospitality benefits & privileges',
            investor: 'Structured capital participation via signed agreement',
          },
          {
            dimension: 'Fee / Contribution Structure',
            owner: 'Onboarding arrangement (configurable per network policy)',
            guest: 'Annual membership tier fee configured by management',
            investor: 'Proposed & verified contribution only post-approval',
          },
          {
            dimension: 'Activation Workflow',
            owner: 'Registration → Document Verification → Inspection → Admin Approval',
            guest: 'Select Tier → Complete Payment → Instant Digital Card Activation',
            investor: 'Application → Management Review → Due Diligence → Agreement → Contribution Verification',
          },
          {
            dimension: 'Dedicated Portal & Tools',
            owner: 'Owner Dashboard, Calendar Blocking, Reservation Tracking',
            guest: 'Guest Membership Portal, Digital QR Card, Automated Benefits',
            investor: 'Confidential Investor Dashboard, Agreement Vault, Periodic Reports',
          },
          {
            dimension: 'Privacy & Data Boundaries',
            owner: 'Manages own properties only; KYC docs restricted to management',
            guest: 'QR verification uses opaque non-PII token; no data exposure',
            investor: 'Strict single-investor isolation; zero visibility into other investors',
          },
        ],
      },
      'membership',
      'Configurable comparison matrix displayed on the Membership Comparison Page',
      true,
    ],
  ] as const;

  for (const [key, val, cat, desc, isAssump] of settings) {
    await pool.query(
      `INSERT INTO business_settings (key, value, category, description, is_configurable_assumption)
       VALUES ($1, $2::jsonb, $3, $4, $5)
       ON CONFLICT (key) DO NOTHING`,
      [key, JSON.stringify(val), cat, desc, isAssump]
    );
  }

  // 4. Seed configurable Membership Plans (idempotent by plan_code)
  const plans = [
    [
      'PLN-GUEST-STD',
      'Brindhavanam Standard',
      'guest',
      'Standard',
      'Your gateway to considered hospitality across Brindhavanam estates.',
      'Entry-level annual membership crafted to turn occasional escapes into lasting Brindhavanam stays with member-only seasonal offers and reservation privileges.',
      2999,
      'INR',
      365,
      '12 Months',
      [
        'Member-only seasonal & sanctuary offers',
        'Dedicated digital member profile & booking history',
        'Eligible accommodation tariff privilege',
        'Priority member support desk',
      ],
      'Open to all guests registering on the Brindhavanam platform.',
      1,
      'active',
    ],
    [
      'PLN-GUEST-GLD',
      'Brindhavanam Gold',
      'guest',
      'Gold',
      'Elevated privileges across stays, dining, and curated arrival rituals.',
      'Designed for returning patrons seeking priority reservation assistance, enhanced accommodation savings, culinary benefits, and complimentary welcome touches.',
      7999,
      'INR',
      365,
      '12 Months',
      [
        'All Standard membership benefits included',
        'Enhanced accommodation discount across Luxury & Suite categories',
        'Specialty multi-cuisine dining & café privileges',
        'Priority reservation confirmation & pre-arrival desk',
        'Selected complimentary welcome & ancillary services',
      ],
      'Open to guests and existing Brindhavanam property owners via multi-role access.',
      2,
      'active',
    ],
    [
      'PLN-GUEST-PRM',
      'Brindhavanam Premium',
      'guest',
      'Premium',
      'Bespoke sanctuary access, signature wellness rituals, and private concierge care.',
      'Our flagship patronage tier pairing our highest approved accommodation privileges with wellness rituals, culinary benefits, room upgrade priority, and dedicated concierge coordination.',
      14999,
      'INR',
      365,
      '12 Months',
      [
        'All Gold benefits with maximum configured tier privileges',
        'Top-tier suite & villa accommodation savings',
        'Signature Ayurvedic spa & leisure experience privileges',
        'Room upgrade eligibility subject to suite availability',
        'Dedicated member concierge coordination across all properties',
      ],
      'Open to discerning patrons and multi-role network members.',
      3,
      'active',
    ],
    [
      'PLN-OWNER-NET',
      'Property Owner Membership',
      'property_owner',
      'Property Owner',
      'Partner your estate with the Brindhavanam network while retaining calendar control.',
      'Formal property association enabling verified estate and villa owners to manage date-specific availability, review reservation requests, and track property stay performance.',
      0,
      'INR',
      365,
      'Annual Association',
      [
        'Brindhavanam curated property listing & digital promotion',
        'Date-specific availability calendar & instant block controls',
        'Centralized reservation coordination protecting confirmed stays',
        'Dedicated Owner Dashboard & property performance insights',
      ],
      'Requires property verification, ownership documentation, and management approval.',
      4,
      'active',
    ],
    [
      'PLN-INV-PROG',
      'Investor Membership',
      'investor',
      'Investor',
      'Formal capital participation governed by due diligence and signed agreements.',
      'Separately governed capital relationship for qualified individuals and organizations participating under an executed legal arrangement reviewed by Executive Management.',
      0,
      'INR',
      365,
      'Per Agreement Term',
      [
        'Formal application, due diligence & structured proposal workflow',
        'Confidential single-investor vault & contribution ledger',
        'Authorized periodic business performance updates',
        'Direct relationship coordination with management leadership',
      ],
      'Available strictly by application review, due diligence, and signed agreement.',
      5,
      'active',
    ],
  ] as const;

  for (const p of plans) {
    await pool.query(
      `INSERT INTO membership_plans (
         plan_code, plan_name, membership_type, tier, tagline, description,
         price, currency, duration_days, duration_label, benefits, eligibility_notes, sort_order, status
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14)
       ON CONFLICT (plan_code) DO NOTHING`,
      [p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], JSON.stringify(p[10]), p[11], p[12], p[13]]
    );
  }

  const planRes = await pool.query('SELECT id, plan_code, price, duration_days FROM membership_plans');
  const planMap = new Map<string, { id: number; price: number; duration_days: number }>();
  for (const r of planRes.rows) {
    planMap.set(r.plan_code, { id: r.id, price: Number(r.price), duration_days: Number(r.duration_days) });
  }

  // 5. Seed centralized Membership Benefits Engine rules (idempotent by benefit_code)
  const benefitsData = [
    [
      planMap.get('PLN-GUEST-STD')?.id,
      'BEN-STD-ROOM',
      '5% Member Accommodation Privilege',
      'discount_percent',
      '5% reduction on eligible nightly room tariffs across direct bookings.',
      5,
      '5% off',
      4,
      'room_accommodation',
      [],
      1,
      false,
      true,
      'Applies to active Standard members on direct website bookings; non-stackable with seasonal codes unless specified.',
      false,
    ],
    [
      planMap.get('PLN-GUEST-STD')?.id,
      'BEN-STD-PKG',
      'Member-Only Seasonal Package Access',
      'package_access',
      'Access to curated seasonal escapes and member promotional windows.',
      5,
      '5% seasonal package credit',
      2,
      'packages',
      [],
      1,
      false,
      true,
      'Valid during active seasonal campaigns.',
      false,
    ],
    [
      planMap.get('PLN-GUEST-GLD')?.id,
      'BEN-GLD-ROOM',
      '12% Gold Suite & Room Privilege',
      'discount_percent',
      '12% discount applied automatically at reservation across eligible rooms and suites.',
      12,
      '12% off',
      8,
      'room_accommodation',
      [],
      5,
      true,
      true,
      'Valid for active Gold members; maximum 8 stays per annual cycle.',
      false,
    ],
    [
      planMap.get('PLN-GUEST-GLD')?.id,
      'BEN-GLD-DINING',
      '10% Multi-Cuisine Dining Benefit',
      'dining_privilege',
      '10% dining privilege at Brindhavanam restaurants, tea lounge, and in-room dining.',
      10,
      '10% dining off',
      12,
      'food_beverage',
      [],
      5,
      false,
      true,
      'Applies on a-la-carte restaurant orders while checked in or seated.',
      false,
    ],
    [
      planMap.get('PLN-GUEST-GLD')?.id,
      'BEN-GLD-PRIORITY',
      'Priority Reservation Assistance',
      'priority_booking',
      'Priority front-office pre-arrival review and flexible arrival coordination.',
      0,
      'Priority Desk',
      null,
      'all',
      [],
      5,
      true,
      true,
      'Included throughout active Gold membership duration.',
      true,
    ],
    [
      planMap.get('PLN-GUEST-PRM')?.id,
      'BEN-PRM-ROOM',
      '20% Premium Sanctuary & Villa Privilege',
      'discount_percent',
      '20% preferential tariff across Luxury Rooms, Sanctuary Plunge Villas, and Partner Estates.',
      20,
      '20% off',
      null,
      'room_accommodation',
      [],
      10,
      true,
      true,
      'Unlimited annual stays for active Premium members.',
      true,
    ],
    [
      planMap.get('PLN-GUEST-PRM')?.id,
      'BEN-PRM-DINING',
      '15% Culinary & Banquet Privilege',
      'dining_privilege',
      '15% privilege across signature dining venues and curated celebratory catering.',
      15,
      '15% dining off',
      null,
      'food_beverage',
      [],
      10,
      false,
      true,
      'Valid on dining folios and eligible private dining bookings.',
      true,
    ],
    [
      planMap.get('PLN-GUEST-PRM')?.id,
      'BEN-PRM-WELLNESS',
      'Complimentary Ayurvedic Wellness Experience',
      'leisure_privilege',
      'Complimentary signature spa or nature wellness session up to 4 times per membership year.',
      100,
      'Complimentary (4/year)',
      4,
      'leisure_experiences',
      [],
      10,
      false,
      true,
      'Requires 24h advance reservation with Concierge.',
      true,
    ],
    [
      planMap.get('PLN-GUEST-PRM')?.id,
      'BEN-PRM-UPGRADE',
      'Complimentary Suite Upgrade Priority',
      'room_upgrade',
      'Complimentary next-category suite upgrade when inventory is open at check-in.',
      0,
      'Subject to availability',
      null,
      'all',
      [],
      10,
      true,
      true,
      'Assigned by Front Office subject to live room inventory.',
      true,
    ],
    [
      planMap.get('PLN-OWNER-NET')?.id,
      'BEN-OWN-DIST',
      'Brindhavanam Network Distribution & Calendar Engine',
      'owner_support',
      'Centralized listing support, calendar availability lockouts, and performance reporting.',
      0,
      'Network Association',
      null,
      'owner_network',
      [],
      5,
      false,
      true,
      'Applies to verified properties approved by Executive Management.',
      true,
    ],
  ] as const;

  for (const b of benefitsData) {
    if (!b[0]) continue;
    await pool.query(
      `INSERT INTO membership_benefits (
         plan_id, benefit_code, benefit_name, benefit_type, description,
         discount_percent, benefit_value, usage_limit, applicable_service,
         eligible_room_categories, reservation_priority, upgrade_eligible,
         renewal_eligible, booking_conditions, stackable_with_promo, status
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,'active')
       ON CONFLICT (benefit_code) DO NOTHING`,
      [b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], JSON.stringify(b[9]), b[10], b[11], b[12], b[13], b[14]]
    );
  }

  // 6. Seed initial memberships, owner availability calendar, investors & tickets ONLY if memberships is empty
  const existingMem = await pool.query('SELECT COUNT(*)::int AS cnt FROM memberships');
  if (existingMem.rows[0].cnt > 0) {
    return;
  }

  await withTransaction(async (client) => {
    const usersRes = await client.query('SELECT id, email, full_name FROM users');
    const userMap = new Map<string, { id: number; full_name: string }>();
    for (const u of usersRes.rows) userMap.set(u.email, { id: u.id, full_name: u.full_name });

    const roleRows = await client.query('SELECT id, code FROM roles');
    const roleMap = new Map<string, number>();
    for (const r of roleRows.rows) roleMap.set(r.code, r.id);

    const adminId = userMap.get('admin@brindhavanam.com')?.id ?? null;

    // Assign member roles cleanly in user_roles
    const assignUserRole = async (email: string, roleCode: string) => {
      const u = userMap.get(email);
      const rId = roleMap.get(roleCode);
      if (u && rId) {
        await client.query(
          `INSERT INTO user_roles (user_id, role_id, assigned_by) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
          [u.id, rId, adminId]
        );
      }
    };

    const stdPlan = planMap.get('PLN-GUEST-STD')!;
    const gldPlan = planMap.get('PLN-GUEST-GLD')!;
    const prmPlan = planMap.get('PLN-GUEST-PRM')!;
    const ownPlan = planMap.get('PLN-OWNER-NET')!;
    const invPlan = planMap.get('PLN-INV-PROG')!;

    // A) Karthik Subramanian -> Active Gold Member (plus past upgrade history from Standard)
    const karthik = userMap.get('guest@brindhavanam.com');
    let karthikMemId: number | null = null;
    if (karthik) {
      await assignUserRole('guest@brindhavanam.com', 'member_gold');
      const mRes = await client.query(
        `INSERT INTO memberships (
           membership_code, user_id, plan_id, membership_type, tier, status,
           start_date, expiry_date, grace_period_days, renewal_date,
           payment_reference, qr_verification_token, notes
         ) VALUES (
           'BRV-MEM-GLD-1001', $1, $2, 'guest', 'Gold', 'active',
           CURRENT_DATE - INTERVAL '45 days', CURRENT_DATE + INTERVAL '320 days', 7,
           CURRENT_DATE + INTERVAL '320 days', 'PAY-MEM-SEED-1001', $3,
           'Upgraded from Standard to Gold membership'
         ) RETURNING id`,
        [karthik.id, gldPlan.id, randomToken('VRF')]
      );
      karthikMemId = mRes.rows[0].id;

      await client.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference, verified_by
         ) VALUES
         ('PAY-MEM-SEED-1000', $1, $2, $3, 'guest_membership_payment', $4, 'INR', 'online_upi', 'successful', 'TXN-SEED-STD-1000', $5),
         ('PAY-MEM-SEED-1001', $1, $2, $6, 'membership_upgrade', 5000, 'INR', 'online_card', 'successful', 'TXN-SEED-UPG-1001', $5)`,
        [karthik.id, karthikMemId, stdPlan.id, stdPlan.price, adminId, gldPlan.id]
      );

      await client.query(
        `INSERT INTO membership_renewal_history (
           membership_id, action_type, previous_plan_id, new_plan_id,
           previous_expiry_date, new_expiry_date, payment_reference, performed_by
         ) VALUES (
           $1, 'upgrade', $2, $3, CURRENT_DATE + INTERVAL '320 days', CURRENT_DATE + INTERVAL '320 days', 'PAY-MEM-SEED-1001', $4
         )`,
        [karthikMemId, stdPlan.id, gldPlan.id, karthik.id]
      );

      await client.query(
        `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
         VALUES ('membership', 1, 'membership', $1, 'Seeded Gold Membership Subscription & Upgrade — Karthik Subramanian', 7999, CURRENT_DATE - INTERVAL '15 days', $2)`,
        [karthikMemId, adminId]
      );

      // Record one sample benefit usage
      const gldBen = await client.query(`SELECT id FROM membership_benefits WHERE benefit_code = 'BEN-GLD-ROOM'`);
      if ((gldBen.rowCount ?? 0) > 0) {
        await client.query(
          `INSERT INTO membership_usage (membership_id, benefit_id, service_type, discount_applied, notes)
           VALUES ($1, $2, 'room_accommodation', 1920, 'Applied Gold 12% accommodation benefit on Sanctuary reservation')`,
          [karthikMemId, gldBen.rows[0].id]
        );
      }
    }

    // B) Kavya Nair -> Active Premium Member
    const kavya = userMap.get('kavya.nair@example.com');
    if (kavya) {
      await assignUserRole('kavya.nair@example.com', 'member_premium');
      const mRes = await client.query(
        `INSERT INTO memberships (
           membership_code, user_id, plan_id, membership_type, tier, status,
           start_date, expiry_date, grace_period_days, renewal_date,
           payment_reference, qr_verification_token
         ) VALUES (
           'BRV-MEM-PRM-1002', $1, $2, 'guest', 'Premium', 'active',
           CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE + INTERVAL '335 days', 7,
           CURRENT_DATE + INTERVAL '335 days', 'PAY-MEM-SEED-1002', $3
         ) RETURNING id`,
        [kavya.id, prmPlan.id, randomToken('VRF')]
      );
      const kavyaMemId = mRes.rows[0].id;
      await client.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference, verified_by
         ) VALUES ('PAY-MEM-SEED-1002', $1, $2, $3, 'guest_membership_payment', $4, 'INR', 'online_card', 'successful', 'TXN-SEED-PRM-1002', $5)`,
        [kavya.id, kavyaMemId, prmPlan.id, prmPlan.price, adminId]
      );
      await client.query(
        `INSERT INTO revenue_records (pillar, property_id, reference_type, reference_id, description, amount, recorded_date, recorded_by)
         VALUES ('membership', 1, 'membership', $1, 'Seeded Premium Membership Subscription — Kavya Nair', $2, CURRENT_DATE - INTERVAL '10 days', $3)`,
        [kavyaMemId, prmPlan.price, adminId]
      );
    }

    // C) Rohan Mehta -> Expired Standard Member (tests Business Rule 3 expiry exclusion + renewal flow)
    const rohan = userMap.get('rohan.mehta@example.com');
    if (rohan) {
      await assignUserRole('rohan.mehta@example.com', 'member_standard');
      const mRes = await client.query(
        `INSERT INTO memberships (
           membership_code, user_id, plan_id, membership_type, tier, status,
           start_date, expiry_date, grace_period_days, renewal_date,
           payment_reference, qr_verification_token, notes
         ) VALUES (
           'BRV-MEM-STD-1003', $1, $2, 'guest', 'Standard', 'expired',
           CURRENT_DATE - INTERVAL '380 days', CURRENT_DATE - INTERVAL '15 days', 0,
           CURRENT_DATE - INTERVAL '15 days', 'PAY-MEM-SEED-1003', $3,
           'Expired membership awaiting renewal'
         ) RETURNING id`,
        [rohan.id, stdPlan.id, randomToken('VRF')]
      );
      await client.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference
         ) VALUES ('PAY-MEM-SEED-1003', $1, $2, $3, 'guest_membership_payment', $4, 'INR', 'online_upi', 'successful', 'TXN-SEED-STD-1003')`,
        [rohan.id, mRes.rows[0].id, stdPlan.id, stdPlan.price]
      );
    }

    // D) Property Owner Membership + Availability Calendar + Secure Ownership Docs
    const ownerUser = userMap.get('owner@brindhavanam-network.com');
    if (ownerUser) {
      const ownMemRes = await client.query(
        `INSERT INTO memberships (
           membership_code, user_id, plan_id, membership_type, tier, status,
           start_date, expiry_date, grace_period_days, renewal_date,
           payment_reference, qr_verification_token, notes
         ) VALUES (
           'BRV-MEM-OWN-1004', $1, $2, 'property_owner', 'Property Owner', 'active',
           CURRENT_DATE - INTERVAL '60 days', CURRENT_DATE + INTERVAL '305 days', 7,
           CURRENT_DATE + INTERVAL '305 days', 'OWNER-ASSOC-1004', $3,
           'Verified Partner Estate Owner Association'
         ) RETURNING id`,
        [ownerUser.id, ownPlan.id, randomToken('VRF')]
      );
      const ownMemId = ownMemRes.rows[0].id;

      // Also demonstrate multi-role capability: property owner can hold Gold membership or remain ready
      const ownerPropsRes = await client.query(
        `SELECT p.id AS property_id, po.id AS owner_id
         FROM properties p
         JOIN property_owners po ON po.id = p.owner_id
         WHERE po.user_id = $1 OR p.owner_contact_email = $2`,
        [ownerUser.id, 'owner@brindhavanam-network.com']
      );

      for (const op of ownerPropsRes.rows) {
        await client.query(
          `INSERT INTO property_owner_memberships (
             membership_id, owner_id, property_id, ownership_type_label,
             verification_status, approval_status, inspection_notes, approved_by, approved_at
           ) VALUES (
             $1, $2, $3, 'Private Estate Freehold', 'verified', 'approved',
             'Property inspection & hospitality safety audit completed.', $4, NOW()
           ) ON CONFLICT (owner_id, property_id) DO NOTHING`,
          [ownMemId, op.owner_id, op.property_id, adminId]
        );

        await client.query(
          `INSERT INTO property_owner_documents (
             property_id, owner_id, document_type, document_title,
             document_ref_number, file_name, notes, verification_status, uploaded_by, verified_by
           ) VALUES
           ($1, $2, 'title_deed', 'Registered Estate Title Deed Extract', 'DEED-TN-88412', 'title_deed_extract.pdf', 'Verified by legal review team.', 'verified', $3, $4),
           ($1, $2, 'noc_fire_safety', 'Hospitality Fire & Safety Clearance NOC', 'NOC-FS-2026-19', 'fire_noc_2026.pdf', 'Current annual safety compliance certificate.', 'verified', $3, $4)`,
          [op.property_id, op.owner_id, ownerUser.id, adminId]
        );

        // Seed 2 future maintenance/owner-hold blocked calendar dates cleanly
        await client.query(
          `INSERT INTO property_availability_calendar (property_id, calendar_date, status, reason, updated_by)
           VALUES
           ($1, CURRENT_DATE + INTERVAL '25 days', 'blocked', 'Owner scheduled garden maintenance', $2),
           ($1, CURRENT_DATE + INTERVAL '26 days', 'blocked', 'Owner scheduled garden maintenance', $2)
           ON CONFLICT (property_id, calendar_date) DO NOTHING`,
          [op.property_id, ownerUser.id]
        );
      }
    }

    // E) Investor Membership: 1 Active Verified Investor + 1 Pending Application under review
    const invUser = userMap.get('investor@brindhavanam.com');
    if (invUser) {
      const invMemRes = await client.query(
        `INSERT INTO memberships (
           membership_code, user_id, plan_id, membership_type, tier, status,
           start_date, expiry_date, grace_period_days, renewal_date,
           payment_reference, qr_verification_token, notes
         ) VALUES (
           'BRV-MEM-INV-1005', $1, $2, 'investor', 'Investor', 'active',
           CURRENT_DATE - INTERVAL '90 days', CURRENT_DATE + INTERVAL '275 days', 0,
           CURRENT_DATE + INTERVAL '275 days', 'AGR-BRV-PART-2026-01', $3,
           'Executed Hospitality Partnership Contribution Agreement'
         ) RETURNING id`,
        [invUser.id, invPlan.id, randomToken('VRF')]
      );
      const invMemId = invMemRes.rows[0].id;

      const invRes = await client.query(
        `INSERT INTO investors (
           investor_code, user_id, membership_id, entity_name, investor_type,
           preferred_category, legal_structure, relationship_stage, relationship_status,
           reporting_period, assigned_manager_id, approved_by, approved_at, activated_at
         ) VALUES (
           'BRV-INV-1001', $1, $2, 'Lakshmi Capital Advisory', 'organization',
           'Flagship Estate Expansion', 'partnership_contribution', 'active_relationship', 'active',
           'FY 2026–27 Q3', $3, $3, NOW() - INTERVAL '85 days', NOW() - INTERVAL '80 days'
         ) RETURNING id`,
        [invUser.id, invMemId, adminId]
      );
      const investorId = invRes.rows[0].id;

      await client.query(
        `INSERT INTO investor_applications (
           application_ref, user_id, investor_id, full_or_org_name, email, mobile, address,
           investor_type, preferred_investment_category, proposed_contribution_amount,
           investment_interest, supporting_documents, application_status, due_diligence_notes,
           proposal_summary, agreement_reference, reviewed_by, review_notes, approval_date
         ) VALUES
         (
           'INV-APP-2026-001', $1, $2, 'Lakshmi Capital Advisory', 'investor@brindhavanam.com',
           '+91 98400 40001', '14 Cathedral Road, Chennai', 'organization',
           'Flagship Estate Expansion', 5000000,
           'Long-term hospitality infrastructure participation under formal partnership agreement.',
           '[{"title":"Corporate KYC & Board Resolution","ref":"DOC-LCA-2026","type":"kyc"}]'::jsonb,
           'approved', 'KYC, AML and signatory verification passed.',
           'Formal Partnership Contribution Proposal approved by Executive Board.',
           'AGR-BRV-PART-2026-01', $3, 'Approved and agreement executed.', NOW() - INTERVAL '85 days'
         ),
         (
           'INV-APP-2026-002', NULL, NULL, 'Meridian Heritage Holdings LLP', 'desk@meridianholdings.example.com',
           '+91 98400 55110', 'MG Road, Bengaluru', 'business_partner',
           'Eco-Sanctuary Villas & Retreat Wing', 3500000,
           'Exploratory capital participation inquiry for regional retreat suites pending legal structure selection.',
           '[{"title":"Entity Registration Certificate","ref":"LLP-MH-901","type":"entity_doc"}]'::jsonb,
           'due_diligence', 'Initial financial credentials submitted; awaiting legal structure sign-off.',
           NULL, NULL, $3, 'Scheduled for Executive Committee review.', NULL
         )`,
        [invUser.id, investorId, adminId]
      );

      const invPayRes = await client.query(
        `INSERT INTO membership_payments (
           payment_ref, user_id, membership_id, plan_id, payment_category,
           amount, currency, payment_method, payment_status, transaction_reference, related_agreement, verified_by
         ) VALUES (
           'PAY-INV-2026-001', $1, $2, $3, 'approved_investor_contribution',
           5000000, 'INR', 'bank_wire_rtgs', 'successful', 'RTGS-HDFC-2026-88412', 'AGR-BRV-PART-2026-01', $4
         ) RETURNING id`,
        [invUser.id, invMemId, invPlan.id, adminId]
      );

      await client.query(
        `INSERT INTO investor_contributions (
           contribution_ref, investor_id, payment_id, amount, currency,
           contribution_date, investment_category, agreement_reference,
           arrangement_structure, reporting_period, verification_status, verified_by, verified_at, notes
         ) VALUES (
           'CONTRIB-2026-001', $1, $2, 5000000, 'INR',
           CURRENT_DATE - INTERVAL '80 days', 'Flagship Estate Expansion',
           'AGR-BRV-PART-2026-01', 'partnership_contribution', 'FY 2026–27 Q3',
           'verified', $3, NOW() - INTERVAL '79 days',
           'Verified capital tranche under executed agreement AGR-BRV-PART-2026-01. Excluded from operating subscription revenue.'
         )`,
        [investorId, invPayRes.rows[0].id, adminId]
      );

      await client.query(
        `INSERT INTO investor_records (
           investor_id, record_type, title, reference_code, reporting_period,
           summary, is_authorized_for_investor, uploaded_by
         ) VALUES
         ($1, 'agreement', 'Executed Hospitality Partnership Agreement', 'AGR-BRV-PART-2026-01', 'FY 2026–27',
          'Signed legal participation arrangement defining reporting cadence, governance covenants, and contribution schedule.', TRUE, $2),
         ($1, 'business_report', 'Q3 Operating Performance & Property Metrics Summary', 'RPT-Q3-2026', 'FY 2026–27 Q3',
          'Verified operational metrics covering flagship resort occupancy, RevPAR, culinary revenue, and partner network readiness.', TRUE, $2),
         ($1, 'periodic_update', 'South India Estate Expansion Milestone Update', 'UPD-2026-11', 'November 2026',
          'Completed botanical landscaping commissioning and concierge suite readiness across Wing B.', TRUE, $2)`,
        [investorId, adminId]
      );
    }

    // F) Sample Member Support Ticket & Membership Notifications
    if (karthik && karthikMemId) {
      await client.query(
        `INSERT INTO member_support_tickets (ticket_ref, user_id, membership_id, pathway, subject, message, priority, status, management_reply)
         VALUES ('TKT-MEM-101', $1, $2, 'guest', 'Gold Member Anniversary Dining Request', 'Requesting confirmation on Gold dining privilege for 6 guests this Saturday evening.', 'normal', 'resolved', 'Confirmed by Concierge Desk: Your 10% Gold dining privilege applies on the reservation folio.')`,
        [karthik.id, karthikMemId]
      );
      await client.query(
        `INSERT INTO notifications (user_id, title, message, category)
         VALUES ($1, 'Gold Membership Active', 'Your Brindhavanam Gold Membership (BRV-MEM-GLD-1001) is active with automatic reservation and dining privileges.', 'membership')`,
        [karthik.id]
      );
    }
    if (ownerUser) {
      await client.query(
        `INSERT INTO notifications (user_id, title, message, category)
         VALUES ($1, 'Owner Availability Calendar Ready', 'You can manage available and blocked dates anytime from the Property Owner Dashboard.', 'partners')`,
        [ownerUser.id]
      );
    }
  });
}
