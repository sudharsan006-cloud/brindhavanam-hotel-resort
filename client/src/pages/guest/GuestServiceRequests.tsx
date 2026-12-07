import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { GUEST_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import type { AncillaryService } from '../../types';

export function GuestServiceRequests() {
  const [ancillary, setAncillary] = useState<AncillaryService[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [reservationId, setReservationId] = useState('');
  const [ancillaryServiceId, setAncillaryServiceId] = useState('');
  const [requestType, setRequestType] = useState<'ancillary' | 'concierge' | 'transport' | 'special_request' | 'complaint' | 'room_assistance'>('ancillary');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [priority, setPriority] = useState<'normal' | 'high' | 'urgent'>('normal');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    Promise.all([
      apiFetch<AncillaryService[]>('/public/ancillary'),
      apiFetch<any>('/guest/dashboard'),
    ]).then(([anc, dash]) => {
      setAncillary(anc);
      setBookings(dash.bookings || []);
      if (dash.bookings?.[0]) setReservationId(String(dash.bookings[0].id));
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ request_ref: string }>('/guest/service-requests', {
      method: 'POST',
      body: JSON.stringify({
        reservationId: reservationId ? Number(reservationId) : undefined,
        ancillaryServiceId: ancillaryServiceId ? Number(ancillaryServiceId) : undefined,
        requestType,
        title,
        details,
        priority,
      }),
    });
    setStatusMsg(`Service request ${res.request_ref} dispatched to our hospitality team.`);
    setTitle('');
    setDetails('');
  };

  return (
    <PortalLayout title="Request In-Stay & Ancillary Services" subtitle="Guest Experience & Support" navItems={GUEST_NAV_ITEMS}>
      <form onSubmit={handleSubmit} className="max-w-2xl space-y-4 rounded-2xl border border-ivory/10 bg-charcoal p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Linked Reservation</label>
            <select value={reservationId} onChange={(e) => setReservationId(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory">
              <option value="">General Stay / No Specific Ref</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>{b.booking_ref} — {b.room_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Request Category</label>
            <select value={requestType} onChange={(e) => setRequestType(e.target.value as any)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory">
              <option value="ancillary">Ancillary Service (Laundry / Transport / Merchandise)</option>
              <option value="concierge">Concierge Assistance</option>
              <option value="transport">Airport / Local Transport</option>
              <option value="room_assistance">Room Assistance</option>
              <option value="special_request">Special Request</option>
              <option value="complaint">Concern / Complaint Resolution</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Ancillary Catalog Item (Optional)</label>
          <select
            value={ancillaryServiceId}
            onChange={(e) => {
              setAncillaryServiceId(e.target.value);
              const found = ancillary.find((a) => String(a.id) === e.target.value);
              if (found && !title) setTitle(found.name);
            }}
            className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory"
          >
            <option value="">Custom Request (No Catalog Fee)</option>
            {ancillary.map((a) => (
              <option key={a.id} value={a.id}>{a.category}: {a.name} (₹{Number(a.price).toLocaleString('en-IN')})</option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Request Title</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Airport pickup at 18:00" className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory">
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Details</label>
          <textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
        </div>

        <button type="submit" className="rounded-full bg-gold px-6 py-2.5 text-xs font-semibold text-charcoal-obsidian">
          Submit Service Request
        </button>
        {statusMsg && <p className="text-xs text-emerald-300">{statusMsg}</p>}
      </form>
    </PortalLayout>
  );
}
