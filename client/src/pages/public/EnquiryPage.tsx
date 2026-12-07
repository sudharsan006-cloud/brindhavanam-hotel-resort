import { useState } from 'react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';

export function EnquiryPage() {
  const [leadType, setLeadType] = useState<'guest_enquiry' | 'event_enquiry' | 'corporate_tie_up' | 'package_enquiry'>('guest_enquiry');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('Website');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string }>('/public/enquiries', {
      method: 'POST',
      body: JSON.stringify({ leadType, fullName, email, phone, source, subject, message }),
    });
    setStatus(res.message);
    setMessage('');
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-3xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
          Direct Enquiry Pipeline
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest">
          Guest, Corporate &amp; Custom Stay Enquiry
        </h1>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Enquiry Type</label>
              <select value={leadType} onChange={(e) => setLeadType(e.target.value as any)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
                <option value="guest_enquiry">Room / Resort Stay Enquiry</option>
                <option value="event_enquiry">Wedding / Banquet Enquiry</option>
                <option value="corporate_tie_up">Corporate Partnership / Tie-up</option>
                <option value="package_enquiry">Tour / Travel Agent Package</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Discovery Channel</label>
              <select value={source} onChange={(e) => setSource(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
                <option>Website</option>
                <option>Social Media</option>
                <option>Digital Ads</option>
                <option>Travel Agents</option>
                <option>Referral Network</option>
                <option>Offline Marketing</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <input type="text" required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="email" required placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input type="text" placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="text" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
          </div>
          <textarea rows={4} required placeholder="Dates, room count, event requirements, or partnership details..." value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
          <button type="submit" className="rounded-full bg-forest px-6 py-3 text-xs font-semibold uppercase tracking-wider text-ivory">
            Submit Enquiry
          </button>
          {status && <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">{status}</p>}
        </form>
      </main>
      <PublicFooter />
    </div>
  );
}
