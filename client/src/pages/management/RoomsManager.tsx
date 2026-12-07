import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Property, Room, RoomCategory } from '../../types';

export function RoomsManager({ mode = 'rooms' }: { mode?: 'rooms' | 'categories' }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<RoomCategory[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);

  const [propertyId, setPropertyId] = useState('1');
  const [categoryId, setCategoryId] = useState('1');
  const [roomNumber, setRoomNumber] = useState('');
  const [roomName, setRoomName] = useState('');
  const [nightlyRate, setNightlyRate] = useState('10500');

  const [catName, setCatName] = useState('');
  const [tierGroup, setTierGroup] = useState<'Luxury Rooms' | 'Suites & Villas' | 'Long Stay / Packages' | 'Corporate Stays'>('Luxury Rooms');
  const [catRate, setCatRate] = useState('12000');
  const [catDesc, setCatDesc] = useState('');

  const load = () => {
    Promise.all([
      apiFetch<Room[]>('/operations/rooms'),
      apiFetch<RoomCategory[]>('/public/room-categories'),
      apiFetch<Property[]>('/public/properties'),
    ]).then(([rms, cats, props]) => {
      setRooms(rms);
      setCategories(cats);
      setProperties(props);
      if (props[0]) setPropertyId(String(props[0].id));
      if (cats[0]) setCategoryId(String(cats[0].id));
    });
  };

  useEffect(() => {
    load();
  }, []);

  const changeRoomStatus = async (id: number, status: string) => {
    await apiFetch(`/operations/rooms/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const addRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/operations/rooms', {
      method: 'POST',
      body: JSON.stringify({
        propertyId: Number(propertyId),
        categoryId: Number(categoryId),
        roomNumber,
        roomName,
        nightlyRate: Number(nightlyRate),
      }),
    });
    setRoomNumber('');
    setRoomName('');
    load();
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/operations/room-categories', {
      method: 'POST',
      body: JSON.stringify({
        name: catName,
        tierGroup,
        description: catDesc,
        baseRate: Number(catRate),
        bedConfiguration: '1 King Bed',
        checkInPolicy: 'Configurable check-in: 14:00',
        checkOutPolicy: 'Configurable check-out: 11:00',
      }),
    });
    setCatName('');
    setCatDesc('');
    load();
  };

  return (
    <PortalLayout
      title={mode === 'categories' ? 'Room Categories & Pricing Plans' : 'Room Inventory & Status Control'}
      subtitle="Pillar 1 · Accommodation Management"
      navItems={MANAGEMENT_NAV_ITEMS}
    >
      {mode === 'categories' ? (
        <div className="space-y-6">
          <form onSubmit={addCategory} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
            <input type="text" required placeholder="Category Name" value={catName} onChange={(e) => setCatName(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <select value={tierGroup} onChange={(e) => setTierGroup(e.target.value as any)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              <option>Luxury Rooms</option>
              <option>Suites &amp; Villas</option>
              <option>Long Stay / Packages</option>
              <option>Corporate Stays</option>
            </select>
            <input type="number" required placeholder="Base Rate" value={catRate} onChange={(e) => setCatRate(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <input type="text" required placeholder="Description" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Create Category</button>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {categories.map((c) => (
              <div key={c.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <span className="font-mono text-[10px] uppercase text-gold">{c.tier_group}</span>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-ivory">{c.name}</h2>
                <p className="mt-1 text-xs text-stone">{c.description}</p>
                <p className="mt-3 font-mono text-sm text-gold-light">₹{Number(c.base_rate).toLocaleString('en-IN')} / night · {c.bed_configuration}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={addRoom} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
            <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="text" required placeholder="Room # (e.g. 301)" value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <input type="text" required placeholder="Room Name" value={roomName} onChange={(e) => setRoomName(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <input type="number" required placeholder="Nightly Rate" value={nightlyRate} onChange={(e) => setNightlyRate(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Add Room</button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-ivory/10 bg-charcoal">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-ivory/10 font-mono text-[10px] uppercase text-gold">
                <tr>
                  <th className="px-4 py-3">Room</th>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Rate</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Bookable</th>
                  <th className="px-4 py-3">Set Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory/10">
                {rooms.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3"><strong className="text-ivory">{r.room_number}</strong> · {r.room_name}</td>
                    <td className="px-4 py-3 text-stone">{r.property_name}</td>
                    <td className="px-4 py-3 text-stone">{r.category_name}</td>
                    <td className="px-4 py-3 font-mono text-gold-light">₹{Number(r.nightly_rate).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3"><StatusBadge value={r.status} /></td>
                    <td className="px-4 py-3 text-stone">{r.is_bookable ? 'Yes' : 'Blocked'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={r.status}
                        onChange={(e) => changeRoomStatus(r.id, e.target.value)}
                        className="rounded-lg border border-ivory/15 bg-charcoal-obsidian px-2 py-1 text-[11px] text-ivory"
                      >
                        <option value="available">Available</option>
                        <option value="occupied">Occupied</option>
                        <option value="cleaning">Cleaning</option>
                        <option value="maintenance">Maintenance</option>
                        <option value="out_of_service">Out of Service</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
