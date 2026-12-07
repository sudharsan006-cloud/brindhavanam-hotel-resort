import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Property } from '../../types';

export function DestinationsPage() {
  const [properties, setProperties] = useState<Property[]>([]);

  useEffect(() => {
    apiFetch<Property[]>('/public/properties').then(setProperties);
  }, []);

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="border-b border-stone pb-6">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
            Stage 01 · Destination &amp; Property Discovery
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
            Sanctuaries Across Foothills, Coast &amp; Highlands
          </h1>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {properties.map((p) => (
            <div key={p.id} className="overflow-hidden rounded-2xl border border-stone bg-ivory-paper">
              <img src={p.images?.[0] || '/images/resort-hero.jpg'} alt={p.destination} className="h-56 w-full object-cover" />
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-gold-deep">
                    <MapPin className="h-3.5 w-3.5" /> {p.destination}
                  </span>
                  <StatusBadge value={p.ownership_type} />
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-forest">{p.name}</h2>
                <p className="mt-2 text-xs text-charcoal-muted">{p.location_address}</p>
                <p className="mt-2 text-xs text-charcoal-muted">{p.accommodation_summary}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(p.facilities || []).slice(0, 4).map((f) => (
                    <span key={f} className="rounded-full bg-ivory-warm px-2.5 py-0.5 text-[10px] text-forest">{f}</span>
                  ))}
                </div>
                <Link to={`/rooms?propertyId=${p.id}`} className="mt-5 inline-block rounded-full bg-forest px-4 py-2 text-xs font-semibold text-ivory">
                  Check Rooms in {p.destination} →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
