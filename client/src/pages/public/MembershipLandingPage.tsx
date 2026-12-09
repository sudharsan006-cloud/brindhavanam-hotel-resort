import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Compass,
  Landmark,
  Layers,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { MembershipSubnav } from '../../components/navigation/MembershipSubnav';
import { DigitalMembershipCard } from '../../components/ui/DigitalMembershipCard';
import type { MembershipPlan } from '../../types';

interface EcosystemData {
  plans: MembershipPlan[];
  gracePeriodDays: number;
  ownerBenefits: { disclaimer: string; items: string[] };
  investorDisclosures: { legalStructures: Array<{ code: string; label: string }>; disclosureNote: string };
  comparisonMatrix: Array<{ dimension: string; owner: string; guest: string; investor: string }>;
}

const MEMBERSHIP_FAQS = [
  {
    q: 'Can a Property Owner also hold a Paid Guest Membership?',
    a: 'Yes. Brindhavanam supports multi-role participation under a single account without duplicating user profiles. Simply sign in and add a Standard, Gold, or Premium Guest Membership to your existing account.',
  },
  {
    q: 'Are guest membership prices and benefits fixed?',
    a: 'No. Every plan price, validity duration, eligible room category, service privilege, and usage limit is configured dynamically by Brindhavanam management in the central Benefits Engine.',
  },
  {
    q: 'What happens if a property owner blocks dates on their calendar?',
    a: 'Blocking dates prevents any new reservations on those dates while protecting existing confirmed reservations—confirmed guest stays are never auto-cancelled, and management receives an immediate notice.',
  },
  {
    q: 'Does submitting an Investor application immediately activate an investor account?',
    a: 'No. Every investor submission enters Management Review and Due Diligence. Only after proposal review, executed legal agreement, and verified contribution does Executive Management activate the investor dashboard.',
  },
];

export function MembershipLandingPage() {
  const [data, setData] = useState<EcosystemData | null>(null);
  const [previewTier, setPreviewTier] = useState<'Standard' | 'Gold' | 'Premium'>('Premium');

  useEffect(() => {
    apiFetch<EcosystemData>('/memberships/ecosystem-overview')
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const guestPlans = (data?.plans ?? []).filter((p) => p.membership_type === 'guest');
  const ownerBenefits = data?.ownerBenefits;

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar transparent />

      {/* 1. Cinematic Membership Hero */}
      <section className="relative overflow-hidden bg-charcoal-obsidian pt-32 pb-24 text-ivory">
        <img
          src="/images/resort-hero.jpg"
          alt="Brindhavanam Botanical Sanctuary"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal-obsidian/85 via-forest-deep/75 to-charcoal-obsidian" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-forest/70 px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.26em] text-gold-light">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <span>Brindhavanam Membership Ecosystem</span>
            </div>
            <h1 className="mt-5 font-serif text-5xl font-semibold leading-tight text-ivory sm:text-6xl">
              Stay More. Experience More.{' '}
              <span className="text-gold-light">Belong to Brindhavanam.</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-stone">
              More than a loyalty card—Brindhavanam Membership unites discerning guests, verified
              property owners, and vetted capital partners within one integrated hospitality
              sanctuary governed by real-time inventory, configurable privileges, and rigorous
              accountability.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/membership/join"
                className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-xs font-semibold uppercase tracking-wider text-charcoal-obsidian transition hover:bg-gold-light"
              >
                <span>Join Guest Membership</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/membership/compare"
                className="inline-flex items-center gap-2 rounded-full border border-ivory/30 bg-charcoal-obsidian/50 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-ivory hover:border-gold hover:text-gold-light"
              >
                <span>Compare All 3 Pathways</span>
              </Link>
              <Link
                to="/membership/verify"
                className="inline-flex items-center gap-2 rounded-full border border-gold/30 px-5 py-3 text-xs font-medium text-gold-light hover:bg-forest/60"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Verify Member Card</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <MembershipSubnav />

      {/* 2. Membership Philosophy */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Ecosystem Philosophy
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
              Three Distinct Ways to Belong to Our Hospitality World
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-charcoal-muted">
              Exceptional hospitality thrives when patrons who savor restorative retreats, property
              custodians who contribute architectural sanctuaries, and institutional capital
              partners collaborate through clear rules, strict privacy boundaries, and transparent
              operational controls.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                'Centralized Benefits Engine tied directly to live reservations',
                'Date-specific Property Availability Calendar protecting guest stays',
                'Multi-role single sign-on without duplicate user accounts',
                'Confidential single-investor governance with zero cross-disclosure',
              ].map((pt) => (
                <div key={pt} className="flex items-start gap-2 rounded-xl border border-stone bg-ivory-paper p-3 text-xs text-forest">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-stone shadow-lg">
              <img
                src="/images/room-villa.jpg"
                alt="Sanctuary Pool Villa at Brindhavanam"
                className="h-80 w-full object-cover sm:h-96"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Three Participation Pathways */}
      <section className="border-y border-stone bg-ivory-warm py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Membership Pathways
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-forest">
              Choose Your Role in Brindhavanam
            </h2>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-3">
            {/* Pathway 1: Property Owner */}
            <div className="flex flex-col rounded-2xl border border-stone bg-ivory-paper p-7 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-forest/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-forest">
                  Pathway 01
                </span>
                <Building2 className="h-5 w-5 text-gold-deep" />
              </div>
              <h3 className="mt-4 font-serif text-3xl font-semibold text-forest">
                Property Owner Membership
              </h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">
                Associate your independent villa, heritage bungalow, or eco-estate with the
                Brindhavanam network. Retain full date-specific calendar control, monitor
                reservation coordination, and protect every confirmed stay.
              </p>
              <ul className="mt-5 space-y-2 border-t border-stone pt-4 text-xs text-forest">
                <li>• Ownership &amp; inspection verification workflow</li>
                <li>• Instant Available ↔ Not Available + date calendar blocking</li>
                <li>• Dedicated Owner Dashboard &amp; performance metrics</li>
              </ul>
              <Link
                to="/membership/owner-register"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-forest px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-forest-soft"
              >
                <span>Register Owner Property</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Pathway 2: Paid Guest Membership */}
            <div className="flex flex-col rounded-2xl border-2 border-gold bg-forest-deep p-7 text-ivory shadow-xl">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-gold/20 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-gold-light">
                  Pathway 02 · Most Popular
                </span>
                <Award className="h-5 w-5 text-gold" />
              </div>
              <h3 className="mt-4 font-serif text-3xl font-semibold text-ivory">
                Guest Membership
              </h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-stone">
                Enroll in Standard, Gold, or Premium tiers for configurable room discounts, dining
                privileges, complimentary wellness experiences, priority booking assistance, and a
                verifiable Digital Membership Card.
              </p>
              <ul className="mt-5 space-y-2 border-t border-ivory/15 pt-4 text-xs text-gold-light">
                <li>• Tiers: Standard · Gold · Premium</li>
                <li>• Automatic benefit calculation on bookings &amp; usage tracking</li>
                <li>• Scannable QR Digital Card &amp; instant tier upgrades</li>
              </ul>
              <Link
                to="/membership/join"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-gold px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-charcoal-obsidian hover:bg-gold-light"
              >
                <span>Enroll in Guest Tier</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Pathway 3: Investor Membership */}
            <div className="flex flex-col rounded-2xl border border-stone bg-ivory-paper p-7 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-forest/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-forest">
                  Pathway 03
                </span>
                <Landmark className="h-5 w-5 text-gold-deep" />
              </div>
              <h3 className="mt-4 font-serif text-3xl font-semibold text-forest">
                Investor Membership
              </h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">
                Designed for individuals, family offices, and business partners seeking formal
                capital participation governed by due diligence, executed legal agreements, and
                isolated investor reporting.
              </p>
              <ul className="mt-5 space-y-2 border-t border-stone pt-4 text-xs text-forest">
                <li>• Formal application, due diligence &amp; proposal approval</li>
                <li>• Supports configured equity, debt, or partnership structures</li>
                <li>• Strict single-investor vault &amp; verified contribution ledger</li>
              </ul>
              <Link
                to="/membership/investor-register"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-forest px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-forest hover:bg-forest hover:text-ivory"
              >
                <span>Submit Investor Application</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Dynamic Guest Membership Tiers from Database */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Live Database Plans · Configured by Management
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-forest">
              Guest Membership Tiers
            </h2>
          </div>
          <Link
            to="/membership/compare"
            className="text-xs font-semibold text-forest hover:text-gold-deep"
          >
            View Pathway Comparison Table →
          </Link>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          {guestPlans.map((plan) => {
            const isGold = plan.tier.toLowerCase() === 'gold';
            const isPremium = plan.tier.toLowerCase() === 'premium';
            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-7 transition ${
                  isPremium
                    ? 'border-gold bg-charcoal-obsidian text-ivory shadow-2xl'
                    : isGold
                    ? 'border-gold/70 bg-forest-deep text-ivory shadow-xl'
                    : 'border-stone bg-ivory-paper text-charcoal shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                    {plan.plan_code}
                  </span>
                  <span className="rounded-full border border-gold/40 px-3 py-0.5 font-mono text-[10px] uppercase text-gold-light">
                    {plan.duration_label}
                  </span>
                </div>
                <h3 className={`mt-3 font-serif text-3xl font-semibold ${isGold || isPremium ? 'text-ivory' : 'text-forest'}`}>
                  {plan.plan_name}
                </h3>
                <p className={`mt-1 text-xs ${isGold || isPremium ? 'text-stone' : 'text-charcoal-muted'}`}>
                  {plan.tagline || plan.description}
                </p>

                <div className="my-5 border-y border-gold/20 py-4">
                  <span className={`font-serif text-4xl font-semibold ${isGold || isPremium ? 'text-gold-light' : 'text-forest'}`}>
                    ₹{Number(plan.price).toLocaleString('en-IN')}
                  </span>
                  <span className={`text-xs ${isGold || isPremium ? 'text-stone' : 'text-charcoal-muted'}`}>
                    {' '}
                    / {plan.duration_label}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5 text-xs">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gold">
                    Configured Benefits Engine Rules
                  </p>
                  {(plan.configuredBenefits && plan.configuredBenefits.length > 0
                    ? plan.configuredBenefits.map((b) => `${b.benefit_name}${b.benefit_value ? ` (${b.benefit_value})` : ''}`)
                    : plan.benefits || []
                  ).map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                      <span className={isGold || isPremium ? 'text-ivory/90' : 'text-charcoal'}>
                        {item}
                      </span>
                    </div>
                  ))}
                </div>

                {plan.eligibility_notes && (
                  <p className={`mt-4 text-[11px] ${isGold || isPremium ? 'text-stone/80' : 'text-charcoal-muted'}`}>
                    <strong>Eligibility:</strong> {plan.eligibility_notes}
                  </p>
                )}

                <div className="mt-6 flex flex-col gap-2">
                  <Link
                    to={`/membership/join?planId=${plan.id}`}
                    className={`rounded-full py-3 text-center text-xs font-semibold uppercase tracking-wider transition ${
                      isGold || isPremium
                        ? 'bg-gold text-charcoal-obsidian hover:bg-gold-light'
                        : 'bg-forest text-ivory hover:bg-forest-soft'
                    }`}
                  >
                    Join Now · {plan.tier}
                  </Link>
                  {!isPremium && (
                    <Link
                      to="/guest/membership"
                      className={`text-center text-[11px] font-medium hover:underline ${
                        isGold ? 'text-gold-light' : 'text-forest'
                      }`}
                    >
                      Existing member? Upgrade from your portal →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5 & 6. Property Owner Benefits & Investor Governance */}
      <section className="border-t border-stone bg-charcoal-obsidian py-20 text-ivory">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="rounded-2xl border border-gold/25 bg-forest-deep p-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
              Pathway 01 · Property Owners
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-ivory">
              Property Owner Network Benefits
            </h2>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {(ownerBenefits?.items ?? []).map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 rounded-xl border border-ivory/10 bg-charcoal-obsidian/60 p-3 text-xs text-stone">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
            {ownerBenefits?.disclaimer && (
              <p className="mt-4 rounded-xl border border-gold/20 bg-charcoal-obsidian/50 p-3 text-[11px] leading-relaxed text-stone/90">
                {ownerBenefits.disclaimer}
              </p>
            )}
            <Link
              to="/membership/owner-register"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light"
            >
              <span>Apply as Property Owner</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-ivory/15 bg-forest-deep/50 p-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
              Pathway 03 · Institutional &amp; Private Capital
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-ivory">
              Structured Investor Governance
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-stone">
              {data?.investorDisclosures?.disclosureNote ||
                'Investor onboarding follows strict due diligence, executed legal documentation, and verified capital contribution tracking without unapproved return claims.'}
            </p>
            <div className="mt-5 space-y-2">
              <p className="font-mono text-[10px] uppercase text-gold-light">Supported Arrangement Structures</p>
              <div className="flex flex-wrap gap-2">
                {(data?.investorDisclosures?.legalStructures ?? []).map((st) => (
                  <span key={st.code} className="rounded-full border border-gold/30 bg-charcoal-obsidian px-3 py-1 text-[11px] text-ivory">
                    {st.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-5 rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-4 text-xs text-stone">
              <strong className="text-gold-light">10-Stage Relationship Discipline:</strong>{' '}
              Application → Management Review → Due Diligence → Proposal → Legal Agreement → Approved
              Contribution → Verification → Active Investor Portal → Periodic Reporting.
            </div>
            <Link
              to="/membership/investor-register"
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-gold px-5 py-2.5 text-xs font-semibold text-gold-light hover:bg-gold hover:text-charcoal-obsidian"
            >
              <span>Submit Investor Application</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Digital Membership Card Preview & 8. How Membership Works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Digital Identity &amp; Verification
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold text-forest">
              Tier-Matched Digital Membership Card
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
              Every active member receives a unique Membership ID and a digitally verifiable QR
              credential. Our QR payload contains solely an opaque verification token—never
              exposing email, phone numbers, or personal identity records.
            </p>
            <div className="mt-5 flex gap-2">
              {(['Standard', 'Gold', 'Premium'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setPreviewTier(tier)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    previewTier === tier
                      ? 'bg-forest text-ivory'
                      : 'border border-stone bg-ivory-paper text-forest hover:border-forest'
                  }`}
                >
                  {tier} Aesthetic
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <DigitalMembershipCard
              previewOnly
              memberName="Karthik Subramanian"
              membershipCode={`BRV-MEM-${previewTier.slice(0, 3).toUpperCase()}-1001`}
              tier={previewTier}
              status="active"
              startDate="2026-10-01"
              expiryDate="2027-10-01"
              qrVerificationToken="BRV-MEM-GLD-1001"
            />
          </div>
        </div>

        {/* 8. How Membership Works */}
        <div className="mt-20 border-t border-stone pt-14">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
            How Membership Works
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-forest">
            Seamless Integration Across Bookings, Calendar &amp; BI
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Layers,
                step: '01 · Select Pathway',
                desc: 'Compare Owner, Guest, or Investor pathways before creating a profile.',
              },
              {
                icon: UserCheck,
                step: '02 · Verify or Checkout',
                desc: 'Guests activate on verified payment; Owners & Investors pass management due diligence.',
              },
              {
                icon: Compass,
                step: '03 · Manage Live Portal',
                desc: 'Access digital QR cards, date-specific availability calendars, or authorized reports.',
              },
              {
                icon: Sparkles,
                step: '04 · Automatic Privileges',
                desc: 'Reservation engine validates eligibility, limits, and non-stacking rules in real time.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="rounded-2xl border border-stone bg-ivory-paper p-5">
                  <Icon className="h-5 w-5 text-gold-deep" />
                  <h3 className="mt-3 font-serif text-xl font-semibold text-forest">{item.step}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* 9. FAQs */}
        <div className="mt-16 rounded-2xl border border-stone bg-ivory-warm p-8">
          <h2 className="font-serif text-3xl font-semibold text-forest">
            Membership Questions &amp; Governance
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {MEMBERSHIP_FAQS.map((f) => (
              <div key={f.q} className="rounded-xl border border-stone bg-ivory-paper p-5">
                <h3 className="font-semibold text-forest">{f.q}</h3>
                <p className="mt-2 text-xs leading-relaxed text-charcoal-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 10. Final CTA */}
        <div className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-gold/40 bg-forest p-8 text-ivory">
          <div>
            <h2 className="font-serif text-3xl font-semibold">Begin Your Brindhavanam Association</h2>
            <p className="mt-1 text-sm text-stone">
              Choose the pathway crafted for your relationship with our sanctuary network.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/membership/join" className="rounded-full bg-gold px-5 py-2.5 text-xs font-semibold text-charcoal-obsidian">
              Join Guest Membership
            </Link>
            <Link to="/membership/owner-register" className="rounded-full border border-ivory/30 px-5 py-2.5 text-xs font-semibold text-ivory">
              Partner Your Property
            </Link>
            <Link to="/membership/investor-register" className="rounded-full border border-gold/40 px-5 py-2.5 text-xs font-semibold text-gold-light">
              Investor Application
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
