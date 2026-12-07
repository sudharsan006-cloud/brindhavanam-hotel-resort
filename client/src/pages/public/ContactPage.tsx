import { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';

export function ContactPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string }>('/public/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        leadType: 'guest_enquiry',
        fullName,
        email,
        phone,
        source: 'Contact Us Page',
        subject: subject || 'General Contact Message',
        message,
      }),
    });
    setDone(res.message);
    setMessage('');
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
              Concierge &amp; Direct Desk
            </p>
            <h1 className="font-serif text-4xl font-semibold text-forest sm:text-5xl">
              Contact Brindhavanam
            </h1>
            <p className="text-sm text-charcoal-muted">
              Reach our reservations, event planning, corporate tie-ups, or partner
              property onboarding teams directly.
            </p>
            <div className="space-y-4 rounded-2xl border border-stone bg-ivory-paper p-6 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-gold-deep" />
                <div>
                  <p className="font-semibold text-forest">Flagship Sanctuary Address</p>
                  <p className="text-xs text-charcoal-muted">Brindhavanam Sanctuary Avenue, Western Ghats Foothills</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-gold-deep" />
                <div>
                  <p className="font-semibold text-forest">24/7 Reservations &amp; Call Center</p>
                  <p className="text-xs text-charcoal-muted">+91 98400 10001</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-gold-deep" />
                <div>
                  <p className="font-semibold text-forest">Hospitality Desk Email</p>
                  <p className="text-xs text-charcoal-muted">concierge@brindhavanam.com</p>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-serif text-2xl font-semibold text-forest">Send a Direct Message</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <input type="text" required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <input type="email" required placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <input type="text" placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <input type="text" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            </div>
            <textarea rows={5} required placeholder="How may our hospitality team assist you?" value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <button type="submit" className="rounded-full bg-forest px-6 py-3 text-xs font-semibold uppercase tracking-wider text-ivory">
              Send Message
            </button>
            {done && <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">{done}</p>}
          </form>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
