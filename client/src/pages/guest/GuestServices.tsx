import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { GUEST_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function GuestServices() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/guest/dashboard').then(setData);
  }, []);

  return (
    <PortalLayout title="My Services & Experiences" subtitle="In-Stay Activity" navItems={GUEST_NAV_ITEMS}>
      <div className="mb-4 flex justify-end">
        <Link to="/guest/service-requests" className="rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">
          + Request New Service
        </Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
          <h2 className="font-serif text-xl font-semibold text-ivory">Service &amp; Concierge Tickets</h2>
          <div className="mt-4 space-y-2">
            {(data?.serviceRequests || []).map((sr: any) => (
              <div key={sr.id} className="rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                <div className="flex justify-between"><span className="font-mono text-gold-light">{sr.request_ref}</span><StatusBadge value={sr.status} /></div>
                <p className="mt-1 font-semibold text-ivory">{sr.title}</p>
                <p className="text-stone/80">{sr.details}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
          <h2 className="font-serif text-xl font-semibold text-ivory">Food &amp; Beverage Orders</h2>
          <div className="mt-4 space-y-2">
            {(data?.diningOrders || []).map((o: any) => (
              <div key={o.id} className="rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                <div className="flex justify-between"><span className="font-mono text-gold-light">{o.order_ref}</span><StatusBadge value={o.status} /></div>
                <p className="mt-1 font-semibold text-ivory">{o.order_type.replace(/_/g, ' ')}</p>
                <p className="text-stone/80">{o.dining_venue} · ₹{Number(o.total_amount).toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
          <h2 className="font-serif text-xl font-semibold text-ivory">Leisure &amp; Wellness</h2>
          <div className="mt-4 space-y-2">
            {(data?.experienceBookings || []).map((eb: any) => (
              <div key={eb.id} className="rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                <div className="flex justify-between"><span className="font-mono text-gold-light">{eb.booking_ref}</span><StatusBadge value={eb.status} /></div>
                <p className="mt-1 font-semibold text-ivory">{eb.experience_title}</p>
                <p className="text-stone/80">{String(eb.scheduled_date).slice(0, 10)} at {eb.time_slot} ({eb.participants} guests)</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
