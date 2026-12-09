import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, MapPin, ShieldAlert } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Room } from '../../types';

export function RoomDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const threeDays = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

  const [checkInDate, setCheckInDate] = useState(searchParams.get('checkIn') || tomorrow);
  const [checkOutDate, setCheckOutDate] = useState(searchParams.get('checkOut') || threeDays);
  const [adults, setAdults] = useState(Number(searchParams.get('guests') || 2));
  const [children, setChildren] = useState(0);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [quote, setQuote] = useState<any>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'ok' | 'err'; text: string; ref?: string } | null>(null);

  useEffect(() => {
    if (user) {
      setGuestName((prev) => prev || user.fullName);
      setGuestEmail((prev) => prev || user.email);
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    apiFetch<Room>(`/public/rooms/${id}`)
      .then(setRoom)
      .catch(() => setRoom(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!room || !checkInDate || !checkOutDate) return;
    apiFetch('/bookings/quote', {
      method: 'POST',
      body: JSON.stringify({ roomId: room.id, checkInDate, checkOutDate }),
    })
      .then(setQuote)
      .catch(() => setQuote(null));
  }, [room, checkInDate, checkOutDate, user]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!room) return;
    setSubmitting(true);
    setFeedbackMsg(null);
    try {
      const res = await apiFetch<{
        message: string;
        reservation: { booking_ref: string };
        billTotal: number;
      }>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          roomId: room.id,
          checkInDate,
          checkOutDate,
          adults,
          children,
          guestName,
          guestEmail,
          guestPhone,
          channelCode: 'website',
          specialRequests,
        }),
      });
      setFeedbackMsg({
        type: 'ok',
        text: `${res.message} Folio estimate (incl. configurable 12% tax): ₹${res.billTotal.toLocaleString('en-IN')}.`,
        ref: res.reservation.booking_ref,
      });
    } catch (err: any) {
      setFeedbackMsg({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const nights = Math.max(
    0,
    Math.round(
      (new Date(checkOutDate).getTime() - new Date(checkInDate).getTime()) /
        86400000
    )
  );

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        {loading ? (
          <p className="text-sm text-charcoal-muted">Loading suite details...</p>
        ) : !room ? (
          <p className="text-sm text-rose-700">Room not found.</p>
        ) : (
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <img
                src={room.images?.[0] || '/images/room-luxury.jpg'}
                alt={room.room_name}
                className="h-80 w-full rounded-2xl object-cover shadow-md sm:h-[420px]"
              />
              <div className="flex flex-wrap items-center gap-2">
                {room.ownership_type && <StatusBadge value={room.ownership_type} />}
                <StatusBadge value={room.status} />
                <span className="inline-flex items-center gap-1 text-xs text-charcoal-muted">
                  <MapPin className="h-3.5 w-3.5" /> {room.property_name} — {room.destination}
                </span>
              </div>
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-gold-deep">
                  {room.tier_group} · Room {room.room_number}
                </p>
                <h1 className="mt-1 font-serif text-4xl font-semibold text-forest">
                  {room.room_name}
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
                  {room.description} {room.category_description}
                </p>
              </div>

              <div className="grid gap-4 rounded-2xl border border-stone bg-ivory-paper p-5 sm:grid-cols-3">
                <div>
                  <p className="font-mono text-[10px] uppercase text-charcoal-muted">Capacity</p>
                  <p className="font-semibold text-forest">Up to {room.guest_capacity} Guests</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-charcoal-muted">Beds</p>
                  <p className="font-semibold text-forest">{room.bed_configuration || `${room.beds_count} Bed(s)`}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-charcoal-muted">Area</p>
                  <p className="font-semibold text-forest">{room.area_sqft || 520} sq.ft</p>
                </div>
              </div>

              <div>
                <h2 className="font-serif text-2xl font-semibold text-forest">Included Amenities</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(room.amenities || []).map((a) => (
                    <div key={a.id} className="flex items-center gap-2 rounded-xl border border-stone bg-ivory-paper px-3 py-2 text-xs text-forest">
                      <CheckCircle2 className="h-4 w-4 text-gold-deep" />
                      <span>{a.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-stone bg-ivory-warm p-5 text-xs text-charcoal-muted">
                <h3 className="font-semibold text-forest">Check-in &amp; Check-out Policies (Configurable)</h3>
                <p className="mt-1">{room.check_in_policy}</p>
                <p className="mt-1">{room.check_out_policy}</p>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="sticky top-24 rounded-2xl border border-stone bg-ivory-paper p-6 shadow-md">
                <div className="flex items-baseline justify-between border-b border-stone pb-4">
                  <div>
                    <span className="font-serif text-3xl font-semibold text-forest">
                      ₹{Number(room.nightly_rate).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-charcoal-muted"> / night</span>
                  </div>
                  <span className="font-mono text-xs text-gold-deep">
                    {nights > 0 ? `${nights} nights` : 'Select dates'}
                  </span>
                </div>

                {room.status === 'out_of_service' || !room.is_bookable ? (
                  <div className="mt-5 rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-800">
                    <div className="flex items-center gap-2 font-semibold">
                      <ShieldAlert className="h-4 w-4" />
                      <span>Room Currently Out of Service</span>
                    </div>
                    <p className="mt-1">
                      This room is flagged as out of service in Housekeeping &amp; Maintenance
                      and cannot accept reservations.
                    </p>
                    <Link to="/rooms" className="mt-3 inline-block font-semibold underline">
                      Browse Available Rooms →
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleBook} className="mt-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Check-In</label>
                        <input
                          type="date"
                          value={checkInDate}
                          onChange={(e) => setCheckInDate(e.target.value)}
                          required
                          className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Check-Out</label>
                        <input
                          type="date"
                          value={checkOutDate}
                          onChange={(e) => setCheckOutDate(e.target.value)}
                          required
                          className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Adults</label>
                        <input
                          type="number"
                          min={1}
                          max={room.guest_capacity}
                          value={adults}
                          onChange={(e) => setAdults(Number(e.target.value))}
                          className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Children</label>
                        <input
                          type="number"
                          min={0}
                          max={3}
                          value={children}
                          onChange={(e) => setChildren(Number(e.target.value))}
                          className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Primary Guest Name</label>
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Email</label>
                        <input
                          type="email"
                          required
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Phone</label>
                        <input
                          type="text"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder="+91 ..."
                          className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Special Requests / Pre-Arrival Notes</label>
                      <textarea
                        rows={2}
                        value={specialRequests}
                        onChange={(e) => setSpecialRequests(e.target.value)}
                        placeholder="Dietary notes, early arrival request, airport pickup..."
                        className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                      />
                    </div>

                    {(room.owner_availability_status && ['not_available', 'temporarily_closed'].includes(room.owner_availability_status)) && (
                      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                        Property owner availability is currently marked{' '}
                        <strong>{room.owner_availability_status.replace(/_/g, ' ')}</strong>. Dates cannot accept new reservations while closed.
                      </div>
                    )}

                    {(room.blockedPropertyDates && room.blockedPropertyDates.length > 0) && (
                      <div className="rounded-xl border border-stone bg-ivory-warm p-3 text-[11px] text-charcoal-muted">
                        <strong>Owner-Blocked Dates:</strong>{' '}
                        {room.blockedPropertyDates.slice(0, 6).map((d) => d.calendar_date).join(', ')}
                        {room.blockedPropertyDates.length > 6 ? '…' : ''}
                      </div>
                    )}

                    {nights > 0 && (
                      <div className="space-y-1.5 rounded-xl bg-ivory-warm p-3 text-xs text-forest">
                        <div className="flex justify-between">
                          <span>Room Subtotal ({nights} nights)</span>
                          <span className="font-mono">₹{(quote?.baseSubtotal ?? nights * Number(room.nightly_rate)).toLocaleString('en-IN')}</span>
                        </div>
                        {quote?.discountAmount > 0 && (
                          <div className="flex justify-between text-emerald-800 font-semibold">
                            <span>{quote.membershipBenefit?.bestBenefitName || `${quote.membershipBenefit?.tier} Privilege`}</span>
                            <span className="font-mono">-₹{Number(quote.discountAmount).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        {quote && (
                          <div className="flex justify-between border-t border-stone pt-1.5 font-semibold">
                            <span>Est. Total (incl. {quote.taxRate}% tax)</span>
                            <span className="font-mono">₹{Number(quote.grandTotal).toLocaleString('en-IN')}</span>
                          </div>
                        )}
                        {quote?.unavailableReason && (
                          <p className="text-[11px] text-rose-700 font-semibold">{quote.unavailableReason}</p>
                        )}
                        <p className="mt-1 text-[10px] text-charcoal-muted">
                          {quote?.membershipBenefit?.eligible
                            ? `Active Membership ${quote.membershipBenefit.membershipCode} benefits evaluated automatically.`
                            : 'Sign in with an active Standard, Gold, or Premium Membership to apply member benefits automatically.'}
                        </p>
                      </div>
                    )}

                    {feedbackMsg && (
                      <div
                        className={`rounded-xl p-3 text-xs ${
                          feedbackMsg.type === 'ok'
                            ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border border-rose-300 bg-rose-50 text-rose-900'
                        }`}
                      >
                        <p>{feedbackMsg.text}</p>
                        {feedbackMsg.ref && user && (
                          <Link to="/guest/bookings" className="mt-1 inline-block font-semibold underline">
                            View in Guest Portal →
                          </Link>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-full bg-forest py-3 text-xs font-semibold uppercase tracking-wider text-ivory transition hover:bg-forest-soft disabled:opacity-60"
                    >
                      {submitting ? 'Confirming Reservation...' : 'Confirm Reservation Request'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
