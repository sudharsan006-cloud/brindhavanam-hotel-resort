import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CalendarCheck, ClipboardList, Sparkles } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { GUEST_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function GuestDashboard() {
  const [data, setData] = useState<any>(null);
  const [membershipData, setMembershipData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/guest/dashboard').then(setData).catch(() => {});
    apiFetch('/memberships/my').then(setMembershipData).catch(() => {});
  }, []);

  const guest = data?.guest;
  const bookings = data?.bookings || [];
  const activeBooking = bookings.find((b: any) => ['confirmed', 'checked_in', 'pending'].includes(b.status));
  const guestMem = membershipData?.guestMembership;

  return (
    <PortalLayout title="Guest Experience Dashboard" subtitle="Guest Portal" navItems={GUEST_NAV_ITEMS}>
      {!data ? (
        <p className="text-sm text-stone">Loading your hospitality journey...</p>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/30 bg-forest-deep p-5">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-gold">
                {guestMem ? `Brindhavanam ${guestMem.tier} Member · ${guestMem.membership_code}` : 'Brindhavanam Membership Program'}
              </span>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <h2 className="font-serif text-2xl font-semibold text-ivory">
                  {guestMem
                    ? guestMem.plan_name
                    : 'Upgrade Your Stays with Standard, Gold, or Premium Membership'}
                </h2>
                {guestMem && <StatusBadge value={guestMem.status} />}
              </div>
            </div>
            <Link
              to={guestMem ? '/guest/membership' : '/membership/join'}
              className="rounded-full bg-gold px-5 py-2 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light"
            >
              {guestMem ? 'View Digital Card & Benefits →' : 'Explore Membership Plans →'}
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-gold/25 bg-forest-deep p-5">
              <div className="flex items-center justify-between text-gold">
                <span className="font-mono text-[10px] uppercase tracking-wider">Loyalty Tier</span>
                <Award className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-ivory">{guest?.loyalty_tier || 'Explorer'}</p>
              <p className="mt-1 text-xs text-stone">
                {guest?.loyalty_points || 0} points ·{' '}
                <span className="whitespace-nowrap font-mono text-gold-light">{guest?.referral_code}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div className="flex items-center justify-between text-gold-light">
                <span className="font-mono text-[10px] uppercase tracking-wider">Total Reservations</span>
                <CalendarCheck className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-ivory">{bookings.length}</p>
              <p className="mt-1 text-xs text-stone">{guest?.completed_stays_count || 0} completed stays</p>
            </div>
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div className="flex items-center justify-between text-gold-light">
                <span className="font-mono text-[10px] uppercase tracking-wider">Service Requests</span>
                <ClipboardList className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-ivory">{(data.serviceRequests || []).length}</p>
              <p className="mt-1 text-xs text-stone">Concierge &amp; ancillary requests</p>
            </div>
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div className="flex items-center justify-between text-gold-light">
                <span className="font-mono text-[10px] uppercase tracking-wider">Referrals Joined</span>
                <Sparkles className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-ivory">{(data.referrals || []).length}</p>
              <p className="mt-1 text-xs text-stone">Advocacy &amp; repeat rewards</p>
            </div>
          </div>

          {activeBooking && (
            <div className="rounded-2xl border border-gold/30 bg-forest-deep/70 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-gold">
                    Active Stay / Pre-Stay Journey · {activeBooking.booking_ref}
                  </span>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-ivory">
                    {activeBooking.room_name} — {activeBooking.property_name}
                  </h2>
                  <p className="mt-1 text-xs text-stone">
                    {String(activeBooking.check_in_date).slice(0, 10)} → {String(activeBooking.check_out_date).slice(0, 10)} · Channel: {activeBooking.channel_name}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge value={activeBooking.status} />
                  <Link
                    to={`/guest/bookings/${activeBooking.id}`}
                    className="rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian"
                  >
                    Manage Stay &amp; Pre-Arrival
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl font-semibold text-ivory">Recent Bookings</h3>
                <Link to="/guest/bookings" className="text-xs text-gold-light hover:underline">View All</Link>
              </div>
              <div className="mt-4 space-y-2">
                {bookings.slice(0, 4).map((b: any) => (
                  <Link
                    key={b.id}
                    to={`/guest/bookings/${b.id}`}
                    className="flex items-center justify-between rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-3 text-xs hover:border-gold/40"
                  >
                    <div>
                      <p className="font-semibold text-ivory">{b.booking_ref} · {b.room_name}</p>
                      <p className="text-stone/80">{String(b.check_in_date).slice(0, 10)} to {String(b.check_out_date).slice(0, 10)}</p>
                    </div>
                    <StatusBadge value={b.status} />
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl font-semibold text-ivory">Recent Service &amp; Experience Activity</h3>
                <Link to="/guest/service-requests" className="text-xs text-gold-light hover:underline">New Request</Link>
              </div>
              <div className="mt-4 space-y-2">
                {(data.serviceRequests || []).slice(0, 4).map((sr: any) => (
                  <div key={sr.id} className="flex items-center justify-between rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-3 text-xs">
                    <div>
                      <p className="font-semibold text-ivory">{sr.title}</p>
                      <p className="text-stone/80">{sr.request_ref} · {sr.department_name || sr.request_type}</p>
                    </div>
                    <StatusBadge value={sr.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
