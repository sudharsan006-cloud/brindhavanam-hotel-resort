import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import type { FoodMenuItem } from '../../types';

const CATEGORIES = [
  'Multi-Cuisine Restaurant',
  'Café & Bar',
  'In-Room Dining',
  'Banquets & Catering',
];

export function FoodBeveragePage() {
  const [menus, setMenus] = useState<FoodMenuItem[]>([]);
  const [guestName, setGuestName] = useState('');
  const [orderType, setOrderType] = useState<'table_reservation' | 'room_service' | 'banquet_catering_enquiry'>('table_reservation');
  const [roomNumber, setRoomNumber] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [specialNotes, setSpecialNotes] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    apiFetch<FoodMenuItem[]>('/public/menus').then(setMenus);
  }, []);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string }>('/public/dining/request', {
      method: 'POST',
      body: JSON.stringify({
        guestName,
        orderType,
        roomNumber: orderType === 'room_service' ? roomNumber : undefined,
        partySize,
        specialNotes,
      }),
    });
    setStatusMsg(res.message);
    setSpecialNotes('');
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Pillar 02 · Food &amp; Beverage
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
              Culinary Sanctuaries &amp; In-Room Dining
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-charcoal-muted">
              Explore our four Food &amp; Beverage pillars—Vana Multi-Cuisine Restaurant,
              Botanical Café &amp; Bar, 24/7 In-Room Dining, and custom Banquet Catering.
            </p>
            <Link
              to="/menu"
              className="mt-5 inline-block rounded-full bg-forest px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-forest-soft"
            >
              Browse Full Interactive Menu →
            </Link>
          </div>
          <div className="overflow-hidden rounded-2xl border border-stone shadow-md lg:col-span-6">
            <img src="/images/dining-restaurant.jpg" alt="Brindhavanam Dining Pavilion" className="h-72 w-full object-cover" />
          </div>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((cat) => {
            const count = menus.filter((m) => m.category === cat).length;
            return (
              <div key={cat} className="rounded-2xl border border-stone bg-ivory-paper p-5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">
                  {count} Active Selections
                </span>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-forest">{cat}</h2>
                <Link to={`/menu?category=${encodeURIComponent(cat)}`} className="mt-3 inline-block text-xs font-semibold text-forest hover:text-gold-deep">
                  Filter Menu →
                </Link>
              </div>
            );
          })}
        </div>

        <section className="mt-14 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8">
          <h2 className="font-serif text-3xl font-semibold text-forest">
            Dining Reservation, Room Service &amp; Catering Request
          </h2>
          <form onSubmit={submitRequest} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              placeholder="Guest / Host Name"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
            />
            <select
              value={orderType}
              onChange={(e) => setOrderType(e.target.value as any)}
              className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
            >
              <option value="table_reservation">Restaurant Table Reservation</option>
              <option value="room_service">In-Room Dining Request</option>
              <option value="banquet_catering_enquiry">Banquet Catering Enquiry</option>
            </select>
            {orderType === 'room_service' ? (
              <input
                type="text"
                placeholder="Room Number (e.g. 102)"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
              />
            ) : (
              <input
                type="number"
                min={1}
                placeholder="Party Size"
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
              />
            )}
            <button
              type="submit"
              className="rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-forest-soft"
            >
              Submit Dining Request
            </button>
            <textarea
              rows={2}
              placeholder="Dish preferences, dietary notes, or celebration details..."
              value={specialNotes}
              onChange={(e) => setSpecialNotes(e.target.value)}
              className="rounded-xl border border-stone bg-ivory px-3 py-2 text-sm sm:col-span-2 lg:col-span-4"
            />
          </form>
          {statusMsg && (
            <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">{statusMsg}</p>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
