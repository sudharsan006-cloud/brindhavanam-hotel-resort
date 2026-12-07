import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { HorizontalBarList, MonthlyComparisonChart } from '../../components/ui/Charts';
import type { Property } from '../../types';

export function AnalyticsFinancialReportsManager({
  mode,
}: {
  mode: 'analytics' | 'reports';
}) {
  const { user } = useAuth();
  const endDefault = new Date().toISOString().slice(0, 10);
  const startDefault = new Date(Date.now() - 89 * 86400000).toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(startDefault);
  const [endDate, setEndDate] = useState(endDefault);
  const [propertyId, setPropertyId] = useState('');
  const [properties, setProperties] = useState<Property[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [financials, setFinancials] = useState<any>(null);
  const [err, setErr] = useState('');

  // Revenue & Expense Entry forms
  const [revPillar, setRevPillar] = useState('room_accommodation');
  const [revDesc, setRevDesc] = useState('');
  const [revAmt, setRevAmt] = useState('');
  const [expGroup, setExpGroup] = useState('operating');
  const [expCat, setExpCat] = useState('Operations');
  const [expDesc, setExpDesc] = useState('');
  const [expAmt, setExpAmt] = useState('');

  const load = () => {
    setErr('');
    const qs = new URLSearchParams({ startDate, endDate });
    if (propertyId) qs.set('propertyId', propertyId);
    if (mode === 'analytics') {
      apiFetch(`/management/analytics?${qs.toString()}`).then(setAnalytics).catch((e) => setErr(e.message));
    } else {
      apiFetch(`/management/financials?${qs.toString()}`).then(setFinancials).catch((e) => setErr(e.message));
    }
  };

  useEffect(() => {
    apiFetch<Property[]>('/public/properties').then(setProperties);
    load();
  }, [mode]);

  const addRevenue = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/management/financials/revenue', {
      method: 'POST',
      body: JSON.stringify({
        pillar: revPillar,
        description: revDesc,
        amount: Number(revAmt),
        propertyId: propertyId ? Number(propertyId) : 1,
      }),
    });
    setRevDesc('');
    setRevAmt('');
    load();
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/management/financials/expenses', {
      method: 'POST',
      body: JSON.stringify({
        costGroup: expGroup,
        category: expCat,
        description: expDesc,
        amount: Number(expAmt),
        propertyId: propertyId ? Number(propertyId) : 1,
      }),
    });
    setExpDesc('');
    setExpAmt('');
    load();
  };

  const saveReportSnapshot = async () => {
    await apiFetch('/management/financials/reports', {
      method: 'POST',
      body: JSON.stringify({
        reportName: `P&L Statement (${startDate} to ${endDate})`,
        startDate,
        endDate,
        propertyId: propertyId ? Number(propertyId) : undefined,
      }),
    });
    load();
  };

  const canWriteFinance = user && ['admin', 'finance'].includes(user.roleCode);
  const k = analytics?.kpis;
  const f = financials?.summary;

  return (
    <PortalLayout
      title={mode === 'analytics' ? 'Hospitality Success Metrics & BI' : 'Financial Statements (EBITDA & Net Profit)'}
      subtitle={mode === 'analytics' ? 'Part 10 · Occupancy, ADR, RevPAR, Satisfaction & Repeat Rate' : 'Part 7 · Revenue Pillars, Operating Costs, EBITDA & Net Profit'}
      navItems={MANAGEMENT_NAV_ITEMS}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-4">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Start Date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">End Date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Property</label>
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory">
              <option value="">All Properties</option>
              {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <button type="button" onClick={load} className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">
            Recalculate Metrics
          </button>
          {mode === 'reports' && canWriteFinance && (
            <button type="button" onClick={saveReportSnapshot} className="rounded-xl border border-gold/40 px-4 py-2 text-xs text-gold-light">
              Archive Financial Report Snapshot
            </button>
          )}
        </div>

        {err && <p className="rounded-xl bg-rose-950/70 p-4 text-xs text-rose-200">{err}</p>}

        {mode === 'analytics' && k && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Occupancy Rate', `${k.occupancyRate}%`, `${k.occupiedRoomNights} / ${k.availableRoomNights} room nights`],
              ['ADR (Average Daily Rate)', `₹${Number(k.adr).toLocaleString('en-IN')}`, 'Room Revenue / Occupied Nights'],
              ['RevPAR', `₹${Number(k.revPar).toLocaleString('en-IN')}`, 'Room Revenue / Available Room Nights'],
              ['Guest Satisfaction Score', `${k.guestSatisfactionScore} / 5.0`, `${k.eligibleFeedbackCount} eligible stay reviews`],
              ['Repeat Guest Rate', `${k.repeatGuestRate}%`, `${k.repeatGuestsCount} repeat of ${k.totalCompletedGuests} guests`],
              ['Online Review Rating', `${k.onlineReviewRating} / 5.0`, `${k.publishedReviewsCount} published reviews`],
            ].map(([label, val, note]) => (
              <div key={label} className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <p className="font-mono text-[10px] uppercase text-gold">{label}</p>
                <p className="mt-2 font-serif text-3xl font-semibold text-ivory">{val}</p>
                <p className="mt-1 text-xs text-stone">{note}</p>
              </div>
            ))}
          </div>
        )}

        {mode === 'reports' && f && (
          <>
            {/* Core Financial Equation Display */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <p className="font-mono text-[10px] uppercase text-gold">Revenue (Gross Sales)</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-ivory">₹{f.grossRevenue.toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <p className="font-mono text-[10px] uppercase text-rose-300">− Operating Costs</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-rose-200">₹{f.operatingCosts.toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-2xl border border-gold/30 bg-forest-deep p-5">
                <p className="font-mono text-[10px] uppercase text-gold-light">= EBITDA (Operating Profit)</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-emerald-300">₹{f.ebitda.toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <p className="font-mono text-[10px] uppercase text-stone">− Depr. &amp; Financing</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-stone">
                  ₹{(f.depreciationCosts + f.financingCosts).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="rounded-2xl border border-gold/40 bg-charcoal p-5">
                <p className="font-mono text-[10px] uppercase text-gold">= Net Profit ({f.netProfitMargin}%)</p>
                <p className="mt-1 font-serif text-2xl font-semibold text-gold-light">₹{f.netProfit.toLocaleString('en-IN')}</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6">
                <h2 className="mb-4 font-serif text-xl font-semibold text-ivory">Revenue by Business Pillar</h2>
                <HorizontalBarList
                  items={f.revenueByPillar.map((r: any) => ({
                    label: r.label,
                    value: r.total,
                    subtitle: `${r.sharePercent}%`,
                  }))}
                />
              </div>
              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6">
                <h2 className="mb-4 font-serif text-xl font-semibold text-ivory">Operating Costs by Category</h2>
                <HorizontalBarList
                  items={f.operatingCostsByCategory.map((c: any) => ({
                    label: c.category,
                    value: c.total,
                  }))}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6">
              <h2 className="mb-4 font-serif text-xl font-semibold text-ivory">Monthly P&amp;L Progression</h2>
              <MonthlyComparisonChart data={f.monthlyTrend} />
            </div>

            {canWriteFinance && (
              <div className="grid gap-6 lg:grid-cols-2">
                <form onSubmit={addRevenue} className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5">
                  <h3 className="font-serif text-xl font-semibold text-ivory">Record Pillar Revenue</h3>
                  <select value={revPillar} onChange={(e) => setRevPillar(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
                    <option value="room_accommodation">Room Accommodation</option>
                    <option value="food_beverage">Food &amp; Beverage</option>
                    <option value="events_banquets">Events &amp; Banquets</option>
                    <option value="leisure_experiences">Leisure &amp; Experiences</option>
                    <option value="packages_partnerships">Packages &amp; Partnerships</option>
                    <option value="ancillary">Ancillary Revenue</option>
                  </select>
                  <input type="text" required placeholder="Description" value={revDesc} onChange={(e) => setRevDesc(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
                  <input type="number" required min={1} placeholder="Amount (INR)" value={revAmt} onChange={(e) => setRevAmt(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
                  <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Record Revenue</button>
                </form>

                <form onSubmit={addExpense} className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5">
                  <h3 className="font-serif text-xl font-semibold text-ivory">Record Cost / Expense</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={expGroup} onChange={(e) => {
                      const g = e.target.value;
                      setExpGroup(g);
                      if (g === 'depreciation') setExpCat('Depreciation');
                      else if (g === 'financing') setExpCat('Financing Costs');
                      else setExpCat('Operations');
                    }} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
                      <option value="operating">Operating Cost</option>
                      <option value="depreciation">Depreciation</option>
                      <option value="financing">Financing Cost</option>
                    </select>
                    <select value={expCat} onChange={(e) => setExpCat(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
                      <option>Operations</option>
                      <option>Payroll</option>
                      <option>Marketing</option>
                      <option>Administration</option>
                      <option>Depreciation</option>
                      <option>Financing Costs</option>
                    </select>
                  </div>
                  <input type="text" required placeholder="Description" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
                  <input type="number" required min={1} placeholder="Amount (INR)" value={expAmt} onChange={(e) => setExpAmt(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
                  <button type="submit" className="rounded-xl bg-rose-800 px-4 py-2 text-xs font-semibold text-white">+ Record Cost</button>
                </form>
              </div>
            )}
          </>
        )}
      </div>
    </PortalLayout>
  );
}
