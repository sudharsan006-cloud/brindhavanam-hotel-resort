export interface User {
  id: number;
  email: string;
  fullName: string;
  roleCode: string;
  roleName: string;
  stakeholderGroup: string;
  permissions: string[];
  roles?: string[];
  guestId?: number | null;
}

export interface MembershipBenefit {
  id: number;
  plan_id: number;
  benefit_code: string;
  benefit_name: string;
  benefit_type: string;
  description?: string;
  discount_percent: number;
  benefit_value?: string | null;
  usage_limit?: number | null;
  used_count?: number;
  applicable_service: string;
  eligible_room_categories?: number[];
  reservation_priority: number;
  upgrade_eligible: boolean;
  renewal_eligible: boolean;
  valid_from?: string | null;
  valid_to?: string | null;
  booking_conditions?: string | null;
  stackable_with_promo: boolean;
  status: string;
}

export interface MembershipPlan {
  id: number;
  plan_code: string;
  plan_name: string;
  membership_type: 'guest' | 'property_owner' | 'investor';
  tier: string;
  tagline?: string;
  description: string;
  price: number;
  currency: string;
  duration_days: number;
  duration_label: string;
  benefits: string[];
  eligibility_notes?: string;
  sort_order: number;
  status: string;
  configuredBenefits?: MembershipBenefit[];
}

export interface MembershipRecord {
  id: number;
  membership_code: string;
  user_id: number;
  plan_id: number;
  plan_name?: string;
  plan_code?: string;
  plan_price?: number;
  duration_label?: string;
  membership_type: 'guest' | 'property_owner' | 'investor';
  tier: string;
  status: string;
  start_date?: string | null;
  expiry_date?: string | null;
  grace_period_days?: number;
  renewal_date?: string | null;
  payment_reference?: string | null;
  qr_verification_token: string;
  notes?: string | null;
}

export interface Property {
  id: number;
  property_code: string;
  name: string;
  ownership_type: 'brindhavanam_owned' | 'brindhavanam_managed' | 'partner_aggregated';
  category: string;
  destination: string;
  location_address: string;
  description: string;
  accommodation_summary?: string;
  facilities: string[];
  images: string[];
  base_nightly_rate: number;
  total_units: number;
  onboarding_stage?: string;
  verification_status?: string;
  listing_status?: string;
  owner_availability_status?: string;
  availability_notes?: string;
  is_flagship: boolean;
  owner_name?: string;
  owner_company?: string;
  aggregator_name?: string;
  owner_contact_name?: string;
  owner_contact_phone?: string;
  owner_contact_email?: string;
  active_rooms_count?: number;
  rooms_count?: number;
}

export interface RoomAmenity {
  id: number;
  name: string;
  category: string;
}

export interface RoomCategory {
  id: number;
  slug: string;
  name: string;
  tier_group: 'Luxury Rooms' | 'Suites & Villas' | 'Long Stay / Packages' | 'Corporate Stays';
  description: string;
  base_rate: number;
  max_guests: number;
  bed_configuration: string;
  area_sqft?: number;
  check_in_policy: string;
  check_out_policy: string;
  images: string[];
  amenities: RoomAmenity[];
}

export interface Room {
  id: number;
  property_id: number;
  category_id: number;
  room_number: string;
  room_name: string;
  floor_label: string;
  beds_count: number;
  guest_capacity: number;
  nightly_rate: number;
  description: string;
  images: string[];
  status: 'available' | 'occupied' | 'cleaning' | 'maintenance' | 'out_of_service';
  hygiene_status: 'inspected' | 'needs_cleaning' | 'in_progress' | 'sanitize_required';
  is_bookable: boolean;
  category_name?: string;
  category_description?: string;
  tier_group?: string;
  bed_configuration?: string;
  area_sqft?: number;
  check_in_policy?: string;
  check_out_policy?: string;
  property_name?: string;
  ownership_type?: string;
  destination?: string;
  location_address?: string;
  amenities?: RoomAmenity[];
  owner_availability_status?: string;
  availability_notes?: string;
  bookedRanges?: Array<{ check_in_date: string; check_out_date: string; status: string }>;
  blockedPropertyDates?: Array<{ calendar_date: string; status: string; reason?: string }>;
}

export interface FoodMenuItem {
  id: number;
  property_id: number;
  name: string;
  category: 'Multi-Cuisine Restaurant' | 'Café & Bar' | 'In-Room Dining' | 'Banquets & Catering';
  course: string;
  description: string;
  price: number;
  dietary_tags: string[];
  prep_minutes: number;
  is_available: boolean;
  is_active: boolean;
  image_url?: string;
}

export interface EventVenue {
  id: number;
  property_id: number;
  venue_name: string;
  category: 'Marriage Halls' | 'Conferences' | 'Corporate Events' | 'Social Gatherings';
  capacity_min: number;
  capacity_max: number;
  area_sqft?: number;
  base_rate: number;
  pricing_unit: string;
  description: string;
  amenities: string[];
  images: string[];
  is_available: boolean;
  property_name?: string;
  destination?: string;
}

export interface ExperienceItem {
  id: number;
  property_id: number;
  title: string;
  category: 'Swimming Pool' | 'Spa & Wellness' | 'Indoor / Outdoor Activities' | 'Local Experiences';
  description: string;
  duration_minutes: number;
  price: number;
  capacity_per_slot: number;
  schedule_info?: string;
  images: string[];
  is_available: boolean;
  property_name?: string;
}

export interface PackageItem {
  id: number;
  slug: string;
  title: string;
  category: 'Tour Packages' | 'Corporate Tie-ups' | 'Travel Agent Partnerships' | 'Seasonal Offers';
  description: string;
  duration_nights: number;
  price: number;
  partner_name?: string;
  valid_from?: string;
  valid_to?: string;
  images: string[];
  services: Array<{ id: number; pillarType: string; serviceLabel: string }>;
}

export interface AncillaryService {
  id: number;
  name: string;
  category: 'Laundry' | 'Transport' | 'Merchandise' | 'Other Guest Services';
  description: string;
  price: number;
  pricing_unit: string;
  department_name?: string;
}

export interface ReviewItem {
  id: number;
  property_id?: number;
  property_name?: string;
  source_channel: string;
  author_name: string;
  rating: number;
  headline?: string;
  body: string;
  created_at: string;
}

export interface BusinessSetting {
  key: string;
  value: any;
  category: string;
  description: string;
  is_configurable_assumption: boolean;
}
