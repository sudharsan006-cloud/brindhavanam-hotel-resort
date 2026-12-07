import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { Building2, Compass, Layers, Leaf, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

const PROMISES = [
  'Warm Hospitality',
  'Quality & Comfort',
  'Memorable Experiences',
  'Value for Money',
  'Sustainable Operations',
];

const VALUES = [
  'Guest-Centric Approach',
  'Operational Excellence',
  'Technology Driven',
  'Strong Partnerships',
  'Sustainable Growth',
];

const DEPARTMENTS = [
  { name: 'Marketing & Branding', desc: 'Digital campaigns, offers, social media, PR, and lead acquisition.' },
  { name: 'Booking & Reservation Management', desc: 'Centralized reservations across Website, OTA, Direct, Call Center & Walk-in.' },
  { name: 'Front Office Operations', desc: 'Guest registration, room assignment, check-in, check-out, and billing.' },
  { name: 'Housekeeping & Maintenance', desc: 'Room hygiene tracking, inspections, turnover, and out-of-service safeguards.' },
  { name: 'Food & Beverage Service', desc: 'Multi-cuisine restaurant, café & bar, in-room dining, and banquet catering.' },
  { name: 'Guest Experience & Support', desc: 'Concierge care, transport dispatch, special requests, and complaint handling.' },
  { name: 'Feedback & Review Management', desc: 'Eligible guest feedback collection, review moderation, and follow-up resolution.' },
  { name: 'Analytics & Business Intelligence', desc: 'Occupancy, ADR, RevPAR, EBITDA, Net Profit, and departmental reporting.' },
];

export function AboutPage() {
  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              About Brindhavanam Hotel &amp; Resort
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
              “Delivering Memorable Stays, Creating Lifetime Relationships.”
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-charcoal-muted">
              Brindhavanam Hotel &amp; Resort combines serene resort hospitality with an
              integrated hospitality operating system and vetted partner property network.
              From guest discovery through repeat advocacy, every touchpoint runs on live
              operational accountability.
            </p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-stone shadow-lg lg:col-span-6">
            <img src="/images/resort-hero.jpg" alt="Brindhavanam Sanctuary" className="h-72 w-full object-cover sm:h-80" />
          </div>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-2">
          <div className="rounded-2xl border border-stone bg-ivory-paper p-7">
            <div className="flex items-center gap-2 text-forest">
              <Sparkles className="h-5 w-5 text-gold-deep" />
              <h2 className="font-serif text-3xl font-semibold">Our Five Promises</h2>
            </div>
            <ul className="mt-4 space-y-3">
              {PROMISES.map((item, i) => (
                <li key={item} className="flex items-center gap-3 rounded-xl bg-ivory-warm px-4 py-3 text-sm font-medium text-forest">
                  <span className="font-mono text-xs text-gold-deep">0{i + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-stone bg-forest p-7 text-ivory">
            <div className="flex items-center gap-2 text-gold-light">
              <Compass className="h-5 w-5" />
              <h2 className="font-serif text-3xl font-semibold">Our Five Values</h2>
            </div>
            <ul className="mt-4 space-y-3">
              {VALUES.map((item, i) => (
                <li key={item} className="flex items-center gap-3 rounded-xl bg-forest-deep/70 px-4 py-3 text-sm font-medium text-ivory">
                  <span className="font-mono text-xs text-gold">0{i + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <section className="mt-16">
          <div className="flex items-center gap-2 text-forest">
            <Layers className="h-5 w-5 text-gold-deep" />
            <h2 className="font-serif text-3xl font-semibold">Eight Operational Departments</h2>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DEPARTMENTS.map((dept) => (
              <div key={dept.name} className="rounded-2xl border border-stone bg-ivory-paper p-5">
                <h3 className="font-serif text-xl font-semibold text-forest">{dept.name}</h3>
                <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">{dept.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-16 grid gap-6 rounded-2xl border border-stone bg-charcoal-obsidian p-8 text-ivory md:grid-cols-3">
          <div>
            <Leaf className="h-6 w-6 text-gold" />
            <h3 className="mt-3 font-serif text-2xl font-semibold">Sustainable Growth Loop</h3>
            <p className="mt-2 text-xs leading-relaxed text-stone">
              Happy Guests → Positive Reviews → Repeat Bookings &amp; Referrals → Higher
              Occupancy &amp; Revenue → Better Property Upgrades → Stronger Brand Leadership.
            </p>
          </div>
          <div>
            <Building2 className="h-6 w-6 text-gold" />
            <h3 className="mt-3 font-serif text-2xl font-semibold">Architectural &amp; Asset Transparency</h3>
            <p className="mt-2 text-xs leading-relaxed text-stone">
              The 3D resort visualization on the homepage is a modular architectural
              concept model designed to accept Brindhavanam’s final CAD/BIM `.glb` assets
              when ready.
            </p>
          </div>
          <div>
            <ShieldCheck className="h-6 w-6 text-gold" />
            <h3 className="mt-3 font-serif text-2xl font-semibold">PMS &amp; Channel Readiness</h3>
            <p className="mt-2 text-xs leading-relaxed text-stone">
              Brindhavanam runs its native database-backed PMS &amp; centralized
              multi-channel reservation log, structured for future external channel-manager
              sync without claiming unbuilt third-party live links.
            </p>
            <Link to="/partner-register" className="mt-4 inline-block text-xs font-semibold text-gold-light hover:underline">
              Explore Partner Onboarding →
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
