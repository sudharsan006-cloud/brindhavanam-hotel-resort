import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Property } from '../../types';

export function PartnerPropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    apiFetch<Property[]>('/public/properties').then(setProperties);
  }, []);

  const visible =
    filter === 'all'
      ? properties
      : properties.filter((p) => p.ownership_type === filter);

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Property Network &amp; Aggregation
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
              Owned, Managed &amp; Partner Properties
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-charcoal-muted">
              Every listing transparently declares whether it is owned by Brindhavanam,
              operated under management agreement, or an independently owned partner
              estate verified through our onboarding workflow.
            </p>
          </div>
          <Link
            to="/partner-register"
            className="rounded-full bg-gold px-5 py-2.5 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light"
          >
            Register Partner Property →
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {[
            ['all', 'All Published Properties'],
            ['brindhavanam_owned', 'Brindhavanam Owned'],
            ['brindhavanam_managed', 'Brindhavanam Managed'],
            ['partner_aggregated', 'Partner Network Estates'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium ${
                filter === key
                  ? 'bg-forest text-ivory'
                  : 'border border-stone bg-ivory-paper text-forest'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {visible.map((p) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-stone bg-ivory-paper shadow-sm">
              <img src={p.images?.[0] || '/images/partner-estate.jpg'} alt={p.name} className="h-52 w-full object-cover" />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge value={p.ownership_type} />
                  <span className="inline-flex items-center gap-1 text-xs text-charcoal-muted">
                    <MapPin className="h-3 w-3" /> {p.destination}
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-forest">{p.name}</h2>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">{p.description}</p>
                {p.ownership_type === 'partner_aggregated' && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] text-amber-900">
                    Independently owned partner property · Owner: {p.owner_name || p.owner_contact_name}
                    {p.aggregator_name ? ` · Sourced via ${p.aggregator_name}` : ''}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between border-t border-stone pt-3 text-xs">
                  <span className="font-semibold text-forest">
                    From ₹{Number(p.base_nightly_rate).toLocaleString('en-IN')} / night
                  </span>
                  <Link to={`/rooms?propertyId=${p.id}`} className="font-semibold text-gold-deep hover:text-forest">
                    View Rooms →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
