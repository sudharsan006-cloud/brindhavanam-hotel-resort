import { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  PlusCircle,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Upload,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDocType, toTitleLabel } from '../../utils/formatters';

type OwnerTab =
  | 'availability'
  | 'overview'
  | 'reservations'
  | 'performance'
  | 'add_property'
  | 'documents'
  | 'profile';

export function OwnerDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<OwnerTab>('availability');
  const [selectedOwnerUserId, setSelectedOwnerUserId] = useState<string>('');
  const [selectedPropertyId, setSelectedPropertyId] = useState<number>(0);

  const [blockFrom, setBlockFrom] = useState(new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10));
  const [blockTo, setBlockTo] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [calStatus, setCalStatus] = useState<'blocked' | 'not_available' | 'partially_available' | 'available'>('blocked');
  const [calReason, setCalReason] = useState('Owner scheduled property hold');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add property state
  const [propName, setPropName] = useState('');
  const [propType, setPropType] = useState('Boutique Villa');
  const [propLocation, setPropLocation] = useState('');
  const [propAddress, setPropAddress] = useState('');
  const [roomsCount, setRoomsCount] = useState(3);
  const [capacity, setCapacity] = useState(6);
  const [rate, setRate] = useState(9000);
  const [desc, setDesc] = useState('');

  // Add document state
  const [docType, setDocType] = useState<'title_deed' | 'tax_receipt' | 'noc_fire_safety' | 'identity_kyc' | 'bank_mandate' | 'other'>('title_deed');
  const [docTitle, setDocTitle] = useState('');
  const [docRef, setDocRef] = useState('');
  const [docFileName, setDocFileName] = useState('');

  const load = (ownerUid?: string) => {
    const uid = ownerUid !== undefined ? ownerUid : selectedOwnerUserId;
    const qs = uid ? `?ownerUserId=${uid}` : '';
    apiFetch(`/owner/dashboard${qs}`)
      .then((res: any) => {
        setData(res);
        if (res.properties?.length > 0) {
          setSelectedPropertyId((prev) =>
            res.properties.some((p: any) => p.id === prev) ? prev : res.properties[0].id
          );
        }
      })
      .catch(() => setData(null));
  };

  useEffect(() => {
    load('');
  }, []);

  const properties: any[] = data?.properties || [];
  const selectedProp = properties.find((p) => p.id === selectedPropertyId) || properties[0];

  const switchTab = (next: OwnerTab) => {
    setMsg(null);
    setTab(next);
  };

  const switchAvailability = async (
    propertyId: number,
    status: 'available' | 'not_available' | 'partially_available' | 'temporarily_closed'
  ) => {
    setMsg(null);
    try {
      const res: any = await apiFetch(`/owner/properties/${propertyId}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setMsg({ type: 'ok', text: res.message });
      load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const applyCalendarRange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProp) return;
    setMsg(null);
    try {
      const res: any = await apiFetch(`/owner/properties/${selectedProp.id}/calendar`, {
        method: 'POST',
        body: JSON.stringify({
          dateFrom: blockFrom,
          dateTo: blockTo,
          status: calStatus,
          reason: calReason,
        }),
      });
      const prot = res.protectedReservations?.length || 0;
      setMsg({
        type: 'ok',
        text: `${res.message}${prot > 0 ? ` (${prot} existing confirmed reservation(s) overlap and remain protected.)` : ''}`,
      });
      load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const toggleSingleCalendarDate = async (dateStr: string, currentlyBlocked: boolean) => {
    if (!selectedProp) return;
    setMsg(null);
    const nextStatus = currentlyBlocked ? 'available' : 'blocked';
    const res: any = await apiFetch(`/owner/properties/${selectedProp.id}/calendar`, {
      method: 'POST',
      body: JSON.stringify({
        dates: [dateStr],
        status: nextStatus,
        reason: currentlyBlocked ? 'Re-opened by owner' : 'Blocked via Owner Calendar',
      }),
    });
    setMsg({ type: 'ok', text: res.message });
    load();
  };

  const submitAddProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      const created: any = await apiFetch('/owner/properties', {
        method: 'POST',
        body: JSON.stringify({
          propertyName: propName,
          propertyType: propType,
          propertyLocation: propLocation,
          locationAddress: propAddress,
          numberOfRooms: roomsCount,
          accommodationCapacity: capacity,
          expectedPrice: rate,
          propertyDescription: desc,
        }),
      });
      setPropName('');
      setPropLocation('');
      setPropAddress('');
      setDesc('');
      setMsg({ type: 'ok', text: `Submitted ${created.name} (${created.property_code}) for verification review.` });
      setTab('overview');
      load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const submitDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProp) return;
    setMsg(null);
    try {
      await apiFetch(`/owner/properties/${selectedProp.id}/documents`, {
        method: 'POST',
        body: JSON.stringify({
          documentType: docType,
          documentTitle: docTitle,
          documentRefNumber: docRef || undefined,
          fileName: docFileName || undefined,
        }),
      });
      setDocTitle('');
      setDocRef('');
      setDocFileName('');
      setMsg({ type: 'ok', text: 'Ownership verification document uploaded privately for management review.' });
      load();
    } catch (err: any) {
      setMsg({ type: 'err', text: err.message });
    }
  };

  const today = new Date();
  const next35Days = Array.from({ length: 35 }).map((_, i) => {
    const d = new Date(today.getTime() + i * 86400000);
    return d.toISOString().slice(0, 10);
  });

  const calMap = new Map<string, any>();
  for (const row of (data?.calendarEntries || []).filter((c: any) => c.property_id === selectedProp?.id)) {
    calMap.set(row.date_str, row);
  }
  const propReservations = (data?.reservations || []).filter((r: any) => r.property_id === selectedProp?.id);

  const m = data?.metrics;

  return (
    <PortalLayout
      title="Property Owner Membership Dashboard"
      subtitle="Inventory Control, Date-Specific Availability Calendar & Performance"
      navItems={MANAGEMENT_NAV_ITEMS}
    >
      {!data ? (
        <p className="text-sm text-stone">Loading Property Owner Dashboard...</p>
      ) : (
        <div className="space-y-6">
          {/* Admin Owner Selector when Admin views Owner Portal */}
          {Array.isArray(data.allOwners) && data.allOwners.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/25 bg-charcoal px-4 py-3 text-xs">
              <span className="font-mono uppercase text-gold">
                Viewing Owner Account: <strong className="text-ivory">{data.owner?.owner_name || 'N/A'}</strong>
              </span>
              <select
                value={selectedOwnerUserId || String(data.owner?.user_id || '')}
                onChange={(e) => {
                  setSelectedOwnerUserId(e.target.value);
                  load(e.target.value);
                }}
                className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory"
              >
                {data.allOwners.map((o: any) => (
                  <option key={o.user_id} value={String(o.user_id)}>
                    {o.owner_name} ({o.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Metrics Grid (9 Required Metrics) */}
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: 'Total Properties', val: m.totalProperties },
              { label: 'Approved / Pending', val: `${m.approvedProperties} / ${m.pendingProperties}` },
              { label: 'Available / Unavailable', val: `${m.availableProperties} / ${m.unavailableProperties}` },
              { label: 'Upcoming / Requests', val: `${m.upcomingReservations} / ${m.reservationRequests}` },
              { label: 'Completed Stays · Performance', val: `${m.completedStays} · ₹${Number(m.totalPropertyRevenue).toLocaleString('en-IN')}` },
            ].map((card) => (
              <div key={card.label} className="rounded-2xl border border-gold/25 bg-forest-deep p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-gold">{card.label}</p>
                <p className="mt-1.5 font-serif text-2xl font-semibold text-ivory">{card.val}</p>
              </div>
            ))}
          </div>

          {/* Section Nav Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(
              [
                ['availability', 'Property Availability & Calendar'],
                ['overview', 'My Properties'],
                ['reservations', 'Reservations & Stays'],
                ['performance', 'Property Performance'],
                ['add_property', '+ Add Property'],
                ['documents', 'Ownership Documents'],
                ['profile', 'Owner Profile & Benefits'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => switchTab(key)}
                className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === key
                    ? 'bg-gold text-charcoal-obsidian'
                    : 'border border-ivory/15 bg-charcoal text-stone hover:text-ivory'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {msg && (
            <div
              className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-xs ${
                msg.type === 'ok'
                  ? 'border-emerald-700/50 bg-emerald-950/70 text-emerald-200'
                  : 'border-rose-700/50 bg-rose-950/70 text-rose-200'
              }`}
            >
              <span>{msg.text}</span>
              <button type="button" onClick={() => setMsg(null)} className="opacity-70 hover:opacity-100">✕</button>
            </div>
          )}

          {/* TAB: AVAILABILITY & CALENDAR */}
          {tab === 'availability' && (
            <div className="space-y-6">
              {properties.length === 0 ? (
                <p className="text-xs text-stone">No linked properties yet. Submit a property in the + Add Property tab.</p>
              ) : (
                <>
                  <div className="grid gap-4 md:grid-cols-2">
                    {properties.map((p) => {
                      const isAvail = p.owner_availability_status === 'available';
                      return (
                        <div
                          key={p.id}
                          onClick={() => setSelectedPropertyId(p.id)}
                          className={`cursor-pointer rounded-2xl border p-5 transition ${
                            selectedProp?.id === p.id
                              ? 'border-gold bg-forest-deep/80'
                              : 'border-ivory/10 bg-charcoal hover:border-ivory/30'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-mono text-xs text-gold-light">{p.property_code}</span>
                              <h2 className="font-serif text-2xl font-semibold text-ivory">{p.name}</h2>
                              <p className="text-xs text-stone">
                                {p.destination} · Listing: {toTitleLabel(p.listing_status)}
                              </p>
                            </div>
                            <StatusBadge value={p.owner_availability_status || 'available'} />
                          </div>

                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ivory/10 pt-3">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                switchAvailability(p.id, isAvail ? 'not_available' : 'available');
                              }}
                              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold ${
                                isAvail
                                  ? 'bg-emerald-800 text-white hover:bg-emerald-700'
                                  : 'bg-rose-800 text-white hover:bg-rose-700'
                              }`}
                            >
                              {isAvail ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                              <span>{isAvail ? 'Switch to Not Available' : 'Switch to Available'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                switchAvailability(p.id, 'partially_available');
                              }}
                              className="rounded-full border border-ivory/20 px-3 py-1.5 text-[11px] text-stone hover:border-gold hover:text-ivory"
                            >
                              Partially Available
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                switchAvailability(p.id, 'temporarily_closed');
                              }}
                              className="rounded-full border border-ivory/20 px-3 py-1.5 text-[11px] text-stone hover:border-rose-400 hover:text-rose-200"
                            >
                              Temp Close
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Date-Specific Calendar Control */}
                  {selectedProp && (
                    <div className="rounded-2xl border border-ivory/15 bg-charcoal p-6">
                      <div className="flex items-start gap-2.5">
                        <CalendarDays className="mt-1 h-5 w-5 shrink-0 text-gold" />
                        <div>
                          <h3 className="font-serif text-2xl font-semibold text-ivory">
                            Date-Specific Calendar — {selectedProp.name}
                          </h3>
                          <p className="text-xs text-stone">
                            Tap any date tile below to Block or Open it, or apply a range below. Confirmed stays
                            remain protected automatically and management receives instant notifications.
                          </p>
                        </div>
                      </div>

                      <form onSubmit={applyCalendarRange} className="mt-5 grid gap-3 rounded-xl border border-ivory/10 bg-charcoal-obsidian/80 p-4 sm:grid-cols-12">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">From Date</label>
                          <input type="date" required value={blockFrom} onChange={(e) => setBlockFrom(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal px-2.5 py-2 text-xs text-ivory [color-scheme:dark]" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">To Date</label>
                          <input type="date" required value={blockTo} onChange={(e) => setBlockTo(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal px-2.5 py-2 text-xs text-ivory [color-scheme:dark]" />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Date Status</label>
                          <select value={calStatus} onChange={(e) => setCalStatus(e.target.value as any)} className="w-full rounded-xl border border-ivory/15 bg-charcoal px-3 py-2 text-xs text-ivory">
                            <option value="blocked">Blocked Dates</option>
                            <option value="not_available">Not Available</option>
                            <option value="partially_available">Partially Available</option>
                            <option value="available">Available (Open)</option>
                          </select>
                        </div>
                        <div className="sm:col-span-3">
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Reason / Note</label>
                          <input type="text" placeholder="e.g. Owner personal stay" value={calReason} onChange={(e) => setCalReason(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal px-3 py-2 text-xs text-ivory" />
                        </div>
                        <div className="flex items-end sm:col-span-2">
                          <button type="submit" className="w-full rounded-xl bg-gold py-2 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light">
                            Apply Dates
                          </button>
                        </div>
                      </form>

                      {/* 35-day Tile Grid */}
                      <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-7">
                        {next35Days.map((dateStr) => {
                          const cal = calMap.get(dateStr);
                          const isBlocked = cal && ['blocked', 'not_available', 'temporarily_closed'].includes(cal.status);
                          const hasConfirmedStay = propReservations.some(
                            (r: any) =>
                              ['confirmed', 'checked_in', 'pending'].includes(r.status) &&
                              String(r.check_in_date).slice(0, 10) <= dateStr &&
                              String(r.check_out_date).slice(0, 10) > dateStr
                          );
                          return (
                            <button
                              key={dateStr}
                              type="button"
                              onClick={() => toggleSingleCalendarDate(dateStr, isBlocked)}
                              title={cal?.reason || (hasConfirmedStay ? 'Confirmed Stay Protected' : 'Click to toggle block')}
                              className={`rounded-xl border p-2.5 text-left text-[11px] transition ${
                                isBlocked
                                  ? 'border-rose-700/60 bg-rose-950/70 text-rose-200 hover:border-rose-400'
                                  : hasConfirmedStay
                                  ? 'border-sky-700/60 bg-sky-950/60 text-sky-200 hover:border-sky-400'
                                  : 'border-emerald-800/50 bg-emerald-950/40 text-emerald-200 hover:border-gold'
                              }`}
                            >
                              <p className="font-mono font-semibold">{dateStr.slice(5)}</p>
                              <p className="mt-1 truncate text-[10px]">
                                {isBlocked ? toTitleLabel(cal.status) : hasConfirmedStay ? 'Reserved' : 'Available'}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB: MY PROPERTIES */}
          {tab === 'overview' && (
            <div className="grid gap-4 md:grid-cols-2">
              {properties.map((p) => (
                <div key={p.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-gold-light">{p.property_code}</span>
                    <div className="flex gap-2">
                      <StatusBadge value={p.approval_status || p.listing_status} />
                      <StatusBadge value={p.owner_availability_status || 'available'} />
                    </div>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl font-semibold text-ivory">{p.name}</h3>
                  <p className="text-stone">
                    {p.destination} · {p.category} · {p.total_units} rooms · ₹{Number(p.base_nightly_rate).toLocaleString('en-IN')}/night
                  </p>
                  <p className="mt-2 text-stone/80">{p.description}</p>
                </div>
              ))}
            </div>
          )}

          {/* TAB: RESERVATIONS */}
          {tab === 'reservations' && (
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
              <h3 className="font-serif text-2xl font-semibold text-ivory">Property Reservations &amp; Protected Stays</h3>
              <div className="mt-4 space-y-2">
                {(data.reservations || []).length === 0 ? (
                  <p className="text-stone">No reservations recorded on your properties yet.</p>
                ) : (
                  data.reservations.map((r: any) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory/10 bg-charcoal-obsidian/80 p-3.5">
                      <div>
                        <p className="font-semibold text-ivory">{r.booking_ref} · {r.property_name} ({r.room_name})</p>
                        <p className="text-stone">{String(r.check_in_date).slice(0, 10)} → {String(r.check_out_date).slice(0, 10)} · Guest: {r.guest_name}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-gold-light">₹{Number(r.total_amount).toLocaleString('en-IN')}</span>
                        <StatusBadge value={r.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB: PERFORMANCE */}
          {tab === 'performance' && (
            <div className="grid gap-4 md:grid-cols-2">
              {(data.performanceByProperty || []).map((row: any) => (
                <div key={row.property_id} className="rounded-2xl border border-gold/25 bg-charcoal p-5 text-xs">
                  <span className="font-mono text-gold">{row.property_code}</span>
                  <h3 className="mt-1 font-serif text-2xl font-semibold text-ivory">{row.name}</h3>
                  <div className="mt-4 grid grid-cols-3 gap-3 border-t border-ivory/10 pt-3">
                    <div>
                      <p className="text-stone">Confirmed Stays</p>
                      <p className="font-serif text-2xl text-ivory">{row.stays_count}</p>
                    </div>
                    <div>
                      <p className="text-stone">Booked Nights</p>
                      <p className="font-serif text-2xl text-ivory">{row.booked_nights}</p>
                    </div>
                    <div>
                      <p className="text-stone">Stay Folio Revenue</p>
                      <p className="font-serif text-2xl text-gold-light">₹{Number(row.stay_revenue).toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB: ADD PROPERTY */}
          {tab === 'add_property' && (
            <form onSubmit={submitAddProperty} className="space-y-4 rounded-2xl border border-ivory/10 bg-charcoal p-6 text-xs">
              <div className="flex items-center gap-2 text-gold-light">
                <PlusCircle className="h-4 w-4" />
                <h3 className="font-serif text-2xl font-semibold text-ivory">Add Another Owner Property</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Property Name *</label>
                  <input type="text" required placeholder="e.g. Nilgiri Canopy Villa" value={propName} onChange={(e) => setPropName(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Property Type *</label>
                  <input type="text" required value={propType} onChange={(e) => setPropType(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Destination / Region *</label>
                  <input type="text" required placeholder="e.g. Ooty, Tamil Nadu" value={propLocation} onChange={(e) => setPropLocation(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Number of Rooms *</label>
                  <input type="number" min={1} required value={roomsCount} onChange={(e) => setRoomsCount(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Total Guest Capacity *</label>
                  <input type="number" min={1} required value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Expected Rate (INR / Night) *</label>
                  <input type="number" min={0} required value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Full Street Address *</label>
                <input type="text" required placeholder="Complete postal address" value={propAddress} onChange={(e) => setPropAddress(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Property Description *</label>
                <textarea rows={3} required placeholder="Describe rooms, facilities, and surroundings..." value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
              </div>
              <button type="submit" className="rounded-full bg-gold px-6 py-2.5 text-xs font-semibold text-charcoal-obsidian">
                Submit Property for Verification
              </button>
            </form>
          )}

          {/* TAB: PRIVATE OWNERSHIP DOCUMENTS */}
          {tab === 'documents' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
                <div className="flex items-center gap-2 text-gold-light">
                  <FileText className="h-4 w-4" />
                  <h3 className="font-serif text-xl font-semibold text-ivory">Submitted Ownership Documents</h3>
                </div>
                <div className="mt-4 space-y-2">
                  {(data.documents || []).map((doc: any) => (
                    <div key={doc.id} className="flex items-center justify-between rounded-xl border border-ivory/10 bg-charcoal-obsidian/80 p-3">
                      <div>
                        <p className="font-semibold text-ivory">{doc.document_title}</p>
                        <p className="text-stone/80">
                          {formatDocType(doc.document_type)} · Ref: {doc.document_ref_number || 'N/A'}
                          {doc.file_name ? ` · File: ${doc.file_name}` : ''}
                        </p>
                      </div>
                      <StatusBadge value={doc.verification_status} />
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={submitDocument} className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
                <h3 className="font-serif text-xl font-semibold text-ivory">Upload Additional Verification Document</h3>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Document Type</label>
                  <select value={docType} onChange={(e) => setDocType(e.target.value as any)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory">
                    <option value="title_deed">Title Deed</option>
                    <option value="tax_receipt">Tax Receipt</option>
                    <option value="noc_fire_safety">Fire &amp; Safety NOC</option>
                    <option value="identity_kyc">Identity KYC</option>
                    <option value="bank_mandate">Bank Mandate</option>
                    <option value="other">Other Supporting Record</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Document Title *</label>
                  <input type="text" required placeholder="e.g. Updated Fire Clearance NOC" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Registration / Reference Number</label>
                  <input type="text" placeholder="Optional reference number" value={docRef} onChange={(e) => setDocRef(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Attach Verification File (PDF/Image)</label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-gold/40 bg-charcoal-obsidian px-3 py-2 text-stone hover:border-gold hover:text-ivory">
                    <Upload className="h-4 w-4 text-gold" />
                    <span className="truncate">{docFileName || 'Choose PDF or Image...'}</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setDocFileName(f.name);
                          if (!docTitle) setDocTitle(f.name.replace(/\.[^.]+$/, ''));
                        }
                      }}
                    />
                  </label>
                </div>
                <button type="submit" className="rounded-full bg-gold px-5 py-2 text-xs font-semibold text-charcoal-obsidian">
                  Submit Document Privately
                </button>
              </form>
            </div>
          )}

          {/* TAB: PROFILE & BENEFITS */}
          {tab === 'profile' && (
            <div className="grid gap-6 lg:grid-cols-2 text-xs">
              <div className="space-y-3 rounded-2xl border border-gold/25 bg-forest-deep p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono uppercase text-gold">Membership ID: {data.membership?.membership_code}</span>
                  <StatusBadge value={data.membership?.status || 'pending_verification'} />
                </div>
                <h3 className="font-serif text-2xl font-semibold text-ivory">{data.owner?.owner_name}</h3>
                <p className="text-stone">
                  {data.owner?.email} · {data.owner?.phone} · KYC: {toTitleLabel(data.owner?.kyc_status)}
                </p>
                <div className="border-t border-ivory/15 pt-3">
                  <p className="font-mono text-[10px] uppercase text-gold-light">Configured Owner Benefits</p>
                  <ul className="mt-2 space-y-1.5 text-stone">
                    {(data.configurableBenefits?.items || []).map((b: string, i: number) => (
                      <li key={i} className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-gold" /><span>{b}</span></li>
                    ))}
                  </ul>
                  {data.configurableBenefits?.disclaimer && (
                    <p className="mt-3 text-[11px] text-stone/75">{data.configurableBenefits.disclaimer}</p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6">
                <div className="flex items-center gap-2 text-gold-light">
                  <ShieldCheck className="h-4 w-4" />
                  <h3 className="font-serif text-xl font-semibold text-ivory">Owner Notifications</h3>
                </div>
                <div className="mt-3 space-y-2">
                  {(data.notifications || []).length === 0 ? (
                    <p className="text-stone/70">No recent owner alerts.</p>
                  ) : (
                    data.notifications.map((n: any) => (
                      <div key={n.id} className="rounded-xl border border-ivory/10 bg-charcoal-obsidian/80 p-3">
                        <p className="font-semibold text-ivory">{n.title}</p>
                        <p className="text-stone/80">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
