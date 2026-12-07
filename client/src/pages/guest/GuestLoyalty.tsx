import { useEffect, useState } from 'react';
import { Award, Copy, Users } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { GUEST_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';

export function GuestLoyalty() {
  const [data, setData] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiFetch('/guest/dashboard').then(setData);
  }, []);

  const guest = data?.guest;
  const referrals = data?.referrals || [];

  const copyCode = () => {
    if (!guest?.referral_code) return;
    navigator.clipboard?.writeText(guest.referral_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <PortalLayout title="Loyalty & Referral Advocacy" subtitle="Stage 7 · Repeat Visits & Advocacy" navItems={GUEST_NAV_ITEMS}>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-gold/30 bg-forest-deep p-6">
          <div className="flex items-center gap-2 text-gold">
            <Award className="h-5 w-5" />
            <span className="font-mono text-xs uppercase tracking-wider">Membership Tier</span>
          </div>
          <h2 className="mt-2 font-serif text-4xl font-semibold text-ivory">{guest?.loyalty_tier || 'Explorer'}</h2>
          <p className="mt-2 text-sm text-stone">
            Balance: <strong className="text-gold-light">{guest?.loyalty_points || 0} Points</strong> · Completed Stays: {guest?.completed_stays_count || 0}
          </p>
          <p className="mt-3 text-xs text-stone/80">
            Note: Loyalty accrual rates and tier upgrade thresholds are configurable platform assumptions managed in Business Settings.
          </p>
        </div>

        <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6">
          <div className="flex items-center gap-2 text-gold-light">
            <Users className="h-5 w-5" />
            <span className="font-mono text-xs uppercase tracking-wider">Your Referral Code</span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <code className="rounded-xl border border-gold/40 bg-charcoal-obsidian px-4 py-2 font-mono text-lg text-gold-light">
              {guest?.referral_code || 'BRIND-GUEST'}
            </code>
            <button type="button" onClick={copyCode} className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>
          <p className="mt-3 text-xs text-stone">
            Share this code during Guest Registration to link referrals to your profile.
          </p>
          <div className="mt-4 border-t border-ivory/10 pt-3">
            <p className="text-xs font-semibold text-ivory">Referred Guests ({referrals.length})</p>
            <ul className="mt-2 space-y-1 text-xs text-stone">
              {referrals.map((r: any) => (
                <li key={r.id}>{r.full_name} — {r.loyalty_tier}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
