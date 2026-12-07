import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function FrontOfficeManager() {
  const [reservations, setReservations] = useState<any[]>([]);
  const [payAmounts, setPayAmounts] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<any[]>('/operations/reservations').then(setReservations);
  };

  useEffect(() => {
    load();
  }, []);

  const transition = async (id: number, status: string) => {
    await apiFetch(`/operations/reservations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setMsg(`Updated reservation #${id} to ${status}.`);
    load();
  };

  const recordPayment = async (resId: number) => {
    const amt = Number(payAmounts[resId] || 0);
    if (amt <= 0) return;
    await apiFetch(`/operations/billing/${resId}/payment`, {
      method: 'POST',
      body: JSON.stringify({
        amount: amt,
        paymentMethod: 'coordinated_offline',
        referenceNote: 'Front Office Folio Settlement',
      }),
    });
    setMsg(`Recorded ₹${amt.toLocaleString('en-IN')} payment on reservation folio.`);
    load();
  };

  return (
    <PortalLayout title="Front Office Operations" subtitle="Dept 4.3 · Check-in, Check-out, Guest Management & Billing" navItems={MANAGEMENT_NAV_ITEMS}>
      {msg && <p className="mb-4 rounded-xl bg-emerald-950/70 p-3 text-xs text-emerald-200">{msg}</p>}
      <div className="space-y-4">
        {reservations.filter((r) => r.status !== 'cancelled').map((r) => {
          const balance = Math.max(0, Number(r.bill_total || 0) - Number(r.bill_paid || 0));
          return (
            <div key={r.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-gold-light">{r.booking_ref}</span>
                    <StatusBadge value={r.status} />
                    <StatusBadge value={r.payment_status} />
                  </div>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-ivory">
                    {r.guest_name} — Room {r.room_number} ({r.room_name})
                  </h2>
                  <p className="text-xs text-stone">
                    {String(r.check_in_date).slice(0, 10)} → {String(r.check_out_date).slice(0, 10)} · Pre-Stay: {r.pre_arrival_status}
                    {r.special_requests ? ` · Notes: ${r.special_requests}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {['pending', 'confirmed'].includes(r.status) && (
                    <button type="button" onClick={() => transition(r.id, 'checked_in')} className="rounded-full bg-sky-700 px-4 py-1.5 text-xs font-semibold text-white">
                      Check-In Guest
                    </button>
                  )}
                  {r.status === 'checked_in' && (
                    <button type="button" onClick={() => transition(r.id, 'checked_out')} className="rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-charcoal-obsidian">
                      Check-Out &amp; Dispatch Turnover
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-ivory/10 pt-3 text-xs">
                <div className="text-stone">
                  Folio {r.bill_number}: Total <strong className="text-ivory">₹{Number(r.bill_total || 0).toLocaleString('en-IN')}</strong> ·
                  Paid <strong className="text-emerald-300">₹{Number(r.bill_paid || 0).toLocaleString('en-IN')}</strong> ·
                  Balance <strong className="text-gold-light">₹{balance.toLocaleString('en-IN')}</strong>
                </div>
                {balance > 0 && (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder={String(balance)}
                      value={payAmounts[r.id] ?? ''}
                      onChange={(e) => setPayAmounts((p) => ({ ...p, [r.id]: e.target.value }))}
                      className="w-28 rounded-lg border border-ivory/15 bg-charcoal-obsidian px-2.5 py-1 text-xs text-ivory"
                    />
                    <button type="button" onClick={() => recordPayment(r.id)} className="rounded-lg border border-gold/40 px-3 py-1 text-xs text-gold-light hover:bg-forest">
                      Record Payment
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </PortalLayout>
  );
}
