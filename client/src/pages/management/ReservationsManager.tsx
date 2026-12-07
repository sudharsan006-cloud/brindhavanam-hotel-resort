import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Room } from '../../types';

export function ReservationsManager() {
  const [reservations, setReservations] = useState<any[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [error, setError] = useState('');

  // Create reservation across any of the 5 channels
  const [roomId, setRoomId] = useState('');
  const [checkInDate, setCheckInDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [checkOutDate, setCheckOutDate] = useState(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [channelCode, setChannelCode] = useState('direct');

  const load = () => {
    const qs = new URLSearchParams();
    if (statusFilter) qs.set('status', statusFilter);
    if (channelFilter) qs.set('channel', channelFilter);
    apiFetch<any[]>(`/operations/reservations?${qs.toString()}`).then(setReservations);
  };

  useEffect(() => {
    load();
    apiFetch<Room[]>('/operations/rooms').then((r) => {
      setRooms(r);
      const firstBookable = r.find((x) => x.is_bookable && x.status !== 'out_of_service');
      if (firstBookable) setRoomId(String(firstBookable.id));
    });
  }, [statusFilter, channelFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          roomId: Number(roomId),
          checkInDate,
          checkOutDate,
          guestName,
          guestEmail,
          channelCode,
          status: 'confirmed',
        }),
      });
      setGuestName('');
      setGuestEmail('');
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    setError('');
    try {
      await apiFetch(`/operations/reservations/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <PortalLayout title="Centralized Reservations" subtitle="Dept 4.2 · Booking & Reservation Management" navItems={MANAGEMENT_NAV_ITEMS}>
      <div className="space-y-6">
        <form onSubmit={handleCreate} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-2 lg:grid-cols-7 lg:items-end">
          <div className="lg:col-span-2">
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Room</label>
            <select value={roomId} onChange={(e) => setRoomId(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.room_number} — {r.room_name} ({r.status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Channel</label>
            <select value={channelCode} onChange={(e) => setChannelCode(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              <option value="website">Website</option>
              <option value="ota">OTA</option>
              <option value="direct">Direct</option>
              <option value="call_center">Call Center</option>
              <option value="walk_in">Walk-in</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Check-In</label>
            <input type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-2 py-2 text-xs text-ivory" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Check-Out</label>
            <input type="date" value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-2 py-2 text-xs text-ivory" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Guest Name</label>
            <input type="text" required placeholder="Full Name" value={guestName} onChange={(e) => setGuestName(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
          </div>
          <div className="flex gap-2">
            <input type="email" required placeholder="Email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="shrink-0 rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">
              Book
            </button>
          </div>
        </form>

        {error && <p className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-3 text-xs text-rose-200">{error}</p>}

        <div className="flex flex-wrap gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal px-3 py-2 text-xs text-ivory">
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="checked_in">Checked In</option>
            <option value="checked_out">Checked Out</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal px-3 py-2 text-xs text-ivory">
            <option value="">All Channels</option>
            <option value="website">Website</option>
            <option value="ota">OTA</option>
            <option value="direct">Direct</option>
            <option value="call_center">Call Center</option>
            <option value="walk_in">Walk-in</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-ivory/10 bg-charcoal">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-ivory/10 font-mono text-[10px] uppercase text-gold">
              <tr>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Room &amp; Property</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory/10">
              {reservations.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-gold-light">{r.booking_ref}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ivory">{r.guest_name}</p>
                    <p className="text-[11px] text-stone/75">{r.guest_email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-ivory">{r.room_number} · {r.room_name}</p>
                    <p className="text-[11px] text-stone/75">{r.property_name}</p>
                  </td>
                  <td className="px-4 py-3 text-stone">
                    {String(r.check_in_date).slice(0, 10)} → {String(r.check_out_date).slice(0, 10)}
                  </td>
                  <td className="px-4 py-3 text-stone">{r.channel_name}</td>
                  <td className="px-4 py-3"><StatusBadge value={r.status} /></td>
                  <td className="px-4 py-3 font-mono text-ivory">₹{Number(r.total_amount).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {r.status === 'pending' && (
                        <button type="button" onClick={() => updateStatus(r.id, 'confirmed')} className="rounded bg-emerald-800 px-2 py-1 text-[10px] text-white">Confirm</button>
                      )}
                      {['pending', 'confirmed'].includes(r.status) && (
                        <button type="button" onClick={() => updateStatus(r.id, 'checked_in')} className="rounded bg-sky-800 px-2 py-1 text-[10px] text-white">Check-In</button>
                      )}
                      {r.status === 'checked_in' && (
                        <button type="button" onClick={() => updateStatus(r.id, 'checked_out')} className="rounded bg-gold px-2 py-1 text-[10px] font-semibold text-charcoal-obsidian">Check-Out</button>
                      )}
                      {['pending', 'confirmed'].includes(r.status) && (
                        <button type="button" onClick={() => updateStatus(r.id, 'cancelled')} className="rounded bg-rose-900 px-2 py-1 text-[10px] text-rose-100">Cancel</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PortalLayout>
  );
}
