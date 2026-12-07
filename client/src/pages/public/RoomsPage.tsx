import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Search, Users } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Property, Room, RoomCategory } from '../../types';

export function RoomsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<RoomCategory[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 1));
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [propertyId, setPropertyId] = useState(searchParams.get('propertyId') || '');

  const loadRooms = async (params: {
    ci?: string;
    co?: string;
    g?: number;
    cat?: string;
    prop?: string;
  }) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (params.ci && params.co) {
        qs.set('checkIn', params.ci);
        qs.set('checkOut', params.co);
      }
      if (params.g) qs.set('guests', String(params.g));
      if (params.cat) qs.set('categoryId', params.cat);
      if (params.prop) qs.set('propertyId', params.prop);
      const data = await apiFetch<Room[]>(`/public/rooms?${qs.toString()}`);
      setRooms(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      apiFetch<RoomCategory[]>('/public/room-categories'),
      apiFetch<Property[]>('/public/properties'),
    ]).then(([cats, props]) => {
      setCategories(cats);
      setProperties(props);
    });
    loadRooms({
      ci: checkIn,
      co: checkOut,
      g: guests,
      cat: categoryId,
      prop: propertyId,
    });
  }, []);

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (checkIn) next.set('checkIn', checkIn);
    if (checkOut) next.set('checkOut', checkOut);
    next.set('guests', String(guests));
    if (categoryId) next.set('categoryId', categoryId);
    if (propertyId) next.set('propertyId', propertyId);
    setSearchParams(next);
    loadRooms({ ci: checkIn, co: checkOut, g: guests, cat: categoryId, prop: propertyId });
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="border-b border-stone pb-6">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
            Pillar 01 · Room Accommodation
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
            Rooms, Suites, Villas &amp; Partner Retreats
          </h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            Check live date-range availability across Brindhavanam flagship accommodations
            and verified partner properties. Rooms under maintenance or out of service are
            automatically blocked from reservation.
          </p>
        </div>

        <form
          onSubmit={handleFilter}
          className="mt-8 grid gap-3 rounded-2xl border border-stone bg-ivory-paper p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-6 lg:items-end"
        >
          <div>
            <label className="mb-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-forest-soft">
              <Calendar className="h-3 w-3" /> Check-In
            </label>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-forest-soft">
              <Calendar className="h-3 w-3" /> Check-Out
            </label>
            <input
              type="date"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-forest-soft">
              <Users className="h-3 w-3" /> Guests
            </label>
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
            >
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>{n}+ Guests</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-forest-soft">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.tier_group} — {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-forest-soft">
              Property
            </label>
            <select
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
            >
              <option value="">All Properties</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex h-[38px] items-center justify-center gap-2 rounded-xl bg-forest px-4 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-forest-soft"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
          </button>
        </form>

        {loading ? (
          <p className="mt-10 text-sm text-charcoal-muted">Loading accommodation inventory...</p>
        ) : rooms.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-stone bg-ivory-paper p-8 text-center">
            <p className="font-serif text-2xl text-forest">No matching rooms available for those criteria.</p>
            <p className="mt-2 text-xs text-charcoal-muted">Try adjusting your check-in/out dates or guest count.</p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-stone bg-ivory-paper shadow-sm"
              >
                <div className="relative h-52">
                  <img
                    src={room.images?.[0] || '/images/room-luxury.jpg'}
                    alt={room.room_name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {room.ownership_type && <StatusBadge value={room.ownership_type} />}
                  </div>
                  <div className="absolute right-3 top-3">
                    <StatusBadge value={room.status} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-gold-deep">
                    <span>{room.tier_group}</span>
                    <span>Room {room.room_number} · {room.floor_label}</span>
                  </div>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-forest">
                    {room.room_name}
                  </h2>
                  <p className="text-xs font-medium text-charcoal-muted">{room.property_name}</p>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-charcoal-muted">
                    {room.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(room.amenities || []).slice(0, 3).map((a) => (
                      <span
                        key={a.id}
                        className="rounded-full bg-ivory-warm px-2.5 py-0.5 text-[10px] text-forest"
                      >
                        {a.name}
                      </span>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-stone pt-4">
                    <div>
                      <span className="font-serif text-2xl font-semibold text-forest">
                        ₹{Number(room.nightly_rate).toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs text-charcoal-muted"> / night</span>
                    </div>
                    <Link
                      to={`/rooms/${room.id}${checkIn && checkOut ? `?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}` : ''}`}
                      className={`rounded-full px-4 py-2 text-xs font-semibold ${
                        room.status === 'out_of_service' || !room.is_bookable
                          ? 'bg-stone text-charcoal-muted'
                          : 'bg-forest text-ivory hover:bg-forest-soft'
                      }`}
                    >
                      {room.status === 'out_of_service' || !room.is_bookable
                        ? 'View Details (Unavailable)'
                        : 'Inspect & Book'}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
