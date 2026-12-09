-- Brindhavanam Hotel & Resort — Complete PostgreSQL Schema
-- Covers: RBAC, Properties & Partner Aggregation, 6 Revenue Pillars,
-- 7-Stage Guest Journey, 8 Operational Departments, Financial Model, KPIs & Audit Trails.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ROLES, USERS & DEPARTMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  stakeholder_group VARCHAR(50) NOT NULL CHECK (
    stakeholder_group IN ('guests', 'employees', 'investors', 'suppliers', 'community', 'government', 'partners')
  ),
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(40),
  role_id INTEGER NOT NULL REFERENCES roles(id),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  responsibilities TEXT NOT NULL,
  head_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employees (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  department_id INTEGER NOT NULL REFERENCES departments(id),
  employee_code VARCHAR(40) UNIQUE NOT NULL,
  job_title VARCHAR(120) NOT NULL,
  responsibilities TEXT,
  shift_schedule VARCHAR(100),
  employment_status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (employment_status IN ('active', 'on_leave', 'inactive')),
  hired_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. CONFIGURABLE BUSINESS SETTINGS (No hardcoded assumptions)
-- ============================================================================

CREATE TABLE IF NOT EXISTS business_settings (
  key VARCHAR(100) PRIMARY KEY,
  value JSONB NOT NULL,
  category VARCHAR(60) NOT NULL,
  description TEXT NOT NULL,
  is_configurable_assumption BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. GUESTS & LOYALTY (Stage 1-7 Guest Journey)
-- ============================================================================

CREATE TABLE IF NOT EXISTS guests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(40),
  city VARCHAR(100),
  country VARCHAR(100),
  id_document_type VARCHAR(50),
  id_document_ref VARCHAR(100),
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  loyalty_tier VARCHAR(40) NOT NULL DEFAULT 'Explorer' CHECK (loyalty_tier IN ('Explorer', 'Silver', 'Gold', 'Platinum')),
  loyalty_points INTEGER NOT NULL DEFAULT 0,
  referral_code VARCHAR(32) UNIQUE NOT NULL,
  referred_by_guest_id INTEGER REFERENCES guests(id) ON DELETE SET NULL,
  completed_stays_count INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 4. PROPERTY AGGREGATION & PARTNER NETWORK (Part 5)
-- ============================================================================

CREATE TABLE IF NOT EXISTS property_owners (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  owner_name VARCHAR(150) NOT NULL,
  company_name VARCHAR(150),
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  address TEXT,
  kyc_status VARCHAR(40) NOT NULL DEFAULT 'pending' CHECK (kyc_status IN ('pending', 'verified', 'rejected')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS aggregators (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  name VARCHAR(150) NOT NULL,
  partner_type VARCHAR(50) NOT NULL CHECK (partner_type IN ('aggregator', 'social_builder', 'operator', 'travel_partner')),
  region VARCHAR(120),
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(40),
  properties_sourced_count INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS properties (
  id SERIAL PRIMARY KEY,
  property_code VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(180) NOT NULL,
  ownership_type VARCHAR(40) NOT NULL CHECK (
    ownership_type IN ('brindhavanam_owned', 'brindhavanam_managed', 'partner_aggregated')
  ),
  owner_id INTEGER REFERENCES property_owners(id) ON DELETE SET NULL,
  aggregator_id INTEGER REFERENCES aggregators(id) ON DELETE SET NULL,
  category VARCHAR(80) NOT NULL,
  destination VARCHAR(120) NOT NULL,
  location_address TEXT NOT NULL,
  description TEXT NOT NULL,
  accommodation_summary TEXT,
  facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  base_nightly_rate NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_units INTEGER NOT NULL DEFAULT 1,
  owner_contact_name VARCHAR(150),
  owner_contact_phone VARCHAR(40),
  owner_contact_email VARCHAR(255),
  onboarding_stage VARCHAR(40) NOT NULL DEFAULT 'lead' CHECK (
    onboarding_stage IN (
      'lead',
      'owner_contacted',
      'info_collected',
      'verification',
      'inventory_added',
      'management_approval',
      'published',
      'rejected'
    )
  ),
  verification_status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'in_review', 'verified', 'rejected')
  ),
  listing_status VARCHAR(30) NOT NULL DEFAULT 'draft' CHECK (
    listing_status IN ('draft', 'pending_approval', 'published', 'paused', 'rejected')
  ),
  is_flagship BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 5. PILLAR 1: ROOM ACCOMMODATION & INVENTORY
-- ============================================================================

CREATE TABLE IF NOT EXISTS room_categories (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(80) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  tier_group VARCHAR(60) NOT NULL CHECK (
    tier_group IN ('Luxury Rooms', 'Suites & Villas', 'Long Stay / Packages', 'Corporate Stays')
  ),
  description TEXT NOT NULL,
  base_rate NUMERIC(12, 2) NOT NULL,
  max_guests INTEGER NOT NULL DEFAULT 2,
  bed_configuration VARCHAR(100) NOT NULL,
  area_sqft INTEGER,
  check_in_policy TEXT NOT NULL,
  check_out_policy TEXT NOT NULL,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS room_amenities (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  icon VARCHAR(60),
  category VARCHAR(60) NOT NULL DEFAULT 'comfort'
);

CREATE TABLE IF NOT EXISTS room_category_amenities (
  category_id INTEGER NOT NULL REFERENCES room_categories(id) ON DELETE CASCADE,
  amenity_id INTEGER NOT NULL REFERENCES room_amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (category_id, amenity_id)
);

CREATE TABLE IF NOT EXISTS rooms (
  id SERIAL PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  category_id INTEGER NOT NULL REFERENCES room_categories(id),
  room_number VARCHAR(30) NOT NULL,
  room_name VARCHAR(140) NOT NULL,
  floor_label VARCHAR(40) NOT NULL DEFAULT 'Ground',
  beds_count INTEGER NOT NULL DEFAULT 1,
  guest_capacity INTEGER NOT NULL DEFAULT 2,
  nightly_rate NUMERIC(12, 2) NOT NULL,
  description TEXT,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(30) NOT NULL DEFAULT 'available' CHECK (
    status IN ('available', 'occupied', 'cleaning', 'maintenance', 'out_of_service')
  ),
  hygiene_status VARCHAR(30) NOT NULL DEFAULT 'inspected' CHECK (
    hygiene_status IN ('inspected', 'needs_cleaning', 'in_progress', 'sanitize_required')
  ),
  is_bookable BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (property_id, room_number)
);

CREATE TABLE IF NOT EXISTS room_availability (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  date_from DATE NOT NULL,
  date_to DATE NOT NULL,
  status VARCHAR(30) NOT NULL CHECK (status IN ('blocked', 'maintenance', 'seasonal_hold', 'available_override')),
  override_rate NUMERIC(12, 2),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 6. BOOKING CHANNELS, RESERVATIONS, BILLS & PAYMENTS (Stages 2-5 + Dept 4.2 & 4.3)
-- ============================================================================

CREATE TABLE IF NOT EXISTS booking_channels (
  id SERIAL PRIMARY KEY,
  code VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  channel_type VARCHAR(40) NOT NULL CHECK (channel_type IN ('website', 'ota', 'direct', 'call_center', 'walk_in'))
);

CREATE TABLE IF NOT EXISTS reservations (
  id SERIAL PRIMARY KEY,
  booking_ref VARCHAR(40) UNIQUE NOT NULL,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  property_id INTEGER NOT NULL REFERENCES properties(id),
  room_id INTEGER NOT NULL REFERENCES rooms(id),
  channel_id INTEGER NOT NULL REFERENCES booking_channels(id),
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  nights INTEGER NOT NULL CHECK (nights > 0),
  adults INTEGER NOT NULL DEFAULT 1 CHECK (adults > 0),
  children INTEGER NOT NULL DEFAULT 0 CHECK (children >= 0),
  nightly_rate_snapshot NUMERIC(12, 2) NOT NULL,
  total_amount NUMERIC(12, 2) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled')
  ),
  payment_status VARCHAR(30) NOT NULL DEFAULT 'unpaid' CHECK (
    payment_status IN ('unpaid', 'deposit_coordinated', 'partially_paid', 'paid', 'refunded')
  ),
  pre_arrival_status VARCHAR(40) NOT NULL DEFAULT 'pending_confirmation',
  special_requests TEXT,
  pre_arrival_notes TEXT,
  arrival_eta VARCHAR(60),
  cancellation_reason TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  checked_in_at TIMESTAMPTZ,
  checked_out_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (check_out_date > check_in_date)
);

CREATE INDEX IF NOT EXISTS idx_reservations_dates ON reservations (room_id, check_in_date, check_out_date, status);
CREATE INDEX IF NOT EXISTS idx_reservations_guest ON reservations (guest_id);

CREATE TABLE IF NOT EXISTS bills (
  id SERIAL PRIMARY KEY,
  bill_number VARCHAR(40) UNIQUE NOT NULL,
  reservation_id INTEGER NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  guest_id INTEGER NOT NULL REFERENCES guests(id),
  room_charges NUMERIC(12, 2) NOT NULL DEFAULT 0,
  fb_charges NUMERIC(12, 2) NOT NULL DEFAULT 0,
  event_charges NUMERIC(12, 2) NOT NULL DEFAULT 0,
  leisure_charges NUMERIC(12, 2) NOT NULL DEFAULT 0,
  ancillary_charges NUMERIC(12, 2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'settled', 'void')),
  line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  bill_id INTEGER REFERENCES bills(id) ON DELETE SET NULL,
  reservation_id INTEGER NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method VARCHAR(50) NOT NULL CHECK (
    payment_method IN ('cash', 'bank_transfer', 'card_terminal', 'corporate_invoice', 'coordinated_offline')
  ),
  reference_note VARCHAR(120),
  status VARCHAR(30) NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded', 'verified', 'refunded')),
  recorded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 7. PILLAR 2: FOOD & BEVERAGE
-- ============================================================================

CREATE TABLE IF NOT EXISTS food_menus (
  id SERIAL PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  name VARCHAR(140) NOT NULL,
  category VARCHAR(60) NOT NULL CHECK (
    category IN ('Multi-Cuisine Restaurant', 'Café & Bar', 'In-Room Dining', 'Banquets & Catering')
  ),
  course VARCHAR(60) NOT NULL DEFAULT 'Main Course',
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  dietary_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  prep_minutes INTEGER NOT NULL DEFAULT 20,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS food_orders (
  id SERIAL PRIMARY KEY,
  order_ref VARCHAR(40) UNIQUE NOT NULL,
  reservation_id INTEGER REFERENCES reservations(id) ON DELETE SET NULL,
  guest_id INTEGER REFERENCES guests(id) ON DELETE SET NULL,
  guest_name VARCHAR(140) NOT NULL,
  order_type VARCHAR(40) NOT NULL CHECK (
    order_type IN ('table_reservation', 'room_service', 'banquet_catering_enquiry')
  ),
  dining_venue VARCHAR(80),
  room_number VARCHAR(30),
  scheduled_for TIMESTAMPTZ,
  party_size INTEGER DEFAULT 2,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  special_notes TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'preparing', 'served', 'cancelled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 8. PILLAR 3: EVENTS & BANQUETS
-- ============================================================================

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  venue_name VARCHAR(150) NOT NULL,
  category VARCHAR(60) NOT NULL CHECK (
    category IN ('Marriage Halls', 'Conferences', 'Corporate Events', 'Social Gatherings')
  ),
  capacity_min INTEGER NOT NULL DEFAULT 20,
  capacity_max INTEGER NOT NULL,
  area_sqft INTEGER,
  base_rate NUMERIC(12, 2) NOT NULL,
  pricing_unit VARCHAR(40) NOT NULL DEFAULT 'per day',
  description TEXT NOT NULL,
  amenities JSONB NOT NULL DEFAULT '[]'::jsonb,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_bookings (
  id SERIAL PRIMARY KEY,
  enquiry_ref VARCHAR(40) UNIQUE NOT NULL,
  event_id INTEGER NOT NULL REFERENCES events(id),
  guest_id INTEGER REFERENCES guests(id) ON DELETE SET NULL,
  organizer_name VARCHAR(150) NOT NULL,
  organizer_email VARCHAR(255) NOT NULL,
  organizer_phone VARCHAR(40) NOT NULL,
  event_type VARCHAR(80) NOT NULL,
  event_date DATE NOT NULL,
  expected_guests INTEGER NOT NULL,
  requirements TEXT,
  quoted_amount NUMERIC(12, 2),
  quotation_notes TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'enquiry' CHECK (
    status IN ('enquiry', 'reviewing', 'quoted', 'confirmed', 'completed', 'cancelled')
  ),
  handled_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 9. PILLAR 4: LEISURE & EXPERIENCES
-- ============================================================================

CREATE TABLE IF NOT EXISTS experiences (
  id SERIAL PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(60) NOT NULL CHECK (
    category IN ('Swimming Pool', 'Spa & Wellness', 'Indoor / Outdoor Activities', 'Local Experiences')
  ),
  description TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  capacity_per_slot INTEGER NOT NULL DEFAULT 10,
  schedule_info VARCHAR(120),
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS experience_bookings (
  id SERIAL PRIMARY KEY,
  booking_ref VARCHAR(40) UNIQUE NOT NULL,
  experience_id INTEGER NOT NULL REFERENCES experiences(id),
  reservation_id INTEGER REFERENCES reservations(id) ON DELETE SET NULL,
  guest_id INTEGER REFERENCES guests(id) ON DELETE SET NULL,
  guest_name VARCHAR(140) NOT NULL,
  guest_email VARCHAR(255),
  scheduled_date DATE NOT NULL,
  time_slot VARCHAR(40) NOT NULL,
  participants INTEGER NOT NULL DEFAULT 1,
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'requested' CHECK (
    status IN ('requested', 'confirmed', 'participated', 'cancelled')
  ),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 10. PILLAR 5: PACKAGES & PARTNERSHIPS
-- ============================================================================

CREATE TABLE IF NOT EXISTS packages (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(100) UNIQUE NOT NULL,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(60) NOT NULL CHECK (
    category IN ('Tour Packages', 'Corporate Tie-ups', 'Travel Agent Partnerships', 'Seasonal Offers')
  ),
  description TEXT NOT NULL,
  duration_nights INTEGER NOT NULL DEFAULT 2,
  price NUMERIC(12, 2) NOT NULL,
  partner_name VARCHAR(150),
  valid_from DATE,
  valid_to DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS package_services (
  id SERIAL PRIMARY KEY,
  package_id INTEGER NOT NULL REFERENCES packages(id) ON DELETE CASCADE,
  pillar_type VARCHAR(50) NOT NULL,
  service_label VARCHAR(160) NOT NULL
);

CREATE TABLE IF NOT EXISTS package_enquiries (
  id SERIAL PRIMARY KEY,
  package_id INTEGER NOT NULL REFERENCES packages(id),
  guest_id INTEGER REFERENCES guests(id) ON DELETE SET NULL,
  contact_name VARCHAR(140) NOT NULL,
  contact_email VARCHAR(255) NOT NULL,
  contact_phone VARCHAR(40),
  preferred_start_date DATE,
  guests_count INTEGER DEFAULT 2,
  organization_name VARCHAR(150),
  notes TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'quoted', 'converted', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 11. PILLAR 6: ANCILLARY SERVICES & GUEST REQUESTS (Dept 4.4 & 4.6)
-- ============================================================================

CREATE TABLE IF NOT EXISTS ancillary_services (
  id SERIAL PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  category VARCHAR(60) NOT NULL CHECK (
    category IN ('Laundry', 'Transport', 'Merchandise', 'Other Guest Services')
  ),
  department_id INTEGER REFERENCES departments(id),
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  pricing_unit VARCHAR(50) NOT NULL DEFAULT 'per request',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_requests (
  id SERIAL PRIMARY KEY,
  request_ref VARCHAR(40) UNIQUE NOT NULL,
  reservation_id INTEGER REFERENCES reservations(id) ON DELETE SET NULL,
  guest_id INTEGER REFERENCES guests(id) ON DELETE SET NULL,
  ancillary_service_id INTEGER REFERENCES ancillary_services(id) ON DELETE SET NULL,
  department_id INTEGER REFERENCES departments(id),
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  request_type VARCHAR(50) NOT NULL CHECK (
    request_type IN ('ancillary', 'concierge', 'transport', 'special_request', 'complaint', 'room_assistance')
  ),
  title VARCHAR(180) NOT NULL,
  details TEXT,
  priority VARCHAR(20) NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  charge_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'open' CHECK (
    status IN ('open', 'assigned', 'in_progress', 'completed', 'cancelled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS housekeeping_tasks (
  id SERIAL PRIMARY KEY,
  room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  task_type VARCHAR(50) NOT NULL CHECK (
    task_type IN ('turnover_clean', 'daily_refresh', 'deep_sanitization', 'inspection')
  ),
  hygiene_score INTEGER CHECK (hygiene_score BETWEEN 1 AND 100),
  status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'in_progress', 'completed', 'verified')
  ),
  scheduled_for TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS maintenance_requests (
  id SERIAL PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
  reported_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  issue_title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),
  puts_room_out_of_service BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(30) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- ============================================================================
-- 12. FEEDBACK, REVIEWS & GROWTH LOOP (Stage 6-7 + Dept 4.7)
-- ============================================================================

CREATE TABLE IF NOT EXISTS feedback (
  id SERIAL PRIMARY KEY,
  reservation_id INTEGER REFERENCES reservations(id) ON DELETE SET NULL,
  guest_id INTEGER REFERENCES guests(id) ON DELETE SET NULL,
  property_id INTEGER REFERENCES properties(id) ON DELETE SET NULL,
  guest_name VARCHAR(140) NOT NULL,
  overall_rating INTEGER NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
  hospitality_rating INTEGER CHECK (hospitality_rating BETWEEN 1 AND 5),
  cleanliness_rating INTEGER CHECK (cleanliness_rating BETWEEN 1 AND 5),
  dining_rating INTEGER CHECK (dining_rating BETWEEN 1 AND 5),
  value_rating INTEGER CHECK (value_rating BETWEEN 1 AND 5),
  title VARCHAR(180),
  comment TEXT NOT NULL,
  is_complaint BOOLEAN NOT NULL DEFAULT FALSE,
  complaint_status VARCHAR(30) DEFAULT 'none' CHECK (
    complaint_status IN ('none', 'open', 'investigating', 'resolved')
  ),
  is_eligible_stay BOOLEAN NOT NULL DEFAULT TRUE,
  moderation_status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    moderation_status IN ('pending', 'approved', 'hidden')
  ),
  management_response TEXT,
  follow_up_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  feedback_id INTEGER UNIQUE REFERENCES feedback(id) ON DELETE CASCADE,
  property_id INTEGER REFERENCES properties(id) ON DELETE CASCADE,
  source_channel VARCHAR(50) NOT NULL DEFAULT 'Brindhavanam Guest Portal',
  author_name VARCHAR(140) NOT NULL,
  rating NUMERIC(3, 2) NOT NULL CHECK (rating BETWEEN 1 AND 5),
  headline VARCHAR(180),
  body TEXT NOT NULL,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 13. SUPPLIERS, VENDORS, LEADS & MARKETING (Part 4.1 & Part 8)
-- ============================================================================

CREATE TABLE IF NOT EXISTS suppliers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  contact_person VARCHAR(120),
  email VARCHAR(255),
  phone VARCHAR(40),
  address TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vendors (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  service_type VARCHAR(80) NOT NULL,
  contact_person VARCHAR(120),
  email VARCHAR(255),
  phone VARCHAR(40),
  contract_notes TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
  id SERIAL PRIMARY KEY,
  lead_type VARCHAR(50) NOT NULL CHECK (
    lead_type IN ('guest_enquiry', 'event_enquiry', 'corporate_tie_up', 'package_enquiry', 'partner_property_lead')
  ),
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(40),
  source VARCHAR(60) NOT NULL DEFAULT 'Website',
  subject VARCHAR(180),
  message TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'converted', 'closed')),
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id SERIAL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  channel VARCHAR(60) NOT NULL CHECK (
    channel IN ('Website', 'Social Media', 'Digital Ads', 'PR', 'Travel Agents', 'Referral Network', 'Offline')
  ),
  banner_title VARCHAR(180),
  banner_subtitle TEXT,
  promo_code VARCHAR(40),
  budget NUMERIC(12, 2) NOT NULL DEFAULT 0,
  leads_count INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'paused', 'completed')),
  start_date DATE NOT NULL,
  end_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 14. FINANCIAL MODEL (Part 7: Revenue, Operating Costs, EBITDA, Net Profit)
-- ============================================================================

CREATE TABLE IF NOT EXISTS revenue_records (
  id SERIAL PRIMARY KEY,
  pillar VARCHAR(50) NOT NULL CHECK (
    pillar IN (
      'room_accommodation',
      'food_beverage',
      'events_banquets',
      'leisure_experiences',
      'packages_partnerships',
      'ancillary'
    )
  ),
  property_id INTEGER REFERENCES properties(id) ON DELETE SET NULL,
  reference_type VARCHAR(50),
  reference_id INTEGER,
  description VARCHAR(220) NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount >= 0),
  recorded_date DATE NOT NULL DEFAULT CURRENT_DATE,
  recorded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expenses (
  id SERIAL PRIMARY KEY,
  cost_group VARCHAR(40) NOT NULL CHECK (
    cost_group IN ('operating', 'depreciation', 'financing')
  ),
  category VARCHAR(60) NOT NULL CHECK (
    category IN ('Operations', 'Payroll', 'Marketing', 'Administration', 'Depreciation', 'Financing Costs')
  ),
  property_id INTEGER REFERENCES properties(id) ON DELETE SET NULL,
  vendor_id INTEGER REFERENCES vendors(id) ON DELETE SET NULL,
  description VARCHAR(220) NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount >= 0),
  recorded_date DATE NOT NULL DEFAULT CURRENT_DATE,
  recorded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_reports (
  id SERIAL PRIMARY KEY,
  report_name VARCHAR(160) NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  gross_revenue NUMERIC(14, 2) NOT NULL,
  operating_costs NUMERIC(14, 2) NOT NULL,
  ebitda NUMERIC(14, 2) NOT NULL,
  depreciation_costs NUMERIC(14, 2) NOT NULL,
  financing_costs NUMERIC(14, 2) NOT NULL,
  net_profit NUMERIC(14, 2) NOT NULL,
  net_profit_margin NUMERIC(6, 2) NOT NULL,
  generated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 15. NOTIFICATIONS & AUDIT LOGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id VARCHAR(80),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 16. MEMBERSHIP, PROPERTY PARTNERSHIP & INVESTOR ECOSYSTEM
-- ============================================================================

-- Multi-role support without duplicating user accounts (Section 11)
CREATE TABLE IF NOT EXISTS user_roles (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

-- Extend revenue_records check constraint to recognize Guest Membership Subscriptions separately
ALTER TABLE revenue_records DROP CONSTRAINT IF EXISTS revenue_records_pillar_check;
ALTER TABLE revenue_records ADD CONSTRAINT revenue_records_pillar_check CHECK (
  pillar IN (
    'room_accommodation',
    'food_beverage',
    'events_banquets',
    'leisure_experiences',
    'packages_partnerships',
    'ancillary',
    'membership'
  )
);

-- Configurable Membership Plans (Never hardcoded)
CREATE TABLE IF NOT EXISTS membership_plans (
  id SERIAL PRIMARY KEY,
  plan_code VARCHAR(40) UNIQUE NOT NULL,
  plan_name VARCHAR(120) NOT NULL,
  membership_type VARCHAR(30) NOT NULL CHECK (
    membership_type IN ('guest', 'property_owner', 'investor')
  ),
  tier VARCHAR(40) NOT NULL,
  tagline VARCHAR(220),
  description TEXT NOT NULL,
  price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  duration_days INTEGER NOT NULL DEFAULT 365 CHECK (duration_days > 0),
  duration_label VARCHAR(60) NOT NULL DEFAULT '12 Months',
  benefits JSONB NOT NULL DEFAULT '[]'::jsonb,
  eligibility_notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 1,
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'draft')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Memberships Registry (Unique Membership ID for every member)
CREATE TABLE IF NOT EXISTS memberships (
  id SERIAL PRIMARY KEY,
  membership_code VARCHAR(60) UNIQUE NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id INTEGER NOT NULL REFERENCES membership_plans(id),
  membership_type VARCHAR(30) NOT NULL CHECK (
    membership_type IN ('guest', 'property_owner', 'investor')
  ),
  tier VARCHAR(40) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending_payment' CHECK (
    status IN ('pending_payment', 'pending_verification', 'active', 'expired', 'cancelled', 'suspended')
  ),
  start_date DATE,
  expiry_date DATE,
  grace_period_days INTEGER NOT NULL DEFAULT 0,
  renewal_date DATE,
  payment_reference VARCHAR(120),
  qr_verification_token VARCHAR(120) UNIQUE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_memberships_user ON memberships (user_id, membership_type, status);

-- Centralized Configurable Membership Benefits Engine
CREATE TABLE IF NOT EXISTS membership_benefits (
  id SERIAL PRIMARY KEY,
  plan_id INTEGER NOT NULL REFERENCES membership_plans(id) ON DELETE CASCADE,
  benefit_code VARCHAR(60) UNIQUE NOT NULL,
  benefit_name VARCHAR(160) NOT NULL,
  benefit_type VARCHAR(50) NOT NULL CHECK (
    benefit_type IN (
      'discount_percent',
      'complimentary_service',
      'dining_privilege',
      'leisure_privilege',
      'priority_booking',
      'package_access',
      'room_upgrade',
      'owner_support',
      'other'
    )
  ),
  description TEXT,
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
  benefit_value VARCHAR(140),
  usage_limit INTEGER,
  applicable_service VARCHAR(50) NOT NULL DEFAULT 'all' CHECK (
    applicable_service IN (
      'all',
      'room_accommodation',
      'food_beverage',
      'leisure_experiences',
      'events_banquets',
      'packages',
      'ancillary',
      'owner_network'
    )
  ),
  eligible_room_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  reservation_priority INTEGER NOT NULL DEFAULT 0,
  upgrade_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  renewal_eligible BOOLEAN NOT NULL DEFAULT TRUE,
  valid_from DATE,
  valid_to DATE,
  booking_conditions TEXT,
  stackable_with_promo BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Membership Payments Ledger (Guest fees separate from Approved Investor Contributions)
CREATE TABLE IF NOT EXISTS membership_payments (
  id SERIAL PRIMARY KEY,
  payment_ref VARCHAR(80) UNIQUE NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  membership_id INTEGER REFERENCES memberships(id) ON DELETE SET NULL,
  plan_id INTEGER REFERENCES membership_plans(id) ON DELETE SET NULL,
  payment_category VARCHAR(50) NOT NULL CHECK (
    payment_category IN (
      'guest_membership_payment',
      'membership_renewal',
      'membership_upgrade',
      'approved_investor_contribution',
      'other_membership_payment'
    )
  ),
  amount NUMERIC(14, 2) NOT NULL CHECK (amount >= 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  payment_method VARCHAR(50) NOT NULL DEFAULT 'online_card',
  payment_status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'successful', 'failed', 'refunded', 'cancelled')
  ),
  transaction_reference VARCHAR(120),
  related_agreement VARCHAR(160),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Membership Benefit Usage Tracking (prevents over-use & tracks discount redemptions)
CREATE TABLE IF NOT EXISTS membership_usage (
  id SERIAL PRIMARY KEY,
  membership_id INTEGER NOT NULL REFERENCES memberships(id) ON DELETE CASCADE,
  benefit_id INTEGER NOT NULL REFERENCES membership_benefits(id) ON DELETE CASCADE,
  reservation_id INTEGER REFERENCES reservations(id) ON DELETE SET NULL,
  service_type VARCHAR(60) NOT NULL DEFAULT 'room_accommodation',
  discount_applied NUMERIC(12, 2) NOT NULL DEFAULT 0,
  notes TEXT,
  usage_date TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Membership Renewal & Upgrade History
CREATE TABLE IF NOT EXISTS membership_renewal_history (
  id SERIAL PRIMARY KEY,
  membership_id INTEGER NOT NULL REFERENCES memberships(id) ON DELETE CASCADE,
  action_type VARCHAR(30) NOT NULL DEFAULT 'renewal' CHECK (
    action_type IN ('initial_activation', 'renewal', 'upgrade', 'expiry', 'grace_extension')
  ),
  previous_plan_id INTEGER REFERENCES membership_plans(id) ON DELETE SET NULL,
  new_plan_id INTEGER REFERENCES membership_plans(id) ON DELETE SET NULL,
  previous_expiry_date DATE,
  new_expiry_date DATE,
  payment_reference VARCHAR(120),
  performed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Extend properties for Property Owner Availability Controls & Guest Capacity
ALTER TABLE properties ADD COLUMN IF NOT EXISTS owner_availability_status VARCHAR(40) NOT NULL DEFAULT 'available';
ALTER TABLE properties ADD COLUMN IF NOT EXISTS availability_notes TEXT;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS guest_capacity_total INTEGER NOT NULL DEFAULT 4;
ALTER TABLE properties DROP CONSTRAINT IF EXISTS properties_owner_availability_check;
ALTER TABLE properties ADD CONSTRAINT properties_owner_availability_check CHECK (
  owner_availability_status IN ('available', 'not_available', 'partially_available', 'temporarily_closed')
);

-- Link reservations to applied membership benefits cleanly
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'reservations' AND column_name = 'membership_id') THEN
    ALTER TABLE reservations ADD COLUMN membership_id INTEGER REFERENCES memberships(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'reservations' AND column_name = 'membership_discount') THEN
    ALTER TABLE reservations ADD COLUMN membership_discount NUMERIC(12, 2) NOT NULL DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'reservations' AND column_name = 'promo_code') THEN
    ALTER TABLE reservations ADD COLUMN promo_code VARCHAR(40);
  END IF;
END $$;

-- Property Owner Memberships
CREATE TABLE IF NOT EXISTS property_owner_memberships (
  id SERIAL PRIMARY KEY,
  membership_id INTEGER NOT NULL REFERENCES memberships(id) ON DELETE CASCADE,
  owner_id INTEGER NOT NULL REFERENCES property_owners(id) ON DELETE CASCADE,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  ownership_type_label VARCHAR(80) NOT NULL DEFAULT 'Independent Ownership',
  verification_status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'in_review', 'verified', 'rejected')
  ),
  approval_status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    approval_status IN ('pending', 'inspection_scheduled', 'approved', 'rejected')
  ),
  inspection_notes TEXT,
  owner_benefits_config JSONB NOT NULL DEFAULT '[]'::jsonb,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (owner_id, property_id)
);

-- Secure Property Ownership Verification Documents (Restricted to Management & Uploading Owner)
CREATE TABLE IF NOT EXISTS property_owner_documents (
  id SERIAL PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  owner_id INTEGER NOT NULL REFERENCES property_owners(id) ON DELETE CASCADE,
  document_type VARCHAR(50) NOT NULL CHECK (
    document_type IN ('title_deed', 'tax_receipt', 'noc_fire_safety', 'identity_kyc', 'bank_mandate', 'inspection_report', 'other')
  ),
  document_title VARCHAR(180) NOT NULL,
  document_ref_number VARCHAR(120),
  file_name VARCHAR(180),
  notes TEXT,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'verified', 'rejected')
  ),
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Date-Specific Property Availability Calendar (Section 3.4)
CREATE TABLE IF NOT EXISTS property_availability_calendar (
  id SERIAL PRIMARY KEY,
  property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  calendar_date DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'available' CHECK (
    status IN ('available', 'blocked', 'not_available', 'partially_available', 'temporarily_closed')
  ),
  available_units INTEGER,
  reason TEXT,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (property_id, calendar_date)
);

CREATE INDEX IF NOT EXISTS idx_prop_avail_cal ON property_availability_calendar (property_id, calendar_date, status);

-- Investor Profiles, Applications, Contributions & Authorized Documents/Reports
CREATE TABLE IF NOT EXISTS investors (
  id SERIAL PRIMARY KEY,
  investor_code VARCHAR(50) UNIQUE NOT NULL,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  membership_id INTEGER REFERENCES memberships(id) ON DELETE SET NULL,
  entity_name VARCHAR(180) NOT NULL,
  investor_type VARCHAR(40) NOT NULL CHECK (
    investor_type IN ('individual', 'organization', 'business_partner')
  ),
  preferred_category VARCHAR(120),
  legal_structure VARCHAR(80) NOT NULL DEFAULT 'unassigned_pending_agreement' CHECK (
    legal_structure IN (
      'unassigned_pending_agreement',
      'equity',
      'debt',
      'partnership_contribution',
      'revenue_participation',
      'custom_legal_arrangement'
    )
  ),
  relationship_stage VARCHAR(40) NOT NULL DEFAULT 'application' CHECK (
    relationship_stage IN ('enquiry', 'application', 'approved_investor', 'contribution_recorded', 'active_relationship', 'rejected')
  ),
  relationship_status VARCHAR(30) NOT NULL DEFAULT 'pending_review' CHECK (
    relationship_status IN ('pending_review', 'approved', 'active', 'suspended', 'rejected')
  ),
  reporting_period VARCHAR(80),
  assigned_manager_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  activated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS investor_applications (
  id SERIAL PRIMARY KEY,
  application_ref VARCHAR(60) UNIQUE NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  investor_id INTEGER REFERENCES investors(id) ON DELETE SET NULL,
  full_or_org_name VARCHAR(180) NOT NULL,
  email VARCHAR(255) NOT NULL,
  mobile VARCHAR(40) NOT NULL,
  address TEXT NOT NULL,
  investor_type VARCHAR(40) NOT NULL CHECK (
    investor_type IN ('individual', 'organization', 'business_partner')
  ),
  preferred_investment_category VARCHAR(140) NOT NULL,
  proposed_contribution_amount NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (proposed_contribution_amount >= 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  investment_interest TEXT NOT NULL,
  supporting_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  application_status VARCHAR(40) NOT NULL DEFAULT 'submitted' CHECK (
    application_status IN (
      'enquiry',
      'submitted',
      'management_review',
      'due_diligence',
      'proposal_issued',
      'agreement_pending',
      'approved',
      'rejected'
    )
  ),
  due_diligence_notes TEXT,
  proposal_summary TEXT,
  agreement_reference VARCHAR(160),
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  review_notes TEXT,
  approval_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS investor_contributions (
  id SERIAL PRIMARY KEY,
  contribution_ref VARCHAR(60) UNIQUE NOT NULL,
  investor_id INTEGER NOT NULL REFERENCES investors(id) ON DELETE CASCADE,
  payment_id INTEGER REFERENCES membership_payments(id) ON DELETE SET NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  contribution_date DATE NOT NULL DEFAULT CURRENT_DATE,
  investment_category VARCHAR(120) NOT NULL,
  agreement_reference VARCHAR(160) NOT NULL,
  arrangement_structure VARCHAR(80) NOT NULL DEFAULT 'custom_legal_arrangement',
  reporting_period VARCHAR(80),
  verification_status VARCHAR(30) NOT NULL DEFAULT 'pending' CHECK (
    verification_status IN ('pending', 'under_verification', 'verified', 'rejected')
  ),
  verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS investor_records (
  id SERIAL PRIMARY KEY,
  investor_id INTEGER REFERENCES investors(id) ON DELETE CASCADE,
  record_type VARCHAR(40) NOT NULL CHECK (
    record_type IN ('agreement', 'due_diligence_doc', 'business_report', 'periodic_update')
  ),
  title VARCHAR(180) NOT NULL,
  reference_code VARCHAR(100),
  reporting_period VARCHAR(80),
  summary TEXT NOT NULL,
  document_url TEXT,
  is_authorized_for_investor BOOLEAN NOT NULL DEFAULT FALSE,
  uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Dedicated Member Support Tickets (Section 7.14)
CREATE TABLE IF NOT EXISTS member_support_tickets (
  id SERIAL PRIMARY KEY,
  ticket_ref VARCHAR(50) UNIQUE NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  membership_id INTEGER REFERENCES memberships(id) ON DELETE SET NULL,
  pathway VARCHAR(30) NOT NULL DEFAULT 'guest' CHECK (pathway IN ('guest', 'property_owner', 'investor')),
  subject VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status VARCHAR(30) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
  management_reply TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
