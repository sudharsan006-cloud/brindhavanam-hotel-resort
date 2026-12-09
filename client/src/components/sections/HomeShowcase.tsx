import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Leaf,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import { BookingSearchWidget } from './BookingSearchWidget';
import { StatusBadge } from '../ui/StatusBadge';
import type {
  AncillaryService,
  EventVenue,
  ExperienceItem,
  FoodMenuItem,
  PackageItem,
  Property,
  ReviewItem,
  RoomCategory,
} from '../../types';

export interface PublicOverviewData {
  properties: Property[];
  roomCategories: RoomCategory[];
  menus: FoodMenuItem[];
  venues: EventVenue[];
  experiences: ExperienceItem[];
  packages: PackageItem[];
  ancillaryServices: AncillaryService[];
  reviews: ReviewItem[];
  campaigns: Array<{
    id: number;
    name: string;
    banner_title?: string;
    banner_subtitle?: string;
    promo_code?: string;
  }>;
}

const PROMISES = [
  { title: 'Warm Hospitality', desc: 'Sincere personal attention across every touchpoint from pre-arrival to farewell.' },
  { title: 'Quality & Comfort', desc: 'Quiet architectural zoning, natural stone & teak finishes, and verified room hygiene.' },
  { title: 'Memorable Experiences', desc: 'Curated culinary craft, wellness rituals, celebrations, and local nature walks.' },
  { title: 'Value for Money', desc: 'Transparent pricing across accommodation, dining, events, and multi-pillar packages.' },
  { title: 'Sustainable Operations', desc: 'Disciplined resource stewardship, responsible partner onboarding, and lasting growth.' },
];

const JOURNEY_STAGES = [
  { num: '01', name: 'Discover', desc: 'Explore our flagship sanctuary and vetted partner properties.' },
  { num: '02', name: 'Search & Plan', desc: 'Compare live room categories, availability, events, and packages.' },
  { num: '03', name: 'Book', desc: 'Centralized reservations across website, direct, OTA, call center & walk-in.' },
  { num: '04', name: 'Pre-Stay', desc: 'Share arrival ETAs, special requests, and payment coordination.' },
  { num: '05', name: 'Stay & Experience', desc: 'Seamless check-in, in-room dining, leisure bookings & concierge care.' },
  { num: '06', name: 'Post-Stay', desc: 'Share stay ratings, feedback, and prompt resolution follow-ups.' },
  { num: '07', name: 'Loyalty & Advocacy', desc: 'Earn tier rewards, referral bonuses, and personalized return offers.' },
];

export function HomeShowcase({ data }: { data: PublicOverviewData | null }) {
  const categories = data?.roomCategories ?? [];
  const menus = data?.menus ?? [];
  const venues = data?.venues ?? [];
  const experiences = data?.experiences ?? [];
  const packages = data?.packages ?? [];
  const ancillary = data?.ancillaryServices ?? [];
  const properties = data?.properties ?? [];
  const reviews = data?.reviews ?? [];
  const activeOffer = data?.campaigns?.[0];

  return (
    <div className="bg-ivory text-charcoal">
      {/* 3. Booking Search Widget */}
      <section id="explore-stay" className="relative z-20 mx-auto -mt-12 max-w-6xl px-4 sm:px-6 lg:px-8">
        <BookingSearchWidget categories={categories} />
        {activeOffer?.banner_title && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest/20 bg-forest px-5 py-3 text-ivory">
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 shrink-0 text-gold" />
              <p className="text-xs sm:text-sm">
                <span className="font-semibold text-gold-light">{activeOffer.banner_title}:</span>{' '}
                {activeOffer.banner_subtitle}
              </p>
            </div>
            {activeOffer.promo_code && (
              <span className="rounded-full border border-gold/40 bg-charcoal-obsidian/60 px-3 py-1 font-mono text-[11px] text-gold-light">
                CODE: {activeOffer.promo_code}
              </span>
            )}
          </div>
        )}
      </section>

      {/* 4. Featured Room Accommodation (Pillar 1) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-charcoal/15 pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Pillar 01 · Room Accommodation
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
              Sanctuaries Crafted for Rest
            </h2>
          </div>
          <Link
            to="/rooms"
            className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory transition hover:bg-forest-soft"
          >
            <span>Explore All Rooms</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-stone bg-ivory-paper shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative h-52 overflow-hidden">
                <img
                  src={cat.images?.[0] || '/images/room-luxury.jpg'}
                  alt={cat.name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-charcoal-obsidian/80 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-gold-light">
                  {cat.tier_group}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-serif text-2xl font-semibold text-forest">{cat.name}</h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">
                  {cat.description}
                </p>
                <div className="mt-4 border-t border-stone pt-3 text-xs text-charcoal-muted">
                  <p>{cat.bed_configuration} · Up to {cat.max_guests} guests</p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-serif text-xl font-semibold text-forest">
                    ₹{Number(cat.base_rate).toLocaleString('en-IN')}
                    <span className="font-sans text-[11px] font-normal text-charcoal-muted"> / night</span>
                  </span>
                  <Link
                    to={`/rooms?categoryId=${cat.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-forest hover:text-gold-deep"
                  >
                    <span>Select</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Food & Beverage (Pillar 2) */}
      <section className="bg-forest py-20 text-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold">
                Pillar 02 · Food &amp; Beverage
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold text-ivory sm:text-5xl">
                Seasonal Harvest &amp; Regional Craft
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-stone">
                From our Multi-Cuisine Pavilion and artisanal Café &amp; Bar to 24/7
                In-Room Dining and grand Banquet Catering, every kitchen service links
                directly to guest reservations and live orders.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/dining"
                  className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light"
                >
                  <Utensils className="h-3.5 w-3.5" />
                  <span>Explore Dining &amp; Book Table</span>
                </Link>
                <Link
                  to="/menu"
                  className="inline-flex items-center gap-2 rounded-full border border-ivory/25 px-5 py-2.5 text-xs font-medium text-ivory hover:border-gold"
                >
                  <span>View Live Menu</span>
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-gold/20 sm:col-span-2">
                <img
                  src="/images/dining-restaurant.jpg"
                  alt="Brindhavanam Multi-Cuisine Pavilion"
                  className="h-60 w-full object-cover"
                />
              </div>
              {menus.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-ivory/10 bg-forest-deep/80 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-gold">
                        {item.category}
                      </span>
                      <h3 className="mt-0.5 font-serif text-xl font-medium text-ivory">
                        {item.name}
                      </h3>
                    </div>
                    <span className="font-mono text-sm font-semibold text-gold-light">
                      ₹{Number(item.price).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-stone/85">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Events & Banquets (Pillar 3) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-stone shadow-lg lg:col-span-6">
            <img
              src="/images/event-banquet.jpg"
              alt="The Grand Mandapam Ballroom"
              className="h-80 w-full object-cover sm:h-96"
            />
          </div>
          <div className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Pillar 03 · Events &amp; Banquets
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
              Marriage Halls, Summits &amp; Celebrations
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
              Pillarless ceremonial ballrooms, sunlit corporate boardrooms, and
              poolside twilight decks backed by dedicated enquiry review and custom
              quotation workflows.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {venues.slice(0, 4).map((v) => (
                <Link
                  key={v.id}
                  to={`/venues/${v.id}`}
                  className="rounded-xl border border-stone bg-ivory-paper p-4 transition hover:border-gold"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">
                    {v.category}
                  </p>
                  <h3 className="mt-1 font-serif text-lg font-semibold text-forest">
                    {v.venue_name}
                  </h3>
                  <p className="mt-1 text-xs text-charcoal-muted">
                    {v.capacity_min}–{v.capacity_max} guests · From ₹{Number(v.base_rate).toLocaleString('en-IN')}
                  </p>
                </Link>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold text-ivory hover:bg-forest-soft"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Explore Event Venues &amp; Request Quote</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Leisure & Experiences (Pillar 4) */}
      <section className="border-y border-stone bg-ivory-warm py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
                Pillar 04 · Leisure &amp; Experiences
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
                Restore Body, Rhythm &amp; Curiosity
              </h2>
            </div>
            <Link
              to="/experiences"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest hover:text-gold-deep"
            >
              <span>Browse All Experiences</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {experiences.map((ex) => (
              <div
                key={ex.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-stone bg-ivory-paper"
              >
                <img
                  src={ex.images?.[0] || '/images/pool-spa.jpg'}
                  alt={ex.title}
                  className="h-44 w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">
                    {ex.category}
                  </span>
                  <h3 className="mt-1 font-serif text-xl font-semibold text-forest">
                    {ex.title}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">
                    {ex.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-stone pt-3 text-xs">
                    <span className="font-medium text-forest">
                      {ex.duration_minutes} mins · ₹{Number(ex.price).toLocaleString('en-IN')}
                    </span>
                    <Link to="/experiences" className="font-semibold text-gold-deep hover:text-forest">
                      Book Slot →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Packages & Partnerships + 9. Ancillary Services (Pillars 5 & 6) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Pillar 05 · Packages &amp; Partnerships
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-forest sm:text-4xl">
              Curated Journeys &amp; Corporate Alliances
            </h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {packages.map((pkg) => (
                <div key={pkg.id} className="rounded-2xl border border-stone bg-ivory-paper p-5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">
                    {pkg.category}
                  </span>
                  <h3 className="mt-1 font-serif text-xl font-semibold text-forest">
                    {pkg.title}
                  </h3>
                  <p className="mt-2 text-xs text-charcoal-muted">{pkg.description}</p>
                  <ul className="mt-3 space-y-1 text-xs text-forest-soft">
                    {pkg.services.slice(0, 3).map((s) => (
                      <li key={s.id} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-gold-deep" />
                        <span>{s.serviceLabel}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex items-center justify-between border-t border-stone pt-3">
                    <span className="font-serif text-lg font-semibold text-forest">
                      ₹{Number(pkg.price).toLocaleString('en-IN')} · {pkg.duration_nights}N
                    </span>
                    <Link to="/packages" className="text-xs font-semibold text-forest hover:text-gold-deep">
                      Enquire →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Pillar 06 · Ancillary Revenue Services
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-forest sm:text-4xl">
              Seamless Stay Support
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">
              Additional on-demand guest services dispatched to housekeeping and concierge
              teams directly from the Guest Portal.
            </p>
            <div className="mt-6 space-y-3">
              {ancillary.map((svc) => (
                <div
                  key={svc.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-stone bg-ivory-paper p-4"
                >
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">
                      {svc.category}
                    </span>
                    <h3 className="font-serif text-lg font-semibold text-forest">
                      {svc.name}
                    </h3>
                    <p className="text-xs text-charcoal-muted">{svc.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-forest">
                      ₹{Number(svc.price).toLocaleString('en-IN')}
                    </p>
                    <p className="text-[10px] text-charcoal-muted">{svc.pricing_unit}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link
              to="/guest/service-requests"
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-forest px-5 py-2 text-xs font-semibold text-forest hover:bg-forest hover:text-ivory"
            >
              <span>Request Guest Services</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 10. Brand Promise & Values + 11. 7-Stage Guest Journey */}
      <section className="bg-charcoal-obsidian py-20 text-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="font-mono text-xs uppercase tracking-[0.26em] text-gold">
              Our Promise &amp; Philosophy
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-ivory sm:text-5xl">
              “Delivering Memorable Stays, Creating Lifetime Relationships.”
            </h2>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PROMISES.map((p, idx) => (
              <div
                key={p.title}
                className="rounded-2xl border border-gold/20 bg-forest-deep/60 p-5"
              >
                <span className="font-mono text-xs text-gold">0{idx + 1}</span>
                <h3 className="mt-2 font-serif text-xl font-semibold text-ivory">
                  {p.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-stone">{p.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 rounded-2xl border border-ivory/10 bg-forest/30 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ivory/10 pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-gold">
                  End-to-End Guest Journey
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-ivory">
                  Seven Integrated Stages from Discovery to Lifetime Advocacy
                </h3>
              </div>
              <Link
                to="/guest"
                className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian"
              >
                <Award className="h-3.5 w-3.5" />
                <span>Open Guest Portal</span>
              </Link>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              {JOURNEY_STAGES.map((st) => (
                <div
                  key={st.num}
                  className="rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-3.5"
                >
                  <span className="font-mono text-[10px] text-gold">{st.num}</span>
                  <h4 className="mt-1 text-sm font-semibold text-ivory">{st.name}</h4>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-stone/85">
                    {st.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 12. Partner Property Network */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Property Aggregation &amp; Owner Network
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
              Brindhavanam Collection &amp; Curated Partners
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-charcoal-muted">
              Every property clearly states its ownership and management model —
              distinguishing Brindhavanam-owned flagships from managed and
              independently owned partner estates.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/partner-properties"
              className="inline-flex items-center gap-1.5 rounded-full border border-forest px-4 py-2 text-xs font-semibold text-forest hover:bg-forest hover:text-ivory"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>View Network</span>
            </Link>
            <Link
              to="/partner-register"
              className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Register a Property</span>
            </Link>
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {properties.map((prop) => (
            <div
              key={prop.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-stone bg-ivory-paper shadow-sm"
            >
              <img
                src={prop.images?.[0] || '/images/partner-estate.jpg'}
                alt={prop.name}
                className="h-48 w-full object-cover"
              />
              <div className="flex flex-1 flex-col p-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <StatusBadge value={prop.ownership_type} />
                  <span className="inline-flex items-center gap-1 text-xs text-charcoal-muted">
                    <MapPin className="h-3 w-3" /> {prop.destination}
                  </span>
                </div>
                <h3 className="font-serif text-2xl font-semibold text-forest">
                  {prop.name}
                </h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">
                  {prop.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-stone pt-3 text-xs">
                  <span className="font-semibold text-forest">
                    From ₹{Number(prop.base_nightly_rate).toLocaleString('en-IN')} / night
                  </span>
                  <Link
                    to={`/rooms?propertyId=${prop.id}`}
                    className="font-semibold text-gold-deep hover:text-forest"
                  >
                    Explore Stays →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* BRINDHAVANAM MEMBERSHIP ECOSYSTEM (Three Participation Pathways) */}
      <section className="border-t border-stone bg-forest-deep py-20 text-ivory">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ivory/15 pb-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.26em] text-gold">
                Brindhavanam Membership
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold text-ivory sm:text-5xl">
                Stay More. Experience More. Belong to Brindhavanam.
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-stone">
                Participate across three structured membership pathways—contributing property
                inventory, unlocking paid hospitality privileges, or joining our vetted investor
                governance program.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/membership"
                className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-charcoal-obsidian hover:bg-gold-light"
              >
                <span>Explore Membership</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/membership/compare"
                className="inline-flex items-center gap-2 rounded-full border border-ivory/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory hover:border-gold"
              >
                <span>Compare Pathways</span>
              </Link>
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-ivory/15 bg-charcoal-obsidian/70 p-6">
              <Building2 className="h-5 w-5 text-gold" />
              <h3 className="mt-3 font-serif text-2xl font-semibold text-ivory">Property Owner Membership</h3>
              <p className="mt-2 text-xs leading-relaxed text-stone">
                Bring approved properties into the Brindhavanam network with full date-specific
                calendar controls protecting confirmed guest reservations.
              </p>
              <Link to="/membership/owner-register" className="mt-4 inline-block text-xs font-semibold text-gold-light hover:underline">
                Register Property →
              </Link>
            </div>
            <div className="rounded-2xl border border-gold/60 bg-forest p-6 shadow-lg">
              <Award className="h-5 w-5 text-gold" />
              <h3 className="mt-3 font-serif text-2xl font-semibold text-ivory">Guest Membership (Standard · Gold · Premium)</h3>
              <p className="mt-2 text-xs leading-relaxed text-ivory/90">
                Enjoy database-configured accommodation discounts, dining &amp; wellness privileges,
                priority support, and a digitally verifiable QR Member Card.
              </p>
              <Link to="/membership/join" className="mt-4 inline-block text-xs font-semibold text-gold-light hover:underline">
                Explore Tiers &amp; Join →
              </Link>
            </div>
            <div className="rounded-2xl border border-ivory/15 bg-charcoal-obsidian/70 p-6">
              <ShieldCheck className="h-5 w-5 text-gold" />
              <h3 className="mt-3 font-serif text-2xl font-semibold text-ivory">Investor Membership</h3>
              <p className="mt-2 text-xs leading-relaxed text-stone">
                Apply for structured capital participation reviewed through due diligence, executed
                agreements, and confidential isolated reporting.
              </p>
              <Link to="/membership/investor-register" className="mt-4 inline-block text-xs font-semibold text-gold-light hover:underline">
                Submit Investor Application →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 13. Verified Guest Feedback & Sustainable Growth Loop */}
      <section className="border-t border-stone bg-ivory-warm py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
                Guest Voices &amp; Sustainable Growth Loop
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold text-forest">
                Reflections Stored in Our Feedback System
              </h2>
              <p className="mt-1 text-xs text-charcoal-muted">
                Entries below reflect moderated records from our database feedback
                pipeline (labeled as illustrative sample data during development evaluation).
              </p>
            </div>
            <Link
              to="/guest/feedback"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:text-gold-deep"
            >
              <HeartHandshake className="h-4 w-4" />
              <span>Share Stay Feedback →</span>
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {reviews.slice(0, 4).map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col rounded-2xl border border-stone bg-ivory-paper p-5"
              >
                <div className="flex items-center gap-1 text-gold-deep">
                  {Array.from({ length: Math.round(Number(rev.rating)) }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <h3 className="mt-3 font-serif text-xl font-semibold text-forest">
                  {rev.headline || 'Guest Reflection'}
                </h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">
                  “{rev.body}”
                </p>
                <div className="mt-4 border-t border-stone pt-3 text-[11px] text-charcoal-muted">
                  <p className="font-semibold text-forest">{rev.author_name}</p>
                  <p>{rev.property_name || 'Brindhavanam'} · {rev.source_channel}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 14. Sustainable Operations & Direct Contact Strip */}
          <div className="mt-14 grid gap-6 rounded-2xl border border-forest/20 bg-forest p-8 text-ivory lg:grid-cols-3 lg:items-center">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2 text-gold-light">
                <Leaf className="h-4 w-4" />
                <span className="font-mono text-xs uppercase tracking-[0.22em]">
                  Sustainable Hospitality Ecosystem
                </span>
              </div>
              <h3 className="mt-2 font-serif text-3xl font-semibold">
                Plan Your Stay, Event, or Partner Onboarding
              </h3>
              <p className="mt-2 text-sm text-stone">
                Connect directly with our reservations desk, banquet planners, or
                management team. Staff and property partners can access dedicated operational portals.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link
                to="/enquiry"
                className="rounded-full bg-gold px-5 py-2.5 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light"
              >
                Submit Guest Enquiry
              </Link>
              <Link
                to="/manage"
                className="inline-flex items-center gap-1.5 rounded-full border border-ivory/30 px-5 py-2.5 text-xs font-medium text-ivory hover:border-gold"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Operations Portal</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
