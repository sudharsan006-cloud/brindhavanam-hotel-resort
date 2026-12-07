import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import type { EventVenue } from '../../types';

export function VenueDetailPage() {
  const { id } = useParams();
  const [venue, setVenue] = useState<(EventVenue & { bookedDates?: Array<{ event_date: string; status: string }> }) | null>(null);
  const [organizerName, setOrganizerName] = useState('');
  const [organizerEmail, setOrganizerEmail] = useState('');
  const [organizerPhone, setOrganizerPhone] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [expectedGuests, setExpectedGuests] = useState(100);
  const [requirements, setRequirements] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiFetch<any>(`/public/venues/${id}`).then(setVenue);
  }, [id]);

  const handleEnquire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!venue) return;
    const res = await apiFetch<{ message: string; booking: { enquiry_ref: string } }>('/public/events/enquire', {
      method: 'POST',
      body: JSON.stringify({
        eventId: venue.id,
        organizerName,
        organizerEmail,
        organizerPhone,
        eventType: venue.category,
        eventDate,
        expectedGuests,
        requirements,
      }),
    });
    setMsg(`${res.message} Ref: ${res.booking.enquiry_ref}`);
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        {!venue ? (
          <p className="text-sm text-charcoal-muted">Loading venue details...</p>
        ) : (
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <img src={venue.images?.[0] || '/images/event-banquet.jpg'} alt={venue.venue_name} className="h-80 w-full rounded-2xl object-cover" />
              <span className="font-mono text-xs uppercase tracking-wider text-gold-deep">{venue.category}</span>
              <h1 className="font-serif text-4xl font-semibold text-forest">{venue.venue_name}</h1>
              <p className="text-sm leading-relaxed text-charcoal-muted">{venue.description}</p>
              <div className="grid grid-cols-3 gap-4 rounded-2xl border border-stone bg-ivory-paper p-4 text-xs">
                <div><p className="text-charcoal-muted">Capacity</p><p className="font-semibold text-forest">{venue.capacity_min}–{venue.capacity_max} guests</p></div>
                <div><p className="text-charcoal-muted">Floor Area</p><p className="font-semibold text-forest">{venue.area_sqft || 4000} sq.ft</p></div>
                <div><p className="text-charcoal-muted">Starting Quote</p><p className="font-semibold text-forest">₹{Number(venue.base_rate).toLocaleString('en-IN')}</p></div>
              </div>
              {venue.bookedDates && venue.bookedDates.length > 0 && (
                <div className="rounded-xl border border-stone bg-ivory-warm p-4 text-xs">
                  <p className="font-semibold text-forest">Reserved / Quoted Upcoming Dates</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {venue.bookedDates.map((d, i) => (
                      <span key={i} className="rounded-full bg-ivory px-3 py-1 font-mono text-[11px]">{String(d.event_date).slice(0, 10)} ({d.status})</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleEnquire} className="space-y-4 rounded-2xl border border-stone bg-ivory-paper p-6 lg:col-span-5">
              <h2 className="font-serif text-2xl font-semibold text-forest">Request Venue Quotation</h2>
              <input type="text" required placeholder="Organizer Name" value={organizerName} onChange={(e) => setOrganizerName(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm" />
              <input type="email" required placeholder="Email" value={organizerEmail} onChange={(e) => setOrganizerEmail(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm" />
              <input type="text" required placeholder="Phone" value={organizerPhone} onChange={(e) => setOrganizerPhone(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm" />
              <input type="date" required value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm" />
              <input type="number" min={10} max={venue.capacity_max} required value={expectedGuests} onChange={(e) => setExpectedGuests(Number(e.target.value))} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm" />
              <textarea rows={3} placeholder="Decoration, catering, rooms needed..." value={requirements} onChange={(e) => setRequirements(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm" />
              <button type="submit" className="w-full rounded-full bg-forest py-3 text-xs font-semibold uppercase tracking-wider text-ivory">
                Submit Venue Enquiry
              </button>
              {msg && <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">{msg}</p>}
            </form>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
