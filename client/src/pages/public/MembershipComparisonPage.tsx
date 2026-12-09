import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Building2, Landmark } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { MembershipSubnav } from '../../components/navigation/MembershipSubnav';
import type { MembershipPlan } from '../../types';

function cleanArrows(txt: string): string {
  return String(txt || '').replace(/->/g, '→');
}

export function MembershipComparisonPage() {
  const [data, setData] = useState<{
    plans: MembershipPlan[];
    comparisonMatrix: Array<{ dimension: string; owner: string; guest: string; investor: string }>;
  } | null>(null);

  useEffect(() => {
    apiFetch<any>('/memberships/ecosystem-overview')
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const guestPlans = (data?.plans ?? []).filter((p) => p.membership_type === 'guest');
  const rows = data?.comparisonMatrix ?? [];

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <div className="pt-[60px]">
        <MembershipSubnav />
      </div>
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
          Membership Pathways Comparison
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
          Understand Every Brindhavanam Relationship
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-charcoal-muted">
          Compare Property Owner Membership, Paid Guest Membership (Standard / Gold / Premium), and
          Investor Membership before selecting your registration workflow. Comparison parameters and
          pricing remain dynamically configured by management.
        </p>

        {/* Pathway Quick Summaries + CTAs */}
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="flex flex-col rounded-2xl border border-stone bg-ivory-paper p-6">
            <Building2 className="h-5 w-5 text-gold-deep" />
            <h2 className="mt-3 font-serif text-2xl font-semibold text-forest">Property Owner</h2>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">
              For property owners contributing verified accommodation inventory while controlling date-specific availability.
            </p>
            <Link
              to="/membership/owner-register"
              className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-ivory"
            >
              <span>Owner Registration</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-col rounded-2xl border border-gold bg-forest-deep p-6 text-ivory">
            <Award className="h-5 w-5 text-gold" />
            <h2 className="mt-3 font-serif text-2xl font-semibold">Guest Membership</h2>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-stone">
              For patrons paying an annual membership fee for hospitality discounts, dining benefits, and priority service.
            </p>
            <Link
              to="/membership/join"
              className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian"
            >
              <span>Join Guest Tier</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-col rounded-2xl border border-stone bg-ivory-paper p-6">
            <Landmark className="h-5 w-5 text-gold-deep" />
            <h2 className="mt-3 font-serif text-2xl font-semibold text-forest">Investor Membership</h2>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">
              For approved individuals or organizations participating under a formally reviewed capital agreement.
            </p>
            <Link
              to="/membership/investor-register"
              className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-forest px-4 py-2 text-xs font-semibold text-forest hover:bg-forest hover:text-ivory"
            >
              <span>Investor Application</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Desktop & Tablet Table */}
        <div className="mt-12 hidden overflow-hidden rounded-2xl border border-stone bg-ivory-paper shadow-sm md:block">
          <div className="border-b border-stone bg-forest px-6 py-4 text-ivory">
            <h2 className="font-serif text-2xl font-semibold">
              Side-by-Side Pathway Governance Matrix
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone bg-ivory-warm text-forest">
                  <th className="px-5 py-3.5 font-mono uppercase tracking-wider">Dimension</th>
                  <th className="px-5 py-3.5 font-serif text-base">Property Owner Membership</th>
                  <th className="px-5 py-3.5 font-serif text-base">Guest Membership</th>
                  <th className="px-5 py-3.5 font-serif text-base">Investor Membership</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone">
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-ivory">
                    <td className="px-5 py-4 font-semibold text-forest">{r.dimension}</td>
                    <td className="px-5 py-4 text-charcoal-muted">{cleanArrows(r.owner)}</td>
                    <td className="px-5 py-4 text-charcoal-muted">{cleanArrows(r.guest)}</td>
                    <td className="px-5 py-4 text-charcoal-muted">{cleanArrows(r.investor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Stacked Comparison Cards (Zero Horizontal Overflow on 390px) */}
        <div className="mt-10 space-y-4 md:hidden">
          <h2 className="font-serif text-2xl font-semibold text-forest">
            Side-by-Side Pathway Governance Matrix
          </h2>
          {rows.map((r, i) => (
            <div key={i} className="rounded-2xl border border-stone bg-ivory-paper p-4 text-xs space-y-2.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-gold-deep">
                {r.dimension}
              </p>
              <div className="rounded-xl bg-ivory p-2.5">
                <p className="font-semibold text-forest">Property Owner</p>
                <p className="mt-0.5 text-charcoal-muted">{cleanArrows(r.owner)}</p>
              </div>
              <div className="rounded-xl bg-forest-deep p-2.5 text-ivory">
                <p className="font-semibold text-gold-light">Guest Membership</p>
                <p className="mt-0.5 text-stone">{cleanArrows(r.guest)}</p>
              </div>
              <div className="rounded-xl bg-ivory p-2.5">
                <p className="font-semibold text-forest">Investor Membership</p>
                <p className="mt-0.5 text-charcoal-muted">{cleanArrows(r.investor)}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Live Guest Tiers Matrix */}
        {guestPlans.length > 0 && (
          <div className="mt-12 rounded-2xl border border-stone bg-ivory-paper p-6">
            <h2 className="font-serif text-2xl font-semibold text-forest">
              Guest Membership Pricing &amp; Duration (Live Configuration)
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {guestPlans.map((p) => (
                <div key={p.id} className="rounded-xl border border-stone bg-ivory p-4 text-xs">
                  <p className="font-mono text-[10px] uppercase text-gold-deep">{p.tier}</p>
                  <p className="mt-1 font-serif text-2xl font-semibold text-forest">
                    ₹{Number(p.price).toLocaleString('en-IN')}
                  </p>
                  <p className="text-charcoal-muted">{p.duration_label}</p>
                  <Link
                    to={`/membership/join?planId=${p.id}`}
                    className="mt-3 inline-block font-semibold text-forest hover:text-gold-deep hover:underline"
                  >
                    Enroll in {p.tier} →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
