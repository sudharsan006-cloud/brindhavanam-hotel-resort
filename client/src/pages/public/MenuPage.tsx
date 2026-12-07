import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import type { FoodMenuItem } from '../../types';

export function MenuPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [menus, setMenus] = useState<FoodMenuItem[]>([]);
  const [selectedCat, setSelectedCat] = useState(searchParams.get('category') || 'All');
  const [cart, setCart] = useState<Record<number, number>>({});
  const [roomNumber, setRoomNumber] = useState('');
  const [guestName, setGuestName] = useState(user?.fullName || '');
  const [orderMessage, setOrderMessage] = useState('');

  useEffect(() => {
    apiFetch<FoodMenuItem[]>('/public/menus').then(setMenus);
  }, []);

  const categories = ['All', 'Multi-Cuisine Restaurant', 'Café & Bar', 'In-Room Dining', 'Banquets & Catering'];
  const filtered = selectedCat === 'All' ? menus : menus.filter((m) => m.category === selectedCat);

  const selectedItems = menus
    .filter((m) => (cart[m.id] || 0) > 0)
    .map((m) => ({ menuId: m.id, name: m.name, qty: cart[m.id], price: Number(m.price) }));
  const total = selectedItems.reduce((acc, i) => acc + i.qty * i.price, 0);

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItems.length) return;
    const res = await apiFetch<{ message: string; order: { order_ref: string } }>('/public/dining/request', {
      method: 'POST',
      body: JSON.stringify({
        guestName: guestName || user?.fullName || 'Guest',
        orderType: roomNumber ? 'room_service' : 'table_reservation',
        roomNumber: roomNumber || undefined,
        items: selectedItems,
      }),
    });
    setOrderMessage(`${res.message} Ref: ${res.order.order_ref}`);
    setCart({});
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Live Culinary Catalog
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-forest">
              Restaurant &amp; In-Room Menu
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCat(c)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                  selectedCat === c ? 'bg-forest text-ivory' : 'border border-stone bg-ivory-paper text-forest'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {filtered.map((item) => (
              <div key={item.id} className="flex flex-col justify-between rounded-2xl border border-stone bg-ivory-paper p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">
                      {item.category} · {item.course}
                    </span>
                    <span className="font-mono text-sm font-semibold text-forest">
                      ₹{Number(item.price).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-forest">{item.name}</h2>
                  <p className="mt-2 text-xs text-charcoal-muted">{item.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(item.dietary_tags || []).map((t) => (
                      <span key={t} className="rounded-full bg-ivory-warm px-2 py-0.5 text-[10px] text-forest">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-stone pt-3">
                  <span className="text-[11px] text-charcoal-muted">Prep ~{item.prep_minutes} mins</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCart((p) => ({ ...p, [item.id]: Math.max(0, (p[item.id] || 0) - 1) }))}
                      className="h-7 w-7 rounded-full border border-stone text-xs"
                    >
                      −
                    </button>
                    <span className="w-4 text-center font-mono text-xs">{cart[item.id] || 0}</span>
                    <button
                      type="button"
                      onClick={() => setCart((p) => ({ ...p, [item.id]: (p[item.id] || 0) + 1 }))}
                      className="h-7 w-7 rounded-full bg-forest text-xs text-ivory"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4">
            <form onSubmit={submitOrder} className="sticky top-24 rounded-2xl border border-stone bg-ivory-paper p-5">
              <h2 className="font-serif text-2xl font-semibold text-forest">Dining Order Tray</h2>
              {selectedItems.length === 0 ? (
                <p className="mt-3 text-xs text-charcoal-muted">Select dishes from the menu to place an in-room or restaurant order.</p>
              ) : (
                <div className="mt-4 space-y-2 text-xs">
                  {selectedItems.map((i) => (
                    <div key={i.menuId} className="flex justify-between">
                      <span>{i.qty}× {i.name}</span>
                      <span className="font-mono">₹{(i.qty * i.price).toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-stone pt-2 font-semibold text-forest">
                    <span>Subtotal</span>
                    <span className="font-mono">₹{total.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              )}

              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Guest Name"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Room Number (optional for restaurant dining)"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={!selectedItems.length}
                  className="w-full rounded-full bg-forest py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory disabled:opacity-50"
                >
                  Send to F&amp;B Kitchen
                </button>
                {orderMessage && <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">{orderMessage}</p>}
              </div>
            </form>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
