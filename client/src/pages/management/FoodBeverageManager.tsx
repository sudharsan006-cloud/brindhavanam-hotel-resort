import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { FoodMenuItem } from '../../types';

export function FoodBeverageManager() {
  const [menus, setMenus] = useState<FoodMenuItem[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<FoodMenuItem['category']>('Multi-Cuisine Restaurant');
  const [course, setCourse] = useState('Main Course');
  const [price, setPrice] = useState('750');
  const [description, setDescription] = useState('');

  const load = () => {
    Promise.all([
      apiFetch<FoodMenuItem[]>('/operations/menus'),
      apiFetch<any[]>('/operations/food-orders'),
    ]).then(([m, o]) => {
      setMenus(m);
      setOrders(o);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const addMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/operations/menus', {
      method: 'POST',
      body: JSON.stringify({
        propertyId: 1,
        name,
        category,
        course,
        price: Number(price),
        description,
      }),
    });
    setName('');
    setDescription('');
    load();
  };

  const toggleMenu = async (item: FoodMenuItem) => {
    await apiFetch(`/operations/menus/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !item.is_active }),
    });
    load();
  };

  const updateOrderStatus = async (id: number, status: string) => {
    await apiFetch(`/operations/food-orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <PortalLayout title="Food & Beverage Management" subtitle="Pillar 2 & Dept 4.5 · Menus, Dining & Room Service" navItems={MANAGEMENT_NAV_ITEMS}>
      <div className="space-y-6">
        <form onSubmit={addMenuItem} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
          <input type="text" required placeholder="Dish / Beverage Name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
          <select value={category} onChange={(e) => setCategory(e.target.value as any)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
            <option>Multi-Cuisine Restaurant</option>
            <option>Café &amp; Bar</option>
            <option>In-Room Dining</option>
            <option>Banquets &amp; Catering</option>
          </select>
          <input type="text" required placeholder="Course" value={course} onChange={(e) => setCourse(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
          <input type="number" required placeholder="Price" value={price} onChange={(e) => setPrice(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
          <input type="text" required placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
          <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Add Menu Item</button>
        </form>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 lg:col-span-7">
            <h2 className="font-serif text-xl font-semibold text-ivory">Menu Catalog ({menus.length})</h2>
            <div className="space-y-2">
              {menus.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                  <div>
                    <p className="font-semibold text-ivory">{m.name} {!m.is_active && <span className="text-rose-400">(Deactivated)</span>}</p>
                    <p className="text-stone/80">{m.category} · {m.course} · ₹{Number(m.price).toLocaleString('en-IN')}</p>
                  </div>
                  <button type="button" onClick={() => toggleMenu(m)} className="rounded-lg border border-ivory/15 px-3 py-1 text-[11px] text-gold-light">
                    {m.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 lg:col-span-5">
            <h2 className="font-serif text-xl font-semibold text-ivory">Live Orders &amp; Table Bookings</h2>
            <div className="space-y-2">
              {orders.map((o) => (
                <div key={o.id} className="rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-gold-light">{o.order_ref} · {o.guest_name}</span>
                    <StatusBadge value={o.status} />
                  </div>
                  <p className="mt-1 text-stone">{o.order_type.replace(/_/g, ' ')} {o.room_number ? `(Room ${o.room_number})` : ''} · ₹{Number(o.total_amount).toLocaleString('en-IN')}</p>
                  <div className="mt-2 flex gap-1.5">
                    {['confirmed', 'preparing', 'served'].map((st) => (
                      <button key={st} type="button" onClick={() => updateOrderStatus(o.id, st)} className="rounded border border-ivory/15 px-2 py-0.5 text-[10px] capitalize text-ivory hover:border-gold">
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
