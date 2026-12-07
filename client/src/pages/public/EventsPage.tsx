import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import type { EventVenue } from '../../types';

export function EventsPage() {
  const [venues, setVenues] = useState<EventVenue[]>([]);
  const [eventId, setEventId] = useState<number>(0);
  const [organizerName, setOrganizerName] = useState('');
  const [organizerEmail, setOrganizerEmail] = useState('');
  const [organizerPhone, setOrganizerPhone] = useState('');
  const [eventType, setEventType] = useState('Wedding Celebration');
  const [eventDate, setEventDate] = useState('');
  const [expectedGuests, setExpectedGuests] = useState(120);
  const [requirements, setRequirements] = useState('');
  const [resultMsg, setResultMsg] = useState('');

  useEffect(() => {
    apiFetch<EventVenue[]>('/public/venues').then((data) => {
      setVenues(data);
      if (data.length) setEventId(data[0].id);
    });
  }, []);

  const submitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string; booking: { enquiry_ref: string } }>(
      '/public/events/enquire',
      {
        method: 'POST',
        body: JSON.stringify({
          eventId,
          organizerName,
          organizerEmail,
          organizerPhone,
          eventType,
          eventDate,
          expectedGuests,
          requirements,
        }),
      }
    );
    setResultMsg(`${res.message} Reference: ${res.booking.enquiry_ref}`);
    setRequirements('');
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="border-b border-stone pb-6">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
            Pillar 03 · Events &amp; Banquets
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
            Marriage Halls, Conferences &amp; Social Gatherings
          </h1>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {venues.map((v) => (
            <div key={v.id} className="overflow-hidden rounded-2xl border border-stone bg-ivory-paper shadow-sm">
              <img src={v.images?.[0] || '/images/event-banquet.jpg'} alt={v.venue_name} className="h-56 w-full object-cover" />
              <div className="p-6">
                <span className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">{v.category}</span>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-forest">{v.venue_name}</h2>
                <p className="mt-2 text-xs text-charcoal-muted">{v.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(v.amenities || []).map((a) => (
                    <span key={a} className="rounded-full bg-ivory-warm px-2.5 py-1 text-[10px] text-forest">{a}</span>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-stone pt-4">
                  <div className="text-xs">
                    <p className="font-semibold text-forest">{v.capacity_min}–{v.capacity_max} guests · {v.area_sqft} sq.ft</p>
                    <p className="text-charcoal-muted">Base quote from ₹{Number(v.base_rate).toLocaleString('en-IN')} {v.pricing_unit}</p>
                  </div>
                  <Link to={`/venues/${v.id}`} className="rounded-full bg-forest px-4 py-2 text-xs font-semibold text-ivory">
                    Venue Details →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <section className="mt-16 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8">
          <h2 className="font-serif text-3xl font-semibold text-forest">Submit Event Enquiry &amp; Request Quotation</h2>
          <form onSubmit={submitEnquiry} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <select value={eventId} onChange={(e) => setEventId(Number(e.target.value))} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
              {venues.map((v) => (
                <option key={v.id} value={v.id}>{v.venue_name} ({v.capacity_max} max)</option>
              ))}
            </select>
            <input type="text" required placeholder="Organizer / Family / Company Name" value={organizerName} onChange={(e) => setOrganizerName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="email" required placeholder="Email" value={organizerEmail} onChange={(e) => setOrganizerEmail(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="text" required placeholder="Phone" value={organizerPhone} onChange={(e) => setOrganizerPhone(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
              <option>Wedding Celebration</option>
              <option>Corporate Conference</option>
              <option>Executive Summit</option>
              <option>Social Gathering / Reception</option>
            </select>
            <input type="date" required value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="number" min={10} required placeholder="Expected Guests" value={expectedGuests} onChange={(e) => setExpectedGuests(Number(e.target.value))} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <textarea rows={2} placeholder="Catering, stage, stay blocks, or audio-visual requirements..." value={requirements} onChange={(e) => setRequirements(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2 text-sm sm:col-span-2" />
            <button type="submit" className="rounded-xl bg-forest px-5 py-3 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-forest-soft">
              Request Event Quotation
            </button>
          </form>
          {resultMsg && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">{resultMsg}</p>}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
