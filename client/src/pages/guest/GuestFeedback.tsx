import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { GUEST_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function GuestFeedback() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [reservationId, setReservationId] = useState('');
  const [overallRating, setOverallRating] = useState(5);
  const [hospitalityRating, setHospitalityRating] = useState(5);
  const [cleanlinessRating, setCleanlinessRating] = useState(5);
  const [diningRating, setDiningRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [isComplaint, setIsComplaint] = useState(false);
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<any>('/guest/dashboard').then((d) => {
      setBookings(d.bookings || []);
      setHistory(d.feedback || []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string }>('/guest/feedback', {
      method: 'POST',
      body: JSON.stringify({
        reservationId: reservationId ? Number(reservationId) : undefined,
        overallRating,
        hospitalityRating,
        cleanlinessRating,
        diningRating,
        title,
        comment,
        isComplaint,
      }),
    });
    setMsg(res.message);
    setTitle('');
    setComment('');
    load();
  };

  return (
    <PortalLayout title="Post-Stay Feedback & Reviews" subtitle="Stage 6 · Feedback & Engagement" navItems={GUEST_NAV_ITEMS}>
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-ivory/10 bg-charcoal p-6 lg:col-span-6">
          <h2 className="font-serif text-2xl font-semibold text-ivory">Share Your Stay Experience</h2>
          <select value={reservationId} onChange={(e) => setReservationId(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory">
            <option value="">Select Stay (Optional)</option>
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>{b.booking_ref} — {b.room_name} ({b.status})</option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Overall', overallRating, setOverallRating],
              ['Hospitality', hospitalityRating, setHospitalityRating],
              ['Cleanliness', cleanlinessRating, setCleanlinessRating],
              ['Dining', diningRating, setDiningRating],
            ].map(([label, val, setter]: any) => (
              <div key={label}>
                <label className="mb-1 block font-mono text-[10px] uppercase text-gold">{label}</label>
                <select value={val} onChange={(e) => setter(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-2 py-2 text-xs text-ivory">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                </select>
              </div>
            ))}
          </div>

          <input type="text" placeholder="Review Headline" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
          <textarea rows={4} required placeholder="Tell us about your stay, hospitality, rooms, or dining..." value={comment} onChange={(e) => setComment(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
          <label className="flex items-center gap-2 text-xs text-stone">
            <input type="checkbox" checked={isComplaint} onChange={(e) => setIsComplaint(e.target.checked)} />
            Flag as a formal complaint requiring management resolution follow-up
          </label>
          <button type="submit" className="rounded-full bg-gold px-6 py-2.5 text-xs font-semibold text-charcoal-obsidian">
            Submit Feedback
          </button>
          {msg && <p className="text-xs text-emerald-300">{msg}</p>}
        </form>

        <div className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-6 lg:col-span-6">
          <h2 className="font-serif text-2xl font-semibold text-ivory">Submitted Feedback History</h2>
          {history.map((f) => (
            <div key={f.id} className="rounded-xl bg-charcoal-obsidian/70 p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-gold-light">{f.overall_rating}/5 ★ · {f.title || 'Stay Feedback'}</span>
                <StatusBadge value={f.moderation_status} />
              </div>
              <p className="mt-1 text-stone">{f.comment}</p>
              {f.management_response && (
                <p className="mt-2 rounded-lg bg-forest/40 p-2 text-ivory">
                  <strong>Management Response:</strong> {f.management_response}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </PortalLayout>
  );
}
