import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { GUEST_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function GuestBookingDetail() {
  const { id } = useParams();
  const [booking, setBooking] = useState<any>(null);
  const [arrivalEta, setArrivalEta] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [preArrivalNotes, setPreArrivalNotes] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<any>(`/guest/bookings/${id}`).then((b) => {
      setBooking(b);
      setArrivalEta(b.arrival_eta || '');
      setSpecialRequests(b.special_requests || '');
      setPreArrivalNotes(b.pre_arrival_notes || '');
    });
  };

  useEffect(() => {
    load();
  }, [id]);

  const savePreArrival = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch(`/guest/bookings/${id}/pre-arrival`, {
      method: 'PATCH',
      body: JSON.stringify({ arrivalEta, specialRequests, preArrivalNotes }),
    });
    setMsg('Pre-arrival preferences saved for Front Office check-in preparation.');
    load();
  };

  const handleCancel = async () => {
    await apiFetch(`/guest/bookings/${id}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ reason: 'Guest requested cancellation via Guest Portal' }),
    });
    setMsg('Reservation cancelled.');
    load();
  };

  return (
    <PortalLayout title="Booking & Pre-Stay Details" subtitle="Guest Portal" navItems={GUEST_NAV_ITEMS}>
      {!booking ? (
        <p className="text-sm text-stone">Loading reservation...</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-ivory/10 bg-charcoal p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-sm text-gold-light">{booking.booking_ref}</span>
              <StatusBadge value={booking.status} />
            </div>
            <h2 className="font-serif text-3xl font-semibold text-ivory">
              {booking.room_name} — {booking.property_name}
            </h2>
            <p className="text-xs text-stone">
              {String(booking.check_in_date).slice(0, 10)} → {String(booking.check_out_date).slice(0, 10)} · {booking.nights} Nights · Source: {booking.channel_name}
            </p>
            <div className="rounded-xl bg-charcoal-obsidian/70 p-4 text-xs text-stone">
              <p><strong className="text-ivory">Check-in Policy:</strong> {booking.check_in_policy}</p>
              <p className="mt-1"><strong className="text-ivory">Check-out Policy:</strong> {booking.check_out_policy}</p>
              <p className="mt-1"><strong className="text-ivory">Pre-Stay Status:</strong> {booking.pre_arrival_status}</p>
            </div>

            <div className="rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-4 text-xs">
              <h3 className="font-semibold text-gold-light">Folio Summary ({booking.bill_number})</h3>
              <div className="mt-2 space-y-1 text-stone">
                <div className="flex justify-between"><span>Room Charges</span><span>₹{Number(booking.room_charges || 0).toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between"><span>Ancillary Services</span><span>₹{Number(booking.ancillary_charges || 0).toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between"><span>Tax (Configurable Assumption)</span><span>₹{Number(booking.tax_amount || 0).toLocaleString('en-IN')}</span></div>
                <div className="flex justify-between border-t border-ivory/10 pt-2 font-semibold text-ivory">
                  <span>Total Folio</span><span>₹{Number(booking.bill_total || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-emerald-300">
                  <span>Recorded Paid</span><span>₹{Number(booking.bill_paid || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {['pending', 'confirmed'].includes(booking.status) && (
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-full border border-rose-500/40 px-4 py-2 text-xs text-rose-300 hover:bg-rose-950/60"
              >
                Cancel Reservation
              </button>
            )}
          </div>

          <form onSubmit={savePreArrival} className="space-y-4 rounded-2xl border border-ivory/10 bg-charcoal p-6 lg:col-span-5">
            <h3 className="font-serif text-2xl font-semibold text-ivory">Stage 4 · Pre-Stay Preparation</h3>
            <p className="text-xs text-stone">Share your arrival window and custom requests before check-in.</p>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Expected Arrival Time</label>
              <input type="text" placeholder="e.g. 15:30 PM" value={arrivalEta} onChange={(e) => setArrivalEta(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Special Requests</label>
              <textarea rows={3} value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Pre-Arrival Notes (Transfer / Dietary)</label>
              <textarea rows={2} value={preArrivalNotes} onChange={(e) => setPreArrivalNotes(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
            </div>
            <button type="submit" className="w-full rounded-full bg-gold py-2.5 text-xs font-semibold text-charcoal-obsidian">
              Update Pre-Arrival Details
            </button>
            {msg && <p className="text-xs text-emerald-300">{msg}</p>}
          </form>
        </div>
      )}
    </PortalLayout>
  );
}
