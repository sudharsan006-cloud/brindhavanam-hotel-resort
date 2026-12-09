import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Property } from '../../types';

const PIPELINE_STAGES = [
  'lead',
  'owner_contacted',
  'info_collected',
  'verification',
  'inventory_added',
  'management_approval',
  'published',
  'rejected',
];

export function PartnersNetworkManager({
  mode,
}: {
  mode: 'partners' | 'owners' | 'aggregators';
}) {
  const { user } = useAuth();
  const [properties, setProperties] = useState<Property[]>([]);
  const [owners, setOwners] = useState<any[]>([]);
  const [aggregators, setAggregators] = useState<any[]>([]);
  const [err, setErr] = useState('');

  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');

  const [aggName, setAggName] = useState('');
  const [aggType, setAggType] = useState('aggregator');
  const [aggEmail, setAggEmail] = useState('');
  const [aggRegion, setAggRegion] = useState('');

  const load = () => {
    if (mode === 'partners') {
      apiFetch<Property[]>('/partners/properties').then(setProperties);
    } else if (mode === 'owners') {
      apiFetch<any[]>('/partners/owners').then(setOwners);
    } else {
      apiFetch<any[]>('/partners/aggregators').then(setAggregators);
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const advanceStage = async (id: number, onboardingStage: string) => {
    setErr('');
    try {
      await apiFetch(`/partners/properties/${id}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ onboardingStage }),
      });
      load();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const addOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/partners/owners', {
      method: 'POST',
      body: JSON.stringify({ ownerName, email: ownerEmail, phone: ownerPhone, kycStatus: 'verified' }),
    });
    setOwnerName('');
    setOwnerEmail('');
    setOwnerPhone('');
    load();
  };

  const addAggregator = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/partners/aggregators', {
      method: 'POST',
      body: JSON.stringify({ name: aggName, partnerType: aggType, email: aggEmail, region: aggRegion }),
    });
    setAggName('');
    setAggEmail('');
    setAggRegion('');
    load();
  };

  const titles = {
    partners: ['Partner Properties & Onboarding Pipeline', 'Part 5 · Lead → Owner Contacted → Info → Verification → Inventory → Approval → Published'],
    owners: ['Property Owners Registry', 'Part 5 · Independent & Managed Property Owners'],
    aggregators: ['Aggregators & Social Builders', 'Part 5 · Property Sourcing Network'],
  }[mode];

  return (
    <PortalLayout title={titles[0]} subtitle={titles[1]} navItems={MANAGEMENT_NAV_ITEMS}>
      {err && <p className="mb-4 rounded-xl bg-rose-950/70 p-3 text-xs text-rose-200">{err}</p>}

      {mode === 'partners' && (
        <div className="space-y-4">
          {user && ['partner_owner', 'admin'].includes(user.roleCode) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-forest-deep p-4 text-xs">
              <div>
                <p className="font-mono text-[10px] uppercase text-gold">Property Owner Membership Controls</p>
                <p className="mt-1 text-stone">
                  Manage date-specific availability blocks, Available ↔ Not Available toggles, and private ownership documents in the Owner Portal.
                </p>
              </div>
              <a href="/owner/dashboard" className="rounded-full bg-gold px-4 py-2 font-semibold text-charcoal-obsidian">
                Open Owner Availability Dashboard →
              </a>
            </div>
          )}
          {properties.map((p) => (
            <div key={p.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-gold-light">{p.property_code}</span>
                    <StatusBadge value={p.ownership_type} />
                    <StatusBadge value={p.onboarding_stage || 'lead'} />
                    <StatusBadge value={p.listing_status || 'draft'} />
                  </div>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-ivory">{p.name}</h2>
                  <p className="text-stone">
                    {p.destination} · {p.category} · {p.total_units} units · Owner: {p.owner_name || p.owner_contact_name || 'Brindhavanam'}
                    {p.aggregator_name ? ` · Aggregator: ${p.aggregator_name}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={p.onboarding_stage || 'lead'}
                    onChange={(e) => advanceStage(p.id, e.target.value)}
                    className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory"
                  >
                    {PIPELINE_STAGES.map((st) => (
                      <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                  {user?.roleCode === 'admin' && p.onboarding_stage !== 'published' && (
                    <button type="button" onClick={() => advanceStage(p.id, 'published')} className="rounded-xl bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white">
                      Approve &amp; Publish
                    </button>
                  )}
                  {user?.roleCode === 'admin' && p.onboarding_stage !== 'rejected' && p.ownership_type === 'partner_aggregated' && (
                    <button type="button" onClick={() => advanceStage(p.id, 'rejected')} className="rounded-xl bg-rose-900 px-3 py-1.5 text-xs text-rose-100">
                      Reject
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {mode === 'owners' && (
        <div className="space-y-6">
          <form onSubmit={addOwner} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-4">
            <input type="text" required placeholder="Owner Name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <input type="email" required placeholder="Email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <input type="text" required placeholder="Phone" value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Register Owner</button>
          </form>
          <div className="grid gap-4 md:grid-cols-3">
            {owners.map((o) => (
              <div key={o.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
                <div className="flex justify-between"><strong className="font-serif text-xl text-ivory">{o.owner_name}</strong><StatusBadge value={o.kyc_status} /></div>
                <p className="mt-1 text-stone">{o.company_name || 'Independent Owner'}</p>
                <p className="text-stone/80">{o.email} · {o.phone}</p>
                <p className="mt-2 font-mono text-gold-light">{o.properties_count} linked properties</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'aggregators' && (
        <div className="space-y-6">
          <form onSubmit={addAggregator} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-5">
            <input type="text" required placeholder="Partner / Collective Name" value={aggName} onChange={(e) => setAggName(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <select value={aggType} onChange={(e) => setAggType(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              <option value="aggregator">Aggregator</option>
              <option value="social_builder">Social Builder</option>
              <option value="operator">Operator</option>
              <option value="travel_partner">Travel Partner</option>
            </select>
            <input type="email" required placeholder="Email" value={aggEmail} onChange={(e) => setAggEmail(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <input type="text" placeholder="Region" value={aggRegion} onChange={(e) => setAggRegion(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Add Partner</button>
          </form>
          <div className="grid gap-4 md:grid-cols-3">
            {aggregators.map((a) => (
              <div key={a.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
                <div className="flex justify-between"><strong className="font-serif text-xl text-ivory">{a.name}</strong><StatusBadge value={a.status} /></div>
                <p className="mt-1 font-mono uppercase text-gold-light">{a.partner_type.replace(/_/g, ' ')}</p>
                <p className="text-stone">{a.region} · {a.email}</p>
                <p className="mt-2 font-mono text-stone">{a.active_listings_count} properties in pipeline</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
