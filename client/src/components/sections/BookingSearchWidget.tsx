import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Search, Users } from 'lucide-react';
import type { RoomCategory } from '../../types';

export function BookingSearchWidget({
  categories = [],
}: {
  categories?: RoomCategory[];
}) {
  const navigate = useNavigate();
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const threeDays = new Date(today);
  threeDays.setDate(today.getDate() + 3);

  const [checkIn, setCheckIn] = useState(tomorrow.toISOString().slice(0, 10));
  const [checkOut, setCheckOut] = useState(threeDays.toISOString().slice(0, 10));
  const [guests, setGuests] = useState(2);
  const [categoryId, setCategoryId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      checkIn,
      checkOut,
      guests: String(guests),
    });
    if (categoryId) params.set('categoryId', categoryId);
    navigate(`/rooms?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-3 rounded-2xl border border-gold/25 bg-charcoal-obsidian/95 p-4 shadow-2xl sm:grid-cols-2 lg:grid-cols-5 lg:items-end lg:p-5"
    >
      <div>
        <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-gold">
          <Calendar className="h-3.5 w-3.5" /> Check-In
        </label>
        <input
          type="date"
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
          required
          className="w-full rounded-xl border border-ivory/15 bg-forest-deep/60 px-3 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-gold">
          <Calendar className="h-3.5 w-3.5" /> Check-Out
        </label>
        <input
          type="date"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          required
          className="w-full rounded-xl border border-ivory/15 bg-forest-deep/60 px-3 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-gold">
          <Users className="h-3.5 w-3.5" /> Guests
        </label>
        <select
          value={guests}
          onChange={(e) => setGuests(Number(e.target.value))}
          className="w-full rounded-xl border border-ivory/15 bg-forest-deep/60 px-3 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
        >
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'Guest' : 'Guests'}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-gold">
          Accommodation Category
        </label>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full rounded-xl border border-ivory/15 bg-forest-deep/60 px-3 py-2.5 text-sm text-ivory focus:border-gold focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.tier_group} — {c.name}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-gold px-5 text-sm font-semibold text-charcoal-obsidian transition hover:bg-gold-light"
      >
        <Search className="h-4 w-4" />
        <span>Check Availability</span>
      </button>
    </form>
  );
}
