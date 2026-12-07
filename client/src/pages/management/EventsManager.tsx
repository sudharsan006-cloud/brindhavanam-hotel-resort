import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function EventsManager() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<Record<number, string>>({});

  const load = () => {
    apiFetch<any[]>('/operations/event-bookings').then(setBookings);
  };

  useEffect(() => {
    load();
  }, []);

  const updateEvent = async (id: number, status: string) => {
    const quotedAmount = quotes[id] ? Number(quotes[id]) : undefined;
    await apiFetch(`/operations/event-bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        quotedAmount,
        quotationNotes: quotedAmount ? `Quotation issued at ₹${quotedAmount.toLocaleString('en-IN')}` : undefined,
      }),
    });
    load();
  };

  return (
    <PortalLayout title="Events & Banquets Dashboard" subtitle="Pillar 3 · Enquiries, Quotations & Venue Tracking" navItems={MANAGEMENT_NAV_ITEMS}>
      <div className="space-y-4">
        {bookings.map((b) => (
          <div key={b.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gold-light">{b.enquiry_ref}</span>
                  <StatusBadge value={b.status} />
                </div>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-ivory">
                  {b.event_type} — {b.venue_name}
                </h2>
                <p className="text-stone">
                  Organizer: {b.organizer_name} ({b.organizer_email}) · {String(b.event_date).slice(0, 10)} · {b.expected_guests} guests
                </p>
                {b.requirements && <p className="mt-1 text-stone/80">Requirements: {b.requirements}</p>}
              </div>
              <div className="text-right">
                <p className="font-mono text-sm text-gold-light">
                  {b.quoted_amount ? `Quoted: ₹${Number(b.quoted_amount).toLocaleString('en-IN')}` : `Base Rate: ₹${Number(b.base_rate).toLocaleString('en-IN')}`}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ivory/10 pt-3">
              <input
                type="number"
                placeholder="Quote Amount (INR)"
                value={quotes[b.id] ?? (b.quoted_amount || '')}
                onChange={(e) => setQuotes((p) => ({ ...p, [b.id]: e.target.value }))}
                className="w-40 rounded-lg border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory"
              />
              <button type="button" onClick={() => updateEvent(b.id, 'quoted')} className="rounded-lg bg-indigo-800 px-3 py-1.5 text-xs text-white">
                Issue Quotation
              </button>
              <button type="button" onClick={() => updateEvent(b.id, 'confirmed')} className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs text-white">
                Confirm &amp; Post Revenue
              </button>
              <button type="button" onClick={() => updateEvent(b.id, 'completed')} className="rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-charcoal-obsidian">
                Mark Completed
              </button>
            </div>
          </div>
        ))}
      </div>
    </PortalLayout>
  );
}
