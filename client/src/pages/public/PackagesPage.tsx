import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import type { PackageItem } from '../../types';

export function PackagesPage() {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [packageId, setPackageId] = useState<number>(0);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');

  useEffect(() => {
    apiFetch<PackageItem[]>('/public/packages').then((d) => {
      setPackages(d);
      if (d.length) setPackageId(d[0].id);
    });
  }, []);

  const submitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string }>('/public/enquiries', {
      method: 'POST',
      body: JSON.stringify({
        leadType: 'package_enquiry',
        fullName,
        email,
        phone,
        organizationName,
        packageId,
        subject: `Package Enquiry #${packageId}`,
        message: message || 'Interested in configurable package details.',
      }),
    });
    setReply(res.message);
    setMessage('');
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="border-b border-stone pb-6">
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
            Pillar 05 · Packages &amp; Partnerships
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
            Multi-Pillar Stays, Corporate Tie-Ups &amp; Travel Alliances
          </h1>
          <p className="mt-2 text-xs text-charcoal-muted">
            Packages below represent configurable bundles combining accommodation, dining,
            leisure, and partner property itineraries.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {packages.map((pkg) => (
            <div key={pkg.id} className="rounded-2xl border border-stone bg-ivory-paper p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-wider text-gold-deep">{pkg.category}</span>
                <span className="font-mono text-xs text-forest">{pkg.duration_nights} Nights</span>
              </div>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-forest">{pkg.title}</h2>
              <p className="mt-2 text-xs text-charcoal-muted">{pkg.description}</p>
              <ul className="mt-4 space-y-1.5 text-xs text-forest">
                {pkg.services.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-gold-deep" />
                    <span><strong className="font-medium">{s.pillarType}:</strong> {s.serviceLabel}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex items-center justify-between border-t border-stone pt-4">
                <span className="font-serif text-2xl font-semibold text-forest">₹{Number(pkg.price).toLocaleString('en-IN')}</span>
                <span className="text-xs text-charcoal-muted">{pkg.partner_name}</span>
              </div>
            </div>
          ))}
        </div>

        <section className="mt-14 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8">
          <h2 className="font-serif text-3xl font-semibold text-forest">Package &amp; Partnership Enquiry</h2>
          <form onSubmit={submitEnquiry} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <select value={packageId} onChange={(e) => setPackageId(Number(e.target.value))} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
              {packages.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            <input type="text" required placeholder="Contact Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="text" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="text" placeholder="Company / Travel Agency (Optional)" value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="text" required placeholder="Preferred Dates & Notes" value={message} onChange={(e) => setMessage(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <button type="submit" className="rounded-xl bg-forest px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory sm:col-span-2 lg:col-span-3">
              Submit Package Enquiry
            </button>
          </form>
          {reply && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">{reply}</p>}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
