import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import type { ExperienceItem } from '../../types';

export function ExperiencesPage() {
  const { user } = useAuth();
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [selectedId, setSelectedId] = useState<number>(0);
  const [guestName, setGuestName] = useState(user?.fullName || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [scheduledDate, setScheduledDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [timeSlot, setTimeSlot] = useState('17:00');
  const [participants, setParticipants] = useState(2);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch<ExperienceItem[]>('/public/experiences').then((data) => {
      setExperiences(data);
      if (data.length) setSelectedId(data[0].id);
    });
  }, []);

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string; booking: { booking_ref: string } }>('/public/experiences/book', {
      method: 'POST',
      body: JSON.stringify({
        experienceId: selectedId,
        guestName,
        guestEmail,
        scheduledDate,
        timeSlot,
        participants,
      }),
    });
    setMsg(`${res.message} Ref: ${res.booking.booking_ref}`);
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="border-b border-stone pb-6">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
            Pillar 04 · Leisure &amp; Experiences
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
            Pool Sanctuary, Ayurvedic Wellness &amp; Local Trails
          </h1>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {experiences.map((ex) => (
            <div key={ex.id} className="overflow-hidden rounded-2xl border border-stone bg-ivory-paper shadow-sm">
              <img src={ex.images?.[0] || '/images/pool-spa.jpg'} alt={ex.title} className="h-56 w-full object-cover" />
              <div className="p-6">
                <span className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">{ex.category}</span>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-forest">{ex.title}</h2>
                <p className="mt-2 text-xs text-charcoal-muted">{ex.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-stone pt-3 text-xs">
                  <span className="font-semibold text-forest">
                    {ex.duration_minutes} mins · ₹{Number(ex.price).toLocaleString('en-IN')} / guest
                  </span>
                  <span className="text-charcoal-muted">{ex.schedule_info}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <section className="mt-14 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8">
          <h2 className="font-serif text-3xl font-semibold text-forest">Reserve an Activity or Spa Session</h2>
          <form onSubmit={submitBooking} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <select value={selectedId} onChange={(e) => setSelectedId(Number(e.target.value))} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
              {experiences.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.title} (₹{Number(ex.price).toLocaleString('en-IN')})</option>
              ))}
            </select>
            <input type="text" required placeholder="Guest Name" value={guestName} onChange={(e) => setGuestName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="email" placeholder="Guest Email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="date" required value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
              <option value="06:15">06:15 — Dawn Session</option>
              <option value="10:00">10:00 — Morning Session</option>
              <option value="16:30">16:30 — Afternoon Session</option>
              <option value="17:00">17:00 — Golden Hour Session</option>
            </select>
            <div className="flex gap-2">
              <input type="number" min={1} max={10} value={participants} onChange={(e) => setParticipants(Number(e.target.value))} className="w-24 rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <button type="submit" className="flex-1 rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory">
                Book Session
              </button>
            </div>
          </form>
          {msg && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">{msg}</p>}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
