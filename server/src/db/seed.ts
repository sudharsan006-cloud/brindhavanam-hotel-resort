import bcrypt from 'bcryptjs';
import { pool, withTransaction } from './pool.js';
import { runMigrations } from './migrate.js';
import { seedMembershipEcosystem } from './seedMembershipEcosystem.js';

export async function seedDatabase(): Promise<void> {
  await runMigrations();

  const existingUsers = await pool.query('SELECT COUNT(*)::int AS cnt FROM users');
  if (existingUsers.rows[0].cnt > 0) {
    await seedMembershipEcosystem();
    console.log('Database already seeded; verified membership ecosystem schema & seeds.');
    return;
  }

  await withTransaction(async (client) => {
    // 1. Roles covering all stakeholders
    const rolesData = [
      ['admin', 'Executive Management', 'employees', ['*'], 'Full access across operations, partner onboarding, financials, and settings'],
      ['front_office', 'Front Office & Reservations', 'employees', ['reservations:rw', 'front_office:rw', 'guests:rw', 'rooms:read', 'billing:rw'], 'Check-in, check-out, room assignment, centralized reservations, and billing'],
      ['housekeeping', 'Housekeeping & Maintenance', 'employees', ['housekeeping:rw', 'maintenance:rw', 'rooms:status'], 'Room status management, hygiene inspections, and maintenance tracking'],
      ['fb_staff', 'Food & Beverage Operations', 'employees', ['fb:rw', 'events:read', 'service_requests:rw'], 'Menu management, restaurant tables, room service orders, and banquet coordination'],
      ['concierge', 'Guest Experience & Support', 'employees', ['service_requests:rw', 'experiences:rw', 'feedback:rw', 'leads:rw'], 'Concierge, transport requests, special requests, and complaint handling'],
      ['finance', 'Finance & Business Intelligence', 'employees', ['finance:rw', 'analytics:read', 'reports:rw'], 'Revenue tracking, operating costs, EBITDA, Net Profit, and hospitality KPIs'],
      ['marketing', 'Marketing & Partnerships', 'employees', ['marketing:rw', 'packages:rw', 'leads:rw', 'partners:rw', 'feedback:rw'], 'Campaigns, offers, packages, leads, reviews, and partner outreach'],
      ['guest', 'Registered Guest', 'guests', ['guest_portal:rw'], 'Guest bookings, pre-arrival, service requests, loyalty, and feedback'],
      ['partner_owner', 'Property Owner', 'partners', ['partner_portal:read'], 'Property onboarding status and inventory visibility'],
      ['aggregator', 'Aggregator & Social Builder', 'partners', ['partner_portal:rw'], 'Submit and coordinate partner property listings'],
      ['investor', 'Investor & Board Stakeholder', 'investors', ['analytics:read', 'reports:read'], 'Read-only access to business KPIs and financial statements'],
      ['supplier', 'Supplier & Vendor Partner', 'suppliers', ['supplier_portal:read'], 'Vendor registry stakeholder role'],
    ] as const;

    const roleIdMap = new Map<string, number>();
    for (const [code, name, stakeholderGroup, permissions, description] of rolesData) {
      const res = await client.query(
        `INSERT INTO roles (code, name, stakeholder_group, permissions, description)
         VALUES ($1, $2, $3, $4::jsonb, $5)
         RETURNING id`,
        [code, name, stakeholderGroup, JSON.stringify(permissions), description]
      );
      roleIdMap.set(code, res.rows[0].id);
    }

    // 2. Users (shared dev demo password: Brindhavanam@2026)
    const devPassHash = await bcrypt.hash('Brindhavanam@2026', 10);
    const usersData = [
      ['admin@brindhavanam.com', 'Arjun Narayanan', '+91 98400 10001', 'admin'],
      ['frontoffice@brindhavanam.com', 'Meera Krishnan', '+91 98400 10002', 'front_office'],
      ['housekeeping@brindhavanam.com', 'Lakshmi Sundaram', '+91 98400 10003', 'housekeeping'],
      ['fb@brindhavanam.com', 'Chef Raghavendra Rao', '+91 98400 10004', 'fb_staff'],
      ['concierge@brindhavanam.com', 'Vikramaditya Menon', '+91 98400 10005', 'concierge'],
      ['finance@brindhavanam.com', 'Priyadharshini Iyer', '+91 98400 10006', 'finance'],
      ['marketing@brindhavanam.com', 'Ananya Deshmukh', '+91 98400 10007', 'marketing'],
      ['guest@brindhavanam.com', 'Karthik Subramanian', '+91 98400 20001', 'guest'],
      ['kavya.nair@example.com', 'Kavya Nair', '+91 98400 20002', 'guest'],
      ['rohan.mehta@example.com', 'Rohan Mehta', '+91 98400 20003', 'guest'],
      ['owner@brindhavanam-network.com', 'Senthil Nathan (Partner Owner)', '+91 98400 30001', 'partner_owner'],
      ['aggregator@brindhavanam-network.com', 'Harishankar Estates Collective', '+91 98400 30002', 'aggregator'],
      ['investor@brindhavanam.com', 'Lakshmi Capital Advisory', '+91 98400 40001', 'investor'],
    ] as const;

    const userIdMap = new Map<string, number>();
    for (const [email, fullName, phone, roleCode] of usersData) {
      const res = await client.query(
        `INSERT INTO users (email, password_hash, full_name, phone, role_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [email, devPassHash, fullName, phone, roleIdMap.get(roleCode)]
      );
      userIdMap.set(email, res.rows[0].id);
    }

    // 3. Eight Operational Departments
    const deptData = [
      ['marketing_branding', 'Marketing & Branding', 'Digital marketing, social media, digital advertisements, PR, offers, and lead generation', 'marketing@brindhavanam.com'],
      ['booking_reservation', 'Booking & Reservation Management', 'Centralized Website, OTA, Direct, Call Center, and Walk-in reservations and availability coordination', 'frontoffice@brindhavanam.com'],
      ['front_office', 'Front Office Operations', 'Guest registration, check-in, check-out, room assignment, and billing folios', 'frontoffice@brindhavanam.com'],
      ['housekeeping_maintenance', 'Housekeeping & Maintenance', 'Room cleanliness, hygiene standards, room inspection, and preventive/corrective maintenance', 'housekeeping@brindhavanam.com'],
      ['fb_service', 'Food & Beverage Service', 'Multi-cuisine restaurant, cafe & bar, in-room dining, and banquet catering coordination', 'fb@brindhavanam.com'],
      ['guest_experience', 'Guest Experience & Support', 'Concierge, assistance tickets, transport requests, special requests, and complaint resolution', 'concierge@brindhavanam.com'],
      ['feedback_review', 'Feedback & Review Management', 'Guest feedback collection, rating moderation, complaint follow-up, and review analytics', 'concierge@brindhavanam.com'],
      ['analytics_bi', 'Analytics & Business Intelligence', 'Occupancy, ADR, RevPAR, revenue tracking, operating costs, EBITDA, Net Profit, and forecasting', 'finance@brindhavanam.com'],
    ] as const;

    const deptIdMap = new Map<string, number>();
    for (const [code, name, responsibilities, headEmail] of deptData) {
      const res = await client.query(
        `INSERT INTO departments (code, name, responsibilities, head_user_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [code, name, responsibilities, userIdMap.get(headEmail)]
      );
      deptIdMap.set(code, res.rows[0].id);
    }

    // Employees
    const employeesData = [
      ['admin@brindhavanam.com', 'analytics_bi', 'EMP-001', 'Managing Director', 'Executive oversight across properties, finances, and partner governance', 'General (09:00 - 18:00)'],
      ['frontoffice@brindhavanam.com', 'front_office', 'EMP-002', 'Front Office Manager', 'Check-in/out supervision, OTA & direct reservation coordination', 'Morning (07:00 - 16:00)'],
      ['housekeeping@brindhavanam.com', 'housekeeping_maintenance', 'EMP-003', 'Executive Housekeeper', 'Room inspection, hygiene compliance, and maintenance escalation', 'Morning (06:30 - 15:30)'],
      ['fb@brindhavanam.com', 'fb_service', 'EMP-004', 'Executive Chef & F&B Director', 'Menu engineering, restaurant quality, and banquet catering', 'Split Shift'],
      ['concierge@brindhavanam.com', 'guest_experience', 'EMP-005', 'Chief Concierge & Guest Relations Lead', 'Personalized itineraries, transport dispatch, and feedback follow-up', 'Day (08:00 - 17:00)'],
      ['finance@brindhavanam.com', 'analytics_bi', 'EMP-006', 'Financial Controller', 'Pillar revenue reconciliation, EBITDA & Net Profit reporting', 'General (09:30 - 18:30)'],
      ['marketing@brindhavanam.com', 'marketing_branding', 'EMP-007', 'Head of Brand & Partnerships', 'Campaigns, seasonal packages, and property network onboarding', 'General (09:30 - 18:30)'],
    ] as const;

    for (const [email, deptCode, empCode, title, resp, shift] of employeesData) {
      await client.query(
        `INSERT INTO employees (user_id, department_id, employee_code, job_title, responsibilities, shift_schedule)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [userIdMap.get(email), deptIdMap.get(deptCode), empCode, title, resp, shift]
      );
    }

    // 4. Configurable Business Settings (Transparently marked as configurable assumptions)
    const settingsData = [
      ['default_currency', { code: 'INR', symbol: '₹' }, 'finance', 'Display currency symbol for development sample rates (configurable)'],
      ['tax_rate_percent', { rate: 12, label: 'Configurable Hospitality Tax Assumption (12%)' }, 'finance', 'Configurable tax percentage applied to folio totals until finalized statutory rate is set'],
      ['standard_check_in_time', { time: '14:00', note: 'Configurable operational assumption' }, 'operations', 'Default check-in policy time unless customized per room category'],
      ['standard_check_out_time', { time: '11:00', note: 'Configurable operational assumption' }, 'operations', 'Default check-out policy time unless customized per room category'],
      ['cancellation_policy', { summary: 'Configurable policy placeholder: Flexible modification or cancellation subject to final Brindhavanam property terms at booking confirmation.' }, 'policies', 'Placeholder policy until management finalizes binding cancellation terms'],
      ['loyalty_program_rules', { pointsPer1000Spent: 10, tiers: { Explorer: 0, Silver: 500, Gold: 1500, Platinum: 3500 }, note: 'Configurable loyalty threshold assumption' }, 'loyalty', 'Configurable guest loyalty points accrual and tier upgrade thresholds'],
      ['pms_integration', { mode: 'Internal Native PMS', externalPmsConnected: false, channelManagerConnected: false, webhookReady: true }, 'technology', 'Honest status of PMS and Channel Manager integration readiness'],
    ] as const;

    for (const [key, value, category, description] of settingsData) {
      await client.query(
        `INSERT INTO business_settings (key, value, category, description, is_configurable_assumption, updated_by)
         VALUES ($1, $2::jsonb, $3, $4, TRUE, $5)`,
        [key, JSON.stringify(value), category, description, userIdMap.get('admin@brindhavanam.com')]
      );
    }

    // 5. Guests (including repeat guests and referrals for KPI validation)
    const guestsData = [
      ['guest@brindhavanam.com', 'Karthik Subramanian', 'guest@brindhavanam.com', '+91 98400 20001', 'Chennai', 'India', 'Gold', 1840, 'BRIND-KARTHIK', null, 3, { pillow: 'Soft Feather', dietary: 'South Indian Vegetarian', floorPreference: 'Garden View' }],
      ['kavya.nair@example.com', 'Kavya Nair', 'kavya.nair@example.com', '+91 98400 20002', 'Bengaluru', 'India', 'Silver', 720, 'BRIND-KAVYA', null, 2, { dietary: 'Gluten Conscious', spaInterest: true }],
      ['rohan.mehta@example.com', 'Rohan Mehta', 'rohan.mehta@example.com', '+91 98400 20003', 'Mumbai', 'India', 'Explorer', 260, 'BRIND-ROHAN', null, 1, { airportTransfer: true }],
      [null, 'Deepika & Siddharth Rao', 'deepika.rao@example.com', '+91 98400 20004', 'Hyderabad', 'India', 'Silver', 640, 'BRIND-DEEPIKA', null, 2, { celebration: 'Anniversary' }],
      [null, 'TechVantage Global Corp', 'traveldesk@techvantage.example.com', '+91 98400 20005', 'Pune', 'India', 'Platinum', 4100, 'BRIND-TECHV', null, 4, { corporateAccount: true }],
    ] as const;

    const guestIds: number[] = [];
    for (let i = 0; i < guestsData.length; i++) {
      const [userEmail, fullName, email, phone, city, country, tier, pts, refCode, _refBy, stays, prefs] = guestsData[i];
      const referredBy = i === 1 ? guestIds[0] : null;
      const res = await client.query(
        `INSERT INTO guests (user_id, full_name, email, phone, city, country, loyalty_tier, loyalty_points, referral_code, referred_by_guest_id, completed_stays_count, preferences)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb)
         RETURNING id`,
        [
          userEmail ? userIdMap.get(userEmail) : null,
          fullName,
          email,
          phone,
          city,
          country,
          tier,
          pts,
          refCode,
          referredBy,
          stays,
          JSON.stringify(prefs),
        ]
      );
      guestIds.push(res.rows[0].id);
    }

    // 6. Property Owners & Aggregators (Part 5)
    const owner1 = await client.query(
      `INSERT INTO property_owners (user_id, owner_name, company_name, email, phone, address, kyc_status, notes)
       VALUES ($1, 'Senthil Nathan', 'Nilgiri Heritage Estates Pvt Ltd', 'owner@brindhavanam-network.com', '+91 98400 30001', 'Coonoor Road, Nilgiris', 'verified', 'Partner estate vetted for boutique heritage retreats')
       RETURNING id`,
      [userIdMap.get('owner@brindhavanam-network.com')]
    );
    const owner2 = await client.query(
      `INSERT INTO property_owners (owner_name, company_name, email, phone, address, kyc_status, notes)
       VALUES ('Meenakshi Sundaram', 'Backwater Pavilions LLP', 'meenakshi@backwaterpavilions.example.com', '+91 98400 30009', 'Kumarakom Coastline', 'verified', 'Independent villa partner')
       RETURNING id`
    );
    const owner3 = await client.query(
      `INSERT INTO property_owners (owner_name, company_name, email, phone, address, kyc_status, notes)
       VALUES ('Vikramjit Bedi', 'Bedi Highland Retreats', 'vikram@bedihighlands.example.com', '+91 98400 30012', 'Yercaud Ridge', 'pending', 'Submitted property details for verification')
       RETURNING id`
    );

    const agg1 = await client.query(
      `INSERT INTO aggregators (user_id, name, partner_type, region, email, phone, properties_sourced_count, status)
       VALUES ($1, 'Harishankar Estates Collective', 'aggregator', 'South India Highlands & Coast', 'aggregator@brindhavanam-network.com', '+91 98400 30002', 3, 'active')
       RETURNING id`,
      [userIdMap.get('aggregator@brindhavanam-network.com')]
    );
    const agg2 = await client.query(
      `INSERT INTO aggregators (name, partner_type, region, email, phone, properties_sourced_count, status)
       VALUES ('Southcraft Social Builders', 'social_builder', 'Tamil Nadu & Pondicherry', 'collective@southcraft.example.com', '+91 98400 30018', 2, 'active')
       RETURNING id`
    );

    // 7. Properties (Clear distinction: brindhavanam_owned, brindhavanam_managed, partner_aggregated)
    const propFlagship = await client.query(
      `INSERT INTO properties (
         property_code, name, ownership_type, category, destination, location_address,
         description, accommodation_summary, facilities, images, base_nightly_rate, total_units,
         onboarding_stage, verification_status, listing_status, is_flagship
       ) VALUES (
         'BRIND-001',
         'Brindhavanam Sanctuary & Resort',
         'brindhavanam_owned',
         'Flagship Luxury Resort',
         'Coimbatore Foothills',
         'Brindhavanam Sanctuary Avenue, Western Ghats Foothills',
         'Flagship Brindhavanam-owned architectural resort surrounded by serene botanical gardens, infinity water courts, multi-cuisine dining pavilions, and grand banquet halls.',
         '12 signature rooms, garden villas, corporate suites, and long-stay pavilions',
         $1::jsonb, $2::jsonb, 12500, 12, 'published', 'verified', 'published', TRUE
       ) RETURNING id`,
      [
        JSON.stringify(['Infinity Pool', 'Ayurvedic Spa Pavilion', 'Multi-Cuisine Restaurant', 'Grand Marriage & Banquet Hall', 'Conference Center', 'EV Transfer Fleet']),
        JSON.stringify(['/images/resort-hero.jpg', '/images/room-villa.jpg', '/images/pool-spa.jpg']),
      ]
    );

    const propManaged = await client.query(
      `INSERT INTO properties (
         property_code, name, ownership_type, owner_id, category, destination, location_address,
         description, accommodation_summary, facilities, images, base_nightly_rate, total_units,
         owner_contact_name, owner_contact_phone, owner_contact_email,
         onboarding_stage, verification_status, listing_status, is_flagship
       ) VALUES (
         'BRIND-M02',
         'Brindhavanam Heritage Courtyard (Managed)',
         'brindhavanam_managed',
         $1,
         'Heritage Boutique Hotel',
         'Pondicherry Boulevard',
         '14 Promenade Courtyard Lane, Heritage Quarter',
         'Operated under Brindhavanam hospitality standards on behalf of the property owner, blending colonial courtyard calm with curated dining.',
         'Boutique suites and tranquil courtyard rooms',
         $2::jsonb, $3::jsonb, 9200, 2,
         'Senthil Nathan', '+91 98400 30001', 'owner@brindhavanam-network.com',
         'published', 'verified', 'published', FALSE
       ) RETURNING id`,
      [
        owner1.rows[0].id,
        JSON.stringify(['Courtyard Cafe', 'Private Plunge Terrace', 'Concierge Desk', 'Cycle Tours']),
        JSON.stringify(['/images/partner-estate.jpg']),
      ]
    );

    const propPartnerPub = await client.query(
      `INSERT INTO properties (
         property_code, name, ownership_type, owner_id, aggregator_id, category, destination, location_address,
         description, accommodation_summary, facilities, images, base_nightly_rate, total_units,
         owner_contact_name, owner_contact_phone, owner_contact_email,
         onboarding_stage, verification_status, listing_status, is_flagship
       ) VALUES (
         'PART-101',
         'Misty Tea Ridge Villas — Partner Network',
         'partner_aggregated',
         $1, $2,
         'Partner Plantation Estate',
         'Coonoor Nilgiris',
         'Upper Tea Slope, Coonoor, Nilgiris',
         'Independently owned plantation retreat curated through the Brindhavanam Partner & Aggregator Network. Clearly operated by its independent estate owner under Brindhavanam quality onboarding.',
         '2 hilltop tea-view villas with fireplace lounges',
         $3::jsonb, $4::jsonb, 10800, 2,
         'Meenakshi Sundaram', '+91 98400 30009', 'meenakshi@backwaterpavilions.example.com',
         'published', 'verified', 'published', FALSE
       ) RETURNING id`,
      [
        owner2.rows[0].id,
        agg1.rows[0].id,
        JSON.stringify(['Tea Estate Walks', 'Hearth Lounge', 'Organic Breakfast', 'Private Deck']),
        JSON.stringify(['/images/partner-estate.jpg']),
      ]
    );

    // Partner properties in earlier onboarding stages (for Management Approval pipeline demo)
    await client.query(
      `INSERT INTO properties (
         property_code, name, ownership_type, owner_id, aggregator_id, category, destination, location_address,
         description, accommodation_summary, facilities, images, base_nightly_rate, total_units,
         owner_contact_name, owner_contact_phone, owner_contact_email,
         onboarding_stage, verification_status, listing_status, is_flagship
       ) VALUES
       (
         'PART-102', 'Yercaud Cedar Canopy Retreat', 'partner_aggregated', $1, $2,
         'Hillside Eco-Villas', 'Yercaud', 'Ridge View Point, Yercaud',
         'Pending management approval after inventory and site inspection.',
         '6 timber canopy cottages', '["Forest Trail","Bonfire Deck"]'::jsonb, '["/images/partner-estate.jpg"]'::jsonb,
         8600, 6, 'Vikramjit Bedi', '+91 98400 30012', 'vikram@bedihighlands.example.com',
         'management_approval', 'verified', 'pending_approval', FALSE
       ),
       (
         'PART-103', 'Mahabalipuram Coastal Pavilions', 'partner_aggregated', NULL, $3,
         'Coastal Boutique Resort', 'Mahabalipuram', 'Shoreline Drive, Mahabalipuram',
         'Sourced by social builder collective; undergoing property verification.',
         '10 sea-breeze rooms', '["Beach Access","Open Terrace"]'::jsonb, '["/images/resort-hero.jpg"]'::jsonb,
         9500, 10, 'Karthikeyan P', '+91 98400 30044', 'coastal@southcraft.example.com',
         'verification', 'in_review', 'draft', FALSE
       )`,
      [owner3.rows[0].id, agg1.rows[0].id, agg2.rows[0].id]
    );

    const flagshipId = propFlagship.rows[0].id;
    const managedId = propManaged.rows[0].id;
    const partnerPubId = propPartnerPub.rows[0].id;

    // 8. Room Amenities & 4 Room Categories
    const amenitiesList = [
      ['King Architectural Bed', 'bed', 'comfort'],
      ['Private Balcony Terrace', 'sun', 'architecture'],
      ['Artisan Tea & Espresso Bar', 'coffee', 'dining'],
      ['High-Speed Fiber Wi-Fi', 'wifi', 'workspace'],
      ['Dedicated Work Desk', 'briefcase', 'workspace'],
      ['Rain Shower & Soaking Tub', 'bath', 'wellness'],
      ['Private Plunge Pool', 'waves', 'luxury'],
      ['Kitchenette & Living Lounge', 'home', 'longstay'],
      ['24/7 In-Room Dining', 'utensils', 'dining'],
      ['Smart Climate & Lighting', 'sliders', 'technology'],
    ] as const;

    const amenityIdMap = new Map<string, number>();
    for (const [name, icon, cat] of amenitiesList) {
      const res = await client.query(
        `INSERT INTO room_amenities (name, icon, category) VALUES ($1, $2, $3) RETURNING id`,
        [name, icon, cat]
      );
      amenityIdMap.set(name, res.rows[0].id);
    }

    const categoriesData = [
      [
        'luxury-rooms',
        'Sanctuary Luxury Room',
        'Luxury Rooms',
        'Warm timber louvers, travertine surfaces, and sunlit balconies overlooking the landscaped courtyard gardens.',
        9800,
        2,
        '1 King Bed or Twin Beds',
        480,
        'Configurable default check-in: 14:00 (early check-in subject to availability)',
        'Configurable default check-out: 11:00',
        ['/images/room-luxury.jpg'],
        ['King Architectural Bed', 'Private Balcony Terrace', 'Artisan Tea & Espresso Bar', 'High-Speed Fiber Wi-Fi', 'Rain Shower & Soaking Tub', 'Smart Climate & Lighting'],
      ],
      [
        'suites-villas',
        'Brindhavanam Pool Villa & Suite',
        'Suites & Villas',
        'Expansive indoor-outdoor sanctuary suites featuring private plunge terraces, teak detailing, and dedicated butler service.',
        18500,
        4,
        '1 Master King + Lounge Sofa Bed',
        920,
        'Configurable priority check-in: 13:00',
        'Configurable late check-out option: 12:00',
        ['/images/room-villa.jpg'],
        ['King Architectural Bed', 'Private Balcony Terrace', 'Private Plunge Pool', 'Rain Shower & Soaking Tub', '24/7 In-Room Dining', 'Smart Climate & Lighting'],
      ],
      [
        'long-stay-pavilion',
        'Extended Residence Pavilion',
        'Long Stay / Packages',
        'Designed for serene extended retreats and family sabbaticals with full living salon, kitchenette, and laundry privileges.',
        13200,
        4,
        '1 King Bed + 1 Queen Bedroom',
        780,
        'Configurable check-in: 14:00 with pre-arrival provisioning',
        'Configurable check-out: 11:00',
        ['/images/room-luxury.jpg'],
        ['King Architectural Bed', 'Kitchenette & Living Lounge', 'High-Speed Fiber Wi-Fi', 'Artisan Tea & Espresso Bar', '24/7 In-Room Dining'],
      ],
      [
        'corporate-stays',
        'Executive Corporate Studio',
        'Corporate Stays',
        'Quiet acoustic zoning, ergonomic workspace, high-speed fiber connectivity, and streamlined express check-in.',
        11000,
        2,
        '1 King Bed + Executive Study',
        540,
        'Configurable express check-in: 12:00 (subject to room readiness)',
        'Configurable check-out: 12:00',
        ['/images/room-luxury.jpg'],
        ['King Architectural Bed', 'Dedicated Work Desk', 'High-Speed Fiber Wi-Fi', 'Artisan Tea & Espresso Bar', '24/7 In-Room Dining', 'Smart Climate & Lighting'],
      ],
    ] as const;

    const catIdMap = new Map<string, number>();
    for (const [slug, name, tier, desc, rate, maxG, beds, sqft, inPol, outPol, imgs, ams] of categoriesData) {
      const res = await client.query(
        `INSERT INTO room_categories (slug, name, tier_group, description, base_rate, max_guests, bed_configuration, area_sqft, check_in_policy, check_out_policy, images)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
         RETURNING id`,
        [slug, name, tier, desc, rate, maxG, beds, sqft, inPol, outPol, JSON.stringify(imgs)]
      );
      const cid = res.rows[0].id;
      catIdMap.set(slug, cid);
      for (const am of ams) {
        await client.query(
          `INSERT INTO room_category_amenities (category_id, amenity_id) VALUES ($1, $2)`,
          [cid, amenityIdMap.get(am)]
        );
      }
    }

    // 9. Rooms across Flagship, Managed & Partner Properties (including 1 out_of_service room)
    const roomsData = [
      [flagshipId, 'luxury-rooms', '101', 'Garden Pavilion 101', 'First Floor', 1, 2, 9800, 'available', 'inspected', true],
      [flagshipId, 'luxury-rooms', '102', 'Garden Pavilion 102', 'First Floor', 1, 2, 9800, 'occupied', 'inspected', true],
      [flagshipId, 'luxury-rooms', '103', 'Teak Courtyard Room 103', 'First Floor', 2, 3, 10400, 'cleaning', 'needs_cleaning', true],
      [flagshipId, 'luxury-rooms', '104', 'Sunrise Balcony Room 104', 'First Floor', 1, 2, 10200, 'available', 'inspected', true],
      [flagshipId, 'corporate-stays', '201', 'Executive Horizon Studio 201', 'Second Floor', 1, 2, 11000, 'occupied', 'inspected', true],
      [flagshipId, 'corporate-stays', '202', 'Executive Horizon Studio 202', 'Second Floor', 1, 2, 11000, 'available', 'inspected', true],
      [flagshipId, 'corporate-stays', '203', 'Boardroom Wing Suite 203', 'Second Floor', 1, 2, 11800, 'out_of_service', 'sanitize_required', false],
      [flagshipId, 'long-stay-pavilion', '204', 'Extended Residence 204', 'Second Floor', 2, 4, 13200, 'available', 'inspected', true],
      [flagshipId, 'long-stay-pavilion', '205', 'Extended Residence 205', 'Second Floor', 2, 4, 13200, 'available', 'inspected', true],
      [flagshipId, 'suites-villas', 'V01', 'Sanctuary Plunge Villa V01', 'Villa Wing', 2, 4, 18500, 'occupied', 'inspected', true],
      [flagshipId, 'suites-villas', 'V02', 'Sanctuary Plunge Villa V02', 'Villa Wing', 2, 4, 18500, 'available', 'inspected', true],
      [flagshipId, 'suites-villas', 'V03', 'Presidential Lotus Villa V03', 'Villa Wing', 2, 4, 24000, 'available', 'inspected', true],
      [managedId, 'luxury-rooms', 'M01', 'Promenade Heritage Room M01', 'Courtyard', 1, 2, 9200, 'available', 'inspected', true],
      [managedId, 'suites-villas', 'M02', 'Promenade Courtyard Suite M02', 'Courtyard', 2, 3, 14500, 'available', 'inspected', true],
      [partnerPubId, 'suites-villas', 'P01', 'Misty Tea Ridge Villa P01', 'Ridge Top', 2, 4, 10800, 'available', 'inspected', true],
      [partnerPubId, 'luxury-rooms', 'P02', 'Planter Bungalow Suite P02', 'Ridge Top', 1, 2, 9400, 'available', 'inspected', true],
    ] as const;

    const roomIds: number[] = [];
    for (const [propId, catSlug, num, name, floor, beds, cap, rate, status, hygiene, bookable] of roomsData) {
      const catId = catIdMap.get(catSlug)!;
      const imgs = catSlug === 'suites-villas' ? ['/images/room-villa.jpg'] : propId === partnerPubId ? ['/images/partner-estate.jpg'] : ['/images/room-luxury.jpg'];
      const res = await client.query(
        `INSERT INTO rooms (property_id, category_id, room_number, room_name, floor_label, beds_count, guest_capacity, nightly_rate, description, images, status, hygiene_status, is_bookable)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, $13)
         RETURNING id`,
        [
          propId,
          catId,
          num,
          name,
          floor,
          beds,
          cap,
          rate,
          `${name} featuring Brindhavanam's warm architectural finishes and curated hospitality amenities.`,
          JSON.stringify(imgs),
          status,
          hygiene,
          bookable,
        ]
      );
      roomIds.push(res.rows[0].id);
    }

    // 10. Booking Channels (All 5 required channels)
    const channelsData = [
      ['website', 'Website', 'website'],
      ['ota', 'OTA (Online Travel Agency)', 'ota'],
      ['direct', 'Direct Booking', 'direct'],
      ['call_center', 'Call Center', 'call_center'],
      ['walk_in', 'Walk-in', 'walk_in'],
    ] as const;

    const channelMap = new Map<string, number>();
    for (const [code, name, type] of channelsData) {
      const res = await client.query(
        `INSERT INTO booking_channels (code, name, channel_type) VALUES ($1, $2, $3) RETURNING id`,
        [code, name, type]
      );
      channelMap.set(code, res.rows[0].id);
    }

    // 11. Reservations across relative current dates (using current month & prior month for live KPIs)
    const today = new Date();
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const addDays = (d: Date, n: number) => {
      const x = new Date(d);
      x.setDate(x.getDate() + n);
      return x;
    };

    const resSeeds = [
      // Past checked-out stays
      ['BRV-26101', guestIds[0], flagshipId, roomIds[0], 'website', fmt(addDays(today, -22)), fmt(addDays(today, -19)), 3, 2, 0, 9800, 'checked_out', 'paid', 'completed', 'Early tea service requested'],
      ['BRV-26102', guestIds[1], flagshipId, roomIds[9], 'ota', fmt(addDays(today, -18)), fmt(addDays(today, -15)), 3, 2, 1, 18500, 'checked_out', 'paid', 'completed', 'Airport sedan pickup'],
      ['BRV-26103', guestIds[4], flagshipId, roomIds[4], 'direct', fmt(addDays(today, -14)), fmt(addDays(today, -10)), 4, 1, 0, 11000, 'checked_out', 'paid', 'completed', 'Executive conference room access'],
      ['BRV-26104', guestIds[3], managedId, roomIds[13], 'call_center', fmt(addDays(today, -10)), fmt(addDays(today, -7)), 3, 2, 0, 14500, 'checked_out', 'paid', 'completed', 'Anniversary flower decor'],
      // Currently checked-in stays (overlapping today!)
      ['BRV-26105', guestIds[0], flagshipId, roomIds[1], 'website', fmt(addDays(today, -1)), fmt(addDays(today, 2)), 3, 2, 0, 9800, 'checked_in', 'deposit_coordinated', 'checked_in', 'Vegetarian dining preference'],
      ['BRV-26106', guestIds[4], flagshipId, roomIds[4], 'direct', fmt(addDays(today, -2)), fmt(addDays(today, 1)), 3, 1, 0, 11000, 'checked_in', 'paid', 'checked_in', 'Quiet room on second floor'],
      ['BRV-26107', guestIds[1], flagshipId, roomIds[9], 'walk_in', fmt(today), fmt(addDays(today, 3)), 3, 2, 1, 18500, 'checked_in', 'partially_paid', 'checked_in', 'Warm welcome platter'],
      // Upcoming confirmed & pending stays
      ['BRV-26108', guestIds[0], flagshipId, roomIds[10], 'website', fmt(addDays(today, 5)), fmt(addDays(today, 8)), 3, 2, 0, 18500, 'confirmed', 'deposit_coordinated', 'pre_arrival_ready', 'Sunset spa slot'],
      ['BRV-26109', guestIds[2], partnerPubId, roomIds[14], 'ota', fmt(addDays(today, 7)), fmt(addDays(today, 10)), 3, 2, 0, 10800, 'confirmed', 'unpaid', 'pending_pre_arrival', 'Tea estate tour'],
      ['BRV-26110', guestIds[3], flagshipId, roomIds[11], 'call_center', fmt(addDays(today, 12)), fmt(addDays(today, 14)), 2, 2, 0, 24000, 'pending', 'unpaid', 'pending_confirmation', 'Private candlelight dinner'],
      // Cancelled reservation (to verify cancellation tracking & exclusion from occupancy)
      ['BRV-26111', guestIds[2], flagshipId, roomIds[5], 'ota', fmt(addDays(today, 3)), fmt(addDays(today, 5)), 2, 1, 0, 11000, 'cancelled', 'unpaid', 'cancelled', 'Schedule shifted by guest'],
    ] as const;

    const reservationIds: number[] = [];
    for (const [ref, gId, pId, rId, chCode, ci, co, nights, ad, ch, rate, status, payStatus, preStatus, reqs] of resSeeds) {
      const total = nights * rate;
      const res = await client.query(
        `INSERT INTO reservations (
           booking_ref, guest_id, property_id, room_id, channel_id,
           check_in_date, check_out_date, nights, adults, children,
           nightly_rate_snapshot, total_amount, status, payment_status, pre_arrival_status,
           special_requests, created_by
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
         RETURNING id`,
        [
          ref, gId, pId, rId, channelMap.get(chCode),
          ci, co, nights, ad, ch, rate, total, status, payStatus, preStatus,
          reqs, userIdMap.get('frontoffice@brindhavanam.com'),
        ]
      );
      const rid = res.rows[0].id;
      reservationIds.push(rid);

      if (status !== 'cancelled') {
        const billNum = `BILL-${ref}`;
        const tax = Number((total * 0.12).toFixed(2));
        const grand = Number((total + tax).toFixed(2));
        const paid = payStatus === 'paid' ? grand : payStatus === 'partially_paid' ? Number((grand * 0.5).toFixed(2)) : 0;
        const bRes = await client.query(
          `INSERT INTO bills (bill_number, reservation_id, guest_id, room_charges, tax_amount, total_amount, paid_amount, status, line_items)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
           RETURNING id`,
          [
            billNum, rid, gId, total, tax, grand, paid,
            paid >= grand ? 'settled' : 'open',
            JSON.stringify([{ label: `${nights} nights room accommodation`, amount: total }]),
          ]
        );
        if (paid > 0) {
          await client.query(
            `INSERT INTO payments (bill_id, reservation_id, amount, payment_method, reference_note, recorded_by)
             VALUES ($1, $2, $3, 'coordinated_offline', $4, $5)`,
            [bRes.rows[0].id, rid, paid, `Recorded for ${ref}`, userIdMap.get('frontoffice@brindhavanam.com')]
          );
        }
      }
    }

    // 12. Food & Beverage Menus (All 4 categories)
    const menuItems = [
      ['Chettinad Heritage Thali', 'Multi-Cuisine Restaurant', 'Main Course', 'Slow-simmered regional curries, heirloom rice, appalam, and artisan chutneys.', 950, ['Signature', 'Vegetarian Available'], 25],
      ['Charred Malabar Sea Bass', 'Multi-Cuisine Restaurant', 'Main Course', 'Wild-caught sea bass roasted in banana leaf with coconut-turmeric emulsion.', 1450, ['Gluten Free', 'Coastal'], 25],
      ['Truffle Wild Mushroom Risotto', 'Multi-Cuisine Restaurant', 'Main Course', 'Carnaroli rice with Nilgiri forest mushrooms and aged parmesan.', 1250, ['Vegetarian'], 20],
      ['Single-Estate Filter Kaapi & Almond Biscotti', 'Café & Bar', 'Beverages', 'Freshly brass-brewed Chikmagalur coffee paired with warm house biscotti.', 380, ['Signature', 'Vegetarian'], 10],
      ['Botanical Citrus Spritz (Zero-Proof)', 'Café & Bar', 'Mocktails & Elixirs', 'Garden rosemary, blood orange, and sparkling mineral infusion.', 480, ['Vegan', 'Zero-Proof'], 8],
      ['Midnight Comfort Khichdi & Pickle Trio', 'In-Room Dining', '24/7 Comfort', 'Ghee-finished moong dal khichdi served hot in-room with spiced curd.', 680, ['Vegetarian', 'Comfort'], 18],
      ['Warm Brioche & Berry French Toast', 'In-Room Dining', 'Breakfast', 'Caramelized brioche with wildflower honey and whipped mascarpone.', 620, ['Vegetarian'], 15],
      ['Grand Brindhavanam Royal Banquet Feast (Per Guest)', 'Banquets & Catering', 'Banquet Package', 'Curated 5-course live-station wedding and corporate gala menu.', 2400, ['Customizable', 'Live Counters'], 60],
    ] as const;

    for (const [name, cat, course, desc, price, tags, prep] of menuItems) {
      await client.query(
        `INSERT INTO food_menus (property_id, name, category, course, description, price, dietary_tags, prep_minutes, image_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, '/images/dining-restaurant.jpg')`,
        [flagshipId, name, cat, course, desc, price, JSON.stringify(tags), prep]
      );
    }

    await client.query(
      `INSERT INTO food_orders (order_ref, reservation_id, guest_id, guest_name, order_type, dining_venue, room_number, scheduled_for, party_size, items, total_amount, special_notes, status)
       VALUES
       ('FB-401', $1, $2, 'Karthik Subramanian', 'room_service', 'In-Room Dining', '102', NOW() + INTERVAL '2 hours', 2, $3::jsonb, 1360, 'Mild spice please', 'preparing'),
       ('FB-402', $4, $5, 'Kavya Nair', 'table_reservation', 'Vana Multi-Cuisine Pavilion', NULL, NOW() + INTERVAL '4 hours', 3, '[]'::jsonb, 0, 'Garden terrace table preferred', 'confirmed')`,
      [
        reservationIds[4],
        guestIds[0],
        JSON.stringify([{ name: 'Midnight Comfort Khichdi & Pickle Trio', qty: 2, price: 680 }]),
        reservationIds[6],
        guestIds[1],
      ]
    );

    // 13. Events & Banquets (All 4 categories)
    const venuesData = [
      ['The Grand Mandapam Ballroom', 'Marriage Halls', 150, 650, 12000, 350000, 'per day', 'Pillarless grand ceremonial pavilion opening onto manicured lawn courts for weddings and milestone receptions.', ['Bridal Suite', 'Pre-Function Courtyard', 'Acoustically Tuned Hall', 'Valet Arrival Court']],
      ['Western Ghats Summit Hall', 'Conferences', 40, 220, 4200, 145000, 'per day', 'Executive convention hall equipped with dual 4K projection, simultaneous breakout salons, and coffee veranda.', ['Dual 4K Laser Projection', 'Conference Audio Array', 'Dedicated Hospitality Desk', 'Breakout Terraces']],
      ['The Teakwood Boardroom & Forum', 'Corporate Events', 12, 55, 1600, 65000, 'per day', 'Intimate leadership summit salon with natural daylight and private dining service.', ['Smart Collaboration Display', 'Ergonomic Seating', 'Private Espresso Bar']],
      ['Lotus Poolside Twilight Lawn', 'Social Gatherings', 30, 180, 6500, 110000, 'per evening', 'Open-air twilight deck framing the illuminated pool court for milestone dinners and acoustic soirées.', ['Poolside Lighting Rig', 'Live Grill Deck', 'Rain-Canopy Ready']],
    ] as const;

    const eventIds: number[] = [];
    for (const [vName, cat, minC, maxC, sqft, rate, unit, desc, ams] of venuesData) {
      const res = await client.query(
        `INSERT INTO events (property_id, venue_name, category, capacity_min, capacity_max, area_sqft, base_rate, pricing_unit, description, amenities, images)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11::jsonb)
         RETURNING id`,
        [flagshipId, vName, cat, minC, maxC, sqft, rate, unit, desc, JSON.stringify(ams), JSON.stringify(['/images/event-banquet.jpg'])]
      );
      eventIds.push(res.rows[0].id);
    }

    await client.query(
      `INSERT INTO event_bookings (enquiry_ref, event_id, guest_id, organizer_name, organizer_email, organizer_phone, event_type, event_date, expected_guests, requirements, quoted_amount, quotation_notes, status, handled_by)
       VALUES
       ('EVT-901', $1, $2, 'TechVantage Global Corp', 'traveldesk@techvantage.example.com', '+91 98400 20005', 'Annual Leadership Summit', CURRENT_DATE + INTERVAL '28 days', 140, 'Two-day conference + gala dinner + 15 executive rooms', 420000, 'Includes Summit Hall + AV + Gala Dinner quotation', 'quoted', $3),
       ('EVT-902', $4, NULL, 'Srinivasan Family', 'srinivasan.events@example.com', '+91 98400 55110', 'Wedding Reception', CURRENT_DATE + INTERVAL '45 days', 450, 'Full Mandapam + Lotus Lawn + custom South Indian feast', NULL, NULL, 'enquiry', NULL)`,
      [eventIds[1], guestIds[4], userIdMap.get('admin@brindhavanam.com'), eventIds[0]]
    );

    // 14. Leisure & Experiences (All 4 categories)
    const expData = [
      ['Sunset Infinity Pool & Cabana Reserve', 'Swimming Pool', 'Reserved poolside daybed sanctuary overlooking the Western Ghats silhouette with chilled botanical infusions.', 120, 1200, 16, 'Daily 06:30 – 21:00'],
      ['Prana Ayurvedic Abhyanga & Steam Ritual', 'Spa & Wellness', 'Holistic warm herbal oil therapy followed by eucalyptus steam and quiet courtyard tea.', 90, 4800, 4, 'Daily 09:00 – 20:00'],
      ['Twilight Archery, Lawn Tennis & Culinary Studio', 'Indoor / Outdoor Activities', 'Guided resort leisure circuits tailored for families and small groups.', 90, 1800, 12, '10:00 & 16:30 Sessions'],
      ['Western Ghats Dawn Birding & Organic Farm Walk', 'Local Experiences', 'Guided dawn walk with our resident naturalist through neighboring spice groves and birding trails.', 150, 2200, 10, 'Tue, Thu, Sat, Sun at 06:15'],
    ] as const;

    const expIds: number[] = [];
    for (const [title, cat, desc, dur, price, cap, sched] of expData) {
      const res = await client.query(
        `INSERT INTO experiences (property_id, title, category, description, duration_minutes, price, capacity_per_slot, schedule_info, images)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
         RETURNING id`,
        [flagshipId, title, cat, desc, dur, price, cap, sched, JSON.stringify(['/images/pool-spa.jpg'])]
      );
      expIds.push(res.rows[0].id);
    }

    await client.query(
      `INSERT INTO experience_bookings (booking_ref, experience_id, reservation_id, guest_id, guest_name, guest_email, scheduled_date, time_slot, participants, total_amount, status)
       VALUES
       ('EXP-701', $1, $2, $3, 'Karthik Subramanian', 'guest@brindhavanam.com', CURRENT_DATE + INTERVAL '1 day', '17:00', 2, 9600, 'confirmed'),
       ('EXP-702', $4, $5, $6, 'Kavya Nair', 'kavya.nair@example.com', CURRENT_DATE + INTERVAL '1 day', '06:15', 2, 4400, 'requested')`,
      [expIds[1], reservationIds[4], guestIds[0], expIds[3], reservationIds[6], guestIds[1]]
    );

    // 15. Packages & Partnerships (All 4 categories)
    const pkgData = [
      [
        'room-food-leisure-sanctuary',
        'The Sanctuary Complete Escape (Room + Dining + Spa)',
        'Seasonal Offers',
        '3-night immersive stay pairing a Luxury Room or Villa with daily chef breakfasts, one signature dinner, and an Ayurvedic spa ritual.',
        3,
        34500,
        'Brindhavanam Direct',
        [
          ['Room Accommodation', '3 Nights Luxury Courtyard Accommodation'],
          ['Food & Beverage', 'Daily Artisanal Breakfast + 1 Twilight Tasting Dinner'],
          ['Leisure & Experiences', '60-Min Couple Spa Ritual + Dawn Nature Walk'],
        ],
      ],
      [
        'executive-corporate-retreat',
        'Corporate Leadership & Executive Stay Package',
        'Corporate Tie-ups',
        'Streamlined corporate retreat package combining Executive Horizon Studios, boardroom access, working lunches, and airport transfers.',
        2,
        24800,
        'Corporate Partner Desk',
        [
          ['Room Accommodation', '2 Nights Executive Corporate Studio'],
          ['Events & Banquets', 'Half-Day Teakwood Boardroom Access'],
          ['Food & Beverage', 'Executive Breakfast & Working Lunch'],
          ['Ancillary Revenue', 'Chauffeured Airport Transfer'],
        ],
      ],
      [
        'western-ghats-heritage-tour',
        'Foothills to Nilgiris Dual-Property Tour Package',
        'Tour Packages',
        'Combine 2 nights at flagship Brindhavanam Sanctuary with 2 nights at our partner Misty Tea Ridge Villas in Coonoor.',
        4,
        46000,
        'Harishankar Estates Collective',
        [
          ['Room Accommodation', '2 Nights Flagship Sanctuary + 2 Nights Partner Coonoor Villa'],
          ['Ancillary Revenue', 'Inter-Property Scenic Chauffeur Transfer'],
          ['Leisure & Experiences', 'Guided Tea Plantation & Naturalist Trail'],
        ],
      ],
      [
        'travel-agent-alliance-collection',
        'Travel Trade Curated Family Collection',
        'Travel Agent Partnerships',
        'Configurable multi-room family itinerary prepared for accredited travel agencies and domestic tour partners.',
        3,
        42000,
        'Accredited Travel Agent Partners',
        [
          ['Room Accommodation', '3 Nights Extended Residence Pavilion'],
          ['Food & Beverage', 'All-Day Family Dining Credit'],
          ['Leisure & Experiences', 'Archery, Culinary Studio & Pool Cabana'],
        ],
      ],
    ] as const;

    for (const [slug, title, cat, desc, nights, price, partner, services] of pkgData) {
      const pRes = await client.query(
        `INSERT INTO packages (slug, title, category, description, duration_nights, price, partner_name, valid_from, valid_to, images)
         VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + INTERVAL '180 days', $8::jsonb)
         RETURNING id`,
        [slug, title, cat, desc, nights, price, partner, JSON.stringify(['/images/resort-hero.jpg'])]
      );
      for (const [pillarType, label] of services) {
        await client.query(
          `INSERT INTO package_services (package_id, pillar_type, service_label) VALUES ($1, $2, $3)`,
          [pRes.rows[0].id, pillarType, label]
        );
      }
    }

    // 16. Ancillary Services & Service Requests + Housekeeping & Maintenance
    const ancData = [
      ['Express Artisan Laundry & Steam Press', 'Laundry', 'housekeeping_maintenance', 'Same-day delicate garment care and eco-friendly linen pressing.', 650, 'per bag'],
      ['Chauffeured Hybrid SUV Airport Transfer', 'Transport', 'guest_experience', 'Private point-to-point airport or railway transfer with chilled towels.', 2800, 'per trip'],
      ['Brindhavanam Signature Linen & Botanical Hamper', 'Merchandise', 'guest_experience', 'Organic cotton robe, sandalwood bath oil, and single-estate tea tin.', 3400, 'per hamper'],
      ['Private Celebration Floral & Cake Styling', 'Other Guest Services', 'guest_experience', 'Curated in-room floral styling and custom celebration patisserie.', 2500, 'per setup'],
    ] as const;

    const ancIds: number[] = [];
    for (const [name, cat, deptCode, desc, price, unit] of ancData) {
      const res = await client.query(
        `INSERT INTO ancillary_services (name, category, department_id, description, price, pricing_unit)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [name, cat, deptIdMap.get(deptCode), desc, price, unit]
      );
      ancIds.push(res.rows[0].id);
    }

    await client.query(
      `INSERT INTO service_requests (request_ref, reservation_id, guest_id, ancillary_service_id, department_id, assigned_to, request_type, title, details, priority, charge_amount, status)
       VALUES
       ('SR-301', $1, $2, $3, $4, $5, 'transport', 'Airport Pickup — Flight 6E 514', 'Guest arriving at 18:30; placard required at Terminal 1', 'high', 2800, 'assigned'),
       ('SR-302', $6, $7, $8, $9, $10, 'ancillary', 'Express Steam Press for 3 Business Suits', 'Needed before 08:00 board meeting tomorrow', 'normal', 650, 'in_progress'),
       ('SR-303', $1, $2, NULL, $4, $5, 'special_request', 'Extra Hypoallergenic Pillows', 'Deliver two extra pillows to Garden Pavilion 102', 'normal', 0, 'completed')`,
      [
        reservationIds[4], guestIds[0], ancIds[1], deptIdMap.get('guest_experience'), userIdMap.get('concierge@brindhavanam.com'),
        reservationIds[5], guestIds[4], ancIds[0], deptIdMap.get('housekeeping_maintenance'), userIdMap.get('housekeeping@brindhavanam.com'),
      ]
    );

    await client.query(
      `INSERT INTO housekeeping_tasks (room_id, assigned_to, task_type, hygiene_score, status, notes)
       VALUES
       ($1, $2, 'turnover_clean', NULL, 'in_progress', 'Checkout turnover in progress for Teak Courtyard Room 103'),
       ($3, $2, 'inspection', 98, 'verified', 'Pre-arrival VIP hygiene audit passed'),
       ($4, $2, 'deep_sanitization', 88, 'pending', 'Awaiting maintenance sign-off for Room 203')`,
      [roomIds[2], userIdMap.get('housekeeping@brindhavanam.com'), roomIds[0], roomIds[6]]
    );

    await client.query(
      `INSERT INTO maintenance_requests (property_id, room_id, reported_by, assigned_to, issue_title, description, priority, puts_room_out_of_service, status)
       VALUES
       ($1, $2, $3, $3, 'Chilled Water Valve Replacement in HVAC Fan Coil', 'Room 203 placed Out of Service until coil valve replacement and acoustic check complete.', 'high', TRUE, 'in_progress')`,
      [flagshipId, roomIds[6], userIdMap.get('housekeeping@brindhavanam.com')]
    );

    // 17. Feedback & Reviews (Clearly seeded evaluation entries linked to completed stays)
    const fbSeeds = [
      [reservationIds[0], guestIds[0], flagshipId, 'Karthik Subramanian', 5, 5, 5, 5, 5, 'Serene Courtyard Architecture & Warm Team', 'Illustrative sample feedback: The transition from open botanical courtyards into quiet timber rooms created a restorative stay.', false, 'none', 'approved'],
      [reservationIds[1], guestIds[1], flagshipId, 'Kavya Nair', 5, 5, 5, 4, 5, 'Memorable Plunge Villa & Ayurvedic Spa', 'Illustrative sample feedback: Thoughtful pre-arrival coordination and calming poolside twilight atmosphere.', false, 'none', 'approved'],
      [reservationIds[2], guestIds[4], flagshipId, 'TechVantage Travel Desk', 4, 5, 5, 4, 4, 'Seamless Corporate Stay & Quiet Study', 'Illustrative sample feedback: Reliable fiber Wi-Fi and prompt express laundry turnaround for our leadership team.', false, 'none', 'approved'],
      [reservationIds[3], guestIds[3], managedId, 'Deepika & Siddharth Rao', 5, 5, 5, 5, 5, 'Thoughtful Anniversary Touches', 'Illustrative sample feedback: Warm hospitality from arrival through checkout at the Heritage Courtyard.', false, 'none', 'approved'],
    ] as const;

    for (const [resId, gId, pId, name, oR, hR, cR, dR, vR, title, comment, isComp, compStatus, modStatus] of fbSeeds) {
      const fRes = await client.query(
        `INSERT INTO feedback (reservation_id, guest_id, property_id, guest_name, overall_rating, hospitality_rating, cleanliness_rating, dining_rating, value_rating, title, comment, is_complaint, complaint_status, is_eligible_stay, moderation_status, follow_up_sent)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, TRUE, $14, TRUE)
         RETURNING id`,
        [resId, gId, pId, name, oR, hR, cR, dR, vR, title, comment, isComp, compStatus, modStatus]
      );
      await client.query(
        `INSERT INTO reviews (feedback_id, property_id, source_channel, author_name, rating, headline, body, published)
         VALUES ($1, $2, 'Brindhavanam Guest Portal (Sample Evaluation)', $3, $4, $5, $6, TRUE)`,
        [fRes.rows[0].id, pId, name, oR, title, comment]
      );
    }

    // 18. Suppliers, Vendors, Leads & Marketing Campaigns
    await client.query(
      `INSERT INTO suppliers (name, category, contact_person, email, phone, address)
       VALUES
       ('Nilgiri Organic Farms Co-op', 'Fresh Produce & Estate Coffee', 'Subramani V', 'supply@nilgiriorganics.example.com', '+91 98400 77001', 'Kotagiri Road'),
       ('Kanchi Loom Linen Guild', 'Luxury Bed & Bath Linens', 'Padma Narayanan', 'orders@kanchiloom.example.com', '+91 98400 77002', 'Kanchipuram')`
    );
    await client.query(
      `INSERT INTO vendors (name, service_type, contact_person, email, phone, contract_notes)
       VALUES
       ('Western Ghats Solar & HVAC Engineering', 'MEP & Preventive Maintenance', 'Aravind Raj', 'service@wgengineering.example.com', '+91 98400 88001', 'Quarterly preventive chiller & solar array checks'),
       ('Vastra Botanical Spa Formulations', 'Ayurvedic Oils & Amenities', 'Dr. Nithya Menon', 'care@vastrabotanicals.example.com', '+91 98400 88002', 'Cold-pressed botanical amenity supply')`
    );

    await client.query(
      `INSERT INTO leads (lead_type, full_name, email, phone, source, subject, message, status, assigned_to)
       VALUES
       ('corporate_tie_up', 'Anirudh Sharma — Horizon FinTech', 'anirudh@horizonfintech.example.com', '+91 98400 66101', 'Website', 'Quarterly Executive Offsite (40 Rooms)', 'Seeking recurring quarterly corporate rate agreement and conference hall.', 'qualified', $1),
       ('partner_property_lead', 'Vasanthakumar Estates', 'vasanth@estates.example.com', '+91 98400 66102', 'Referral Network', '12-Villa Coffee Estate in Sakleshpur', 'Interested in joining the Brindhavanam Partner Network.', 'new', $1)`,
      [userIdMap.get('marketing@brindhavanam.com')]
    );

    await client.query(
      `INSERT INTO marketing_campaigns (name, channel, banner_title, banner_subtitle, promo_code, budget, leads_count, status, start_date, end_date)
       VALUES
       ('From Blueprint to Paradise — Monsoon Sanctuary Offer', 'Website', 'Complimentary Evening Wellness Ritual on 3+ Night Stays', 'Book direct through Brindhavanam for personalized pre-arrival curation.', 'SANCTUARY3', 180000, 42, 'active', CURRENT_DATE - INTERVAL '20 days', CURRENT_DATE + INTERVAL '60 days'),
       ('South India Corporate Leadership Retreats', 'Digital Ads', 'Curated Offsites Surrounded by Nature', 'Turnkey summit venues paired with executive suites.', 'CORPSUMMIT', 240000, 19, 'active', CURRENT_DATE - INTERVAL '10 days', CURRENT_DATE + INTERVAL '90 days')`
    );

    // 19. Financial Records across all 6 Revenue Pillars & Expense Categories (3-month span)
    const revEntries = [
      // Prior month - 2
      ['room_accommodation', flagshipId, 'Monthly Room Accommodation Settlement', 940000, fmt(addDays(today, -65))],
      ['food_beverage', flagshipId, 'Restaurant, Cafe & In-Room Dining Sales', 310000, fmt(addDays(today, -64))],
      ['events_banquets', flagshipId, 'Corporate Forum & Social Banquets', 240000, fmt(addDays(today, -62))],
      ['leisure_experiences', flagshipId, 'Spa Rituals & Nature Experiences', 95000, fmt(addDays(today, -60))],
      ['packages_partnerships', flagshipId, 'Curated Package Collections', 180000, fmt(addDays(today, -58))],
      ['ancillary', flagshipId, 'Transport, Laundry & Boutique Hamper Revenue', 62000, fmt(addDays(today, -56))],
      // Prior month - 1
      ['room_accommodation', flagshipId, 'Room Accommodation Revenue', 1085000, fmt(addDays(today, -35))],
      ['food_beverage', flagshipId, 'Multi-Cuisine Dining & Banquet Catering', 345000, fmt(addDays(today, -33))],
      ['events_banquets', flagshipId, 'Mandapam Reception & Conference Hire', 380000, fmt(addDays(today, -32))],
      ['leisure_experiences', flagshipId, 'Pool Cabanas & Ayurvedic Spa', 112000, fmt(addDays(today, -30))],
      ['packages_partnerships', managedId, 'Dual-Property Tour & Corporate Tie-Ups', 215000, fmt(addDays(today, -28))],
      ['ancillary', flagshipId, 'Airport Fleet & Guest Services', 74000, fmt(addDays(today, -27))],
      // Current month (matches recent stays + operations)
      ['room_accommodation', flagshipId, 'Current Period Room Folio Revenue', 694500, fmt(addDays(today, -12))],
      ['room_accommodation', managedId, 'Heritage Courtyard Room Revenue', 184000, fmt(addDays(today, -8))],
      ['food_beverage', flagshipId, 'Current Period Restaurant & Room Service', 298000, fmt(addDays(today, -6))],
      ['events_banquets', flagshipId, 'Confirmed Event & Banquet Deposits', 315000, fmt(addDays(today, -5))],
      ['leisure_experiences', flagshipId, 'Spa, Pool & Guided Trail Bookings', 98400, fmt(addDays(today, -3))],
      ['packages_partnerships', flagshipId, 'Sanctuary & Corporate Package Bookings', 196000, fmt(addDays(today, -2))],
      ['ancillary', flagshipId, 'Chauffeured Transport, Laundry & Merchandise', 68450, fmt(addDays(today, -1))],
    ] as const;

    for (const [pillar, propId, desc, amt, recDate] of revEntries) {
      await client.query(
        `INSERT INTO revenue_records (pillar, property_id, description, amount, recorded_date, recorded_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [pillar, propId, desc, amt, recDate, userIdMap.get('finance@brindhavanam.com')]
      );
    }

    const expEntries = [
      // Month -2
      ['operating', 'Operations', flagshipId, 'Utilities, F&B Raw Material, Housekeeping Supplies', 445000, fmt(addDays(today, -63))],
      ['operating', 'Payroll', flagshipId, 'Hospitality Staff, Chefs & Front Office Payroll', 480000, fmt(addDays(today, -62))],
      ['operating', 'Marketing', flagshipId, 'Digital Campaigns & Travel Partner Outreach', 110000, fmt(addDays(today, -61))],
      ['operating', 'Administration', flagshipId, 'Software, Insurance & Compliance Administration', 125000, fmt(addDays(today, -60))],
      ['depreciation', 'Depreciation', flagshipId, 'Monthly Property & Equipment Depreciation', 145000, fmt(addDays(today, -59))],
      ['financing', 'Financing Costs', flagshipId, 'Term Facility Interest Servicing', 92000, fmt(addDays(today, -58))],
      // Month -1
      ['operating', 'Operations', flagshipId, 'F&B Provisions, Energy & Preventive Maintenance', 490000, fmt(addDays(today, -34))],
      ['operating', 'Payroll', flagshipId, 'Resort & Operations Team Payroll', 495000, fmt(addDays(today, -33))],
      ['operating', 'Marketing', flagshipId, 'Brand Storytelling & Seasonal Offers', 135000, fmt(addDays(today, -31))],
      ['operating', 'Administration', flagshipId, 'Administrative & Partner Governance', 130000, fmt(addDays(today, -29))],
      ['depreciation', 'Depreciation', flagshipId, 'Monthly Property & Equipment Depreciation', 145000, fmt(addDays(today, -28))],
      ['financing', 'Financing Costs', flagshipId, 'Term Facility Interest Servicing', 90000, fmt(addDays(today, -26))],
      // Current month
      ['operating', 'Operations', flagshipId, 'Current Period Culinary, Energy & Room Care Costs', 415000, fmt(addDays(today, -10))],
      ['operating', 'Payroll', flagshipId, 'Current Period Departmental Salaries', 495000, fmt(addDays(today, -7))],
      ['operating', 'Marketing', flagshipId, 'Monsoon Sanctuary Campaign & Direct Channel Ads', 118000, fmt(addDays(today, -5))],
      ['operating', 'Administration', flagshipId, 'General Administration & Compliance', 115000, fmt(addDays(today, -3))],
      ['depreciation', 'Depreciation', flagshipId, 'Current Period Asset Depreciation Allocation', 145000, fmt(addDays(today, -2))],
      ['financing', 'Financing Costs', flagshipId, 'Current Period Debt Service Interest', 88000, fmt(addDays(today, -1))],
    ] as const;

    for (const [group, cat, propId, desc, amt, recDate] of expEntries) {
      await client.query(
        `INSERT INTO expenses (cost_group, category, property_id, description, amount, recorded_date, recorded_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [group, cat, propId, desc, amt, recDate, userIdMap.get('finance@brindhavanam.com')]
      );
    }

    await client.query(
      `INSERT INTO notifications (user_id, title, message, category)
       VALUES
       ($1, 'Partner Property Pending Approval', 'Yercaud Cedar Canopy Retreat (PART-102) has completed verification and awaits Management Approval.', 'partners'),
       ($2, 'Welcome to Brindhavanam', 'Your upcoming Sanctuary Plunge Villa reservation BRV-26108 is ready for pre-arrival preferences.', 'reservation')`,
      [userIdMap.get('admin@brindhavanam.com'), userIdMap.get('guest@brindhavanam.com')]
    );
  });

  await seedMembershipEcosystem();
  console.log('Brindhavanam PostgreSQL seed completed.');
}

if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

