import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BedDouble,
  DollarSign,
  Repeat,
  Star,
  TrendingUp,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { HorizontalBarList } from '../../components/ui/Charts';
import type { Property } from '../../types';

export function ManagementDashboard() {
  const { user } = useAuth();
  const endDefault = new Date().toISOString().slice(0, 10);
  const startDefault = new Date(Date.now() - 89 * 86400000).toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(startDefault);
  const [endDate, setEndDate] = useState(endDefault);
  const [propertyId, setPropertyId] = useState('');
  const [properties, setProperties] = useState<Property[]>([]);
  const [data, setData] = useState<any>(null);

  const load = () => {
    const qs = new URLSearchParams({ startDate, endDate });
    if (propertyId) qs.set('propertyId', propertyId);
    apiFetch(`/management/analytics?${qs.toString()}`).then(setData);
  };

  useEffect(() => {
    apiFetch<Property[]>('/public/properties').then(setProperties);
    load();
  }, []);

  const k = data?.kpis;
  const canSeeFinance = user && ['admin', 'finance', 'investor'].includes(user.roleCode);

  return (
    <PortalLayout
      title="Executive Operations & Hospitality BI"
      subtitle="Management Portal"
      navItems={MANAGEMENT_NAV_ITEMS}
    >
      <div className="space-y-6">
        {/* Date Range & Property Filter */}
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-4">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">From</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">To</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Property Scope</label>
            <select
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory"
            >
              <option value="">All Brindhavanam &amp; Partner Properties</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={load}
            className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian"
          >
            Apply Period Filter
          </button>
        </div>

        {/* Success Metrics Grid (Part 10) */}
        {k && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-gold/25 bg-forest-deep p-5">
              <div className="flex items-center justify-between text-gold">
                <span className="font-mono text-[10px] uppercase">Occupancy Rate</span>
                <BedDouble className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-ivory">{k.occupancyRate}%</p>
              <p className="mt-1 text-[11px] text-stone">
                {k.occupiedRoomNights} occupied / {k.availableRoomNights} available room-nights ({k.outOfServiceRooms} OOS excluded)
              </p>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div className="flex items-center justify-between text-gold-light">
                <span className="font-mono text-[10px] uppercase">ADR / RevPAR</span>
                <TrendingUp className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-ivory">
                ₹{Number(k.adr).toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-[11px] text-stone">
                RevPAR: ₹{Number(k.revPar).toLocaleString('en-IN')} · Room Rev: ₹{Number(k.roomRevenue).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div className="flex items-center justify-between text-gold-light">
                <span className="font-mono text-[10px] uppercase">Guest Satisfaction &amp; Reviews</span>
                <Star className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-ivory">
                {k.guestSatisfactionScore} / 5.0
              </p>
              <p className="mt-1 text-[11px] text-stone">
                Online Review Rating: {k.onlineReviewRating} ({k.publishedReviewsCount} published)
              </p>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div className="flex items-center justify-between text-gold-light">
                <span className="font-mono text-[10px] uppercase">Repeat Guest Rate</span>
                <Repeat className="h-4 w-4" />
              </div>
              <p className="mt-2 font-serif text-3xl font-semibold text-ivory">{k.repeatGuestRate}%</p>
              <p className="mt-1 text-[11px] text-stone">
                {k.repeatGuestsCount} of {k.totalCompletedGuests} active guests returned
              </p>
            </div>
          </div>
        )}

        {canSeeFinance && k && (
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-gold/20 bg-charcoal p-5">
              <span className="font-mono text-[10px] uppercase text-gold">Gross Revenue</span>
              <p className="mt-1 font-serif text-2xl font-semibold text-ivory">₹{Number(k.grossRevenue).toLocaleString('en-IN')}</p>
            </div>
            <div className="rounded-2xl border border-gold/20 bg-charcoal p-5">
              <span className="font-mono text-[10px] uppercase text-gold">EBITDA</span>
              <p className="mt-1 font-serif text-2xl font-semibold text-emerald-300">₹{Number(k.ebitda).toLocaleString('en-IN')}</p>
            </div>
            <div className="rounded-2xl border border-gold/20 bg-charcoal p-5">
              <span className="font-mono text-[10px] uppercase text-gold">Net Profit</span>
              <p className="mt-1 font-serif text-2xl font-semibold text-ivory">₹{Number(k.netProfit).toLocaleString('en-IN')}</p>
            </div>
            <div className="rounded-2xl border border-gold/20 bg-charcoal p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase text-gold">Net Profit Margin</span>
                <DollarSign className="h-4 w-4 text-gold" />
              </div>
              <p className="mt-1 font-serif text-2xl font-semibold text-gold-light">{k.netProfitMargin}%</p>
              <Link to="/manage/reports" className="mt-1 inline-block text-[11px] text-gold hover:underline">Open Full P&amp;L →</Link>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-gold" />
                <h2 className="font-serif text-xl font-semibold text-ivory">Reservations by Booking Channel</h2>
              </div>
              <Link to="/manage/reservations" className="text-xs text-gold-light hover:underline">Manage →</Link>
            </div>
            {k && (
              <HorizontalBarList
                items={k.reservationsByChannel.map((c: any) => ({
                  label: c.channel,
                  value: c.revenue,
                  subtitle: `${c.count} bookings`,
                }))}
              />
            )}
          </div>

          <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-gold" />
                <h2 className="font-serif text-xl font-semibold text-ivory">8 Operational Departments &amp; Partner Pipeline</h2>
              </div>
              <Link to="/manage/partners" className="text-xs text-gold-light hover:underline">Partner Pipeline →</Link>
            </div>
            <div className="space-y-2 text-xs">
              {(data?.departmentLoad || []).map((d: any) => (
                <div key={d.name} className="flex items-center justify-between rounded-xl bg-charcoal-obsidian/70 px-3 py-2">
                  <span className="text-ivory">{d.name}</span>
                  <span className="font-mono text-gold-light">{d.open_tickets} active tickets</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
