import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { GUEST_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function GuestBookings() {
  const [bookings, setBookings] = useState<any[]>([]);

  useEffect(() => {
    apiFetch<any>('/guest/dashboard').then((d) => setBookings(d.bookings || []));
  }, []);

  return (
    <PortalLayout title="My Bookings" subtitle="Centralized Reservation History" navItems={GUEST_NAV_ITEMS}>
      <div className="space-y-4">
        {bookings.length === 0 ? (
          <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6 text-sm text-stone">
            No bookings found yet. <Link to="/rooms" className="text-gold-light underline">Explore rooms</Link>.
          </div>
        ) : (
          bookings.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-gold-light">{b.booking_ref}</span>
                  <StatusBadge value={b.status} />
                  <StatusBadge value={b.ownership_type} />
                </div>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-ivory">{b.room_name} ({b.room_number})</h2>
                <p className="text-xs text-stone">{b.property_name} · {String(b.check_in_date).slice(0, 10)} → {String(b.check_out_date).slice(0, 10)} ({b.nights} nights)</p>
                <p className="mt-1 text-[11px] text-stone/75">Booking Channel: {b.channel_name} · Payment Status: {b.payment_status}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-mono text-lg text-gold-light">₹{Number(b.bill_total || b.total_amount).toLocaleString('en-IN')}</p>
                  <p className="text-[11px] text-stone">Paid: ₹{Number(b.bill_paid || 0).toLocaleString('en-IN')}</p>
                </div>
                <Link to={`/guest/bookings/${b.id}`} className="rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">
                  Booking Details
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </PortalLayout>
  );
}
