import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { AncillaryService, PackageItem } from '../../types';

export function ExperiencesPackagesAncillaryManager({
  mode,
}: {
  mode: 'experiences' | 'packages' | 'ancillary';
}) {
  const [expBookings, setExpBookings] = useState<any[]>([]);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [pkgEnquiries, setPkgEnquiries] = useState<any[]>([]);
  const [ancillary, setAncillary] = useState<AncillaryService[]>([]);
  const [serviceRequests, setServiceRequests] = useState<any[]>([]);

  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgCat, setPkgCat] = useState('Seasonal Offers');
  const [pkgPrice, setPkgPrice] = useState('29900');
  const [pkgDesc, setPkgDesc] = useState('');

  const [ancName, setAncName] = useState('');
  const [ancCat, setAncCat] = useState('Other Guest Services');
  const [ancPrice, setAncPrice] = useState('1200');
  const [ancDesc, setAncDesc] = useState('');

  const load = () => {
    if (mode === 'experiences') {
      apiFetch<any[]>('/operations/experience-bookings').then(setExpBookings);
    } else if (mode === 'packages') {
      Promise.all([
        apiFetch<PackageItem[]>('/public/packages'),
        apiFetch<any[]>('/operations/package-enquiries'),
      ]).then(([p, pe]) => {
        setPackages(p);
        setPkgEnquiries(pe);
      });
    } else {
      Promise.all([
        apiFetch<AncillaryService[]>('/public/ancillary'),
        apiFetch<any[]>('/operations/service-requests'),
      ]).then(([a, sr]) => {
        setAncillary(a);
        setServiceRequests(sr);
      });
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const updateExp = async (id: number, status: string) => {
    await apiFetch(`/operations/experience-bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const addPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/operations/packages', {
      method: 'POST',
      body: JSON.stringify({
        title: pkgTitle,
        category: pkgCat,
        price: Number(pkgPrice),
        description: pkgDesc,
        durationNights: 2,
        services: [{ pillarType: 'Room Accommodation', serviceLabel: 'Included Sanctuary Stay' }],
      }),
    });
    setPkgTitle('');
    setPkgDesc('');
    load();
  };

  const addAncillary = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/operations/ancillary', {
      method: 'POST',
      body: JSON.stringify({ name: ancName, category: ancCat, price: Number(ancPrice), description: ancDesc }),
    });
    setAncName('');
    setAncDesc('');
    load();
  };

  const updateSr = async (id: number, status: string) => {
    await apiFetch(`/operations/service-requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const titles = {
    experiences: ['Leisure & Experiences Participation', 'Pillar 4 · Guest Participation Tracking'],
    packages: ['Packages & Partnerships', 'Pillar 5 · Curated Bundles & Corporate Tie-ups'],
    ancillary: ['Ancillary Services & Support Queue', 'Pillar 6 & Dept 4.6 · Concierge & Service Dispatch'],
  }[mode];

  return (
    <PortalLayout title={titles[0]} subtitle={titles[1]} navItems={MANAGEMENT_NAV_ITEMS}>
      {mode === 'experiences' && (
        <div className="space-y-3">
          {expBookings.map((eb) => (
            <div key={eb.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gold-light">{eb.booking_ref}</span>
                  <StatusBadge value={eb.status} />
                </div>
                <h2 className="mt-1 font-serif text-xl font-semibold text-ivory">{eb.experience_title}</h2>
                <p className="text-stone">{eb.guest_name} · {String(eb.scheduled_date).slice(0, 10)} at {eb.time_slot} ({eb.participants} guests) · ₹{Number(eb.total_amount).toLocaleString('en-IN')}</p>
              </div>
              <div className="flex gap-2">
                {eb.status === 'requested' && (
                  <button type="button" onClick={() => updateExp(eb.id, 'confirmed')} className="rounded-lg bg-sky-800 px-3 py-1.5 text-white">Confirm</button>
                )}
                {eb.status !== 'participated' && (
                  <button type="button" onClick={() => updateExp(eb.id, 'participated')} className="rounded-lg bg-emerald-800 px-3 py-1.5 text-white">Mark Participated &amp; Post Revenue</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {mode === 'packages' && (
        <div className="space-y-6">
          <form onSubmit={addPackage} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
            <input type="text" required placeholder="Package Title" value={pkgTitle} onChange={(e) => setPkgTitle(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <select value={pkgCat} onChange={(e) => setPkgCat(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              <option>Tour Packages</option>
              <option>Corporate Tie-ups</option>
              <option>Travel Agent Partnerships</option>
              <option>Seasonal Offers</option>
            </select>
            <input type="number" required placeholder="Price" value={pkgPrice} onChange={(e) => setPkgPrice(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <input type="text" required placeholder="Description" value={pkgDesc} onChange={(e) => setPkgDesc(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Create Package</button>
          </form>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <h2 className="font-serif text-xl font-semibold text-ivory">Configured Packages ({packages.length})</h2>
              {packages.map((p) => (
                <div key={p.id} className="rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                  <p className="font-semibold text-ivory">{p.title}</p>
                  <p className="text-stone">{p.category} · {p.duration_nights}N · ₹{Number(p.price).toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
            <div className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <h2 className="font-serif text-xl font-semibold text-ivory">Package Enquiries ({pkgEnquiries.length})</h2>
              {pkgEnquiries.map((pe) => (
                <div key={pe.id} className="rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                  <div className="flex justify-between"><strong className="text-ivory">{pe.contact_name}</strong><StatusBadge value={pe.status} /></div>
                  <p className="text-stone">{pe.package_title} · {pe.organization_name || pe.contact_email}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {mode === 'ancillary' && (
        <div className="space-y-6">
          <form onSubmit={addAncillary} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
            <input type="text" required placeholder="Service Name" value={ancName} onChange={(e) => setAncName(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <select value={ancCat} onChange={(e) => setAncCat(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              <option>Laundry</option>
              <option>Transport</option>
              <option>Merchandise</option>
              <option>Other Guest Services</option>
            </select>
            <input type="number" required placeholder="Price" value={ancPrice} onChange={(e) => setAncPrice(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <input type="text" required placeholder="Description" value={ancDesc} onChange={(e) => setAncDesc(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Add Service</button>
          </form>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-2 rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <h2 className="font-serif text-xl font-semibold text-ivory">Guest Service &amp; Concierge Dispatch</h2>
              {serviceRequests.map((sr) => (
                <div key={sr.id} className="rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-gold-light">{sr.request_ref} · {sr.guest_name || 'Guest'}</span>
                    <StatusBadge value={sr.status} />
                  </div>
                  <p className="mt-1 font-semibold text-ivory">{sr.title}</p>
                  <p className="text-stone/80">{sr.details} {sr.charge_amount > 0 ? `· ₹${sr.charge_amount}` : ''}</p>
                  <div className="mt-2 flex gap-1.5">
                    {sr.status !== 'completed' && (
                      <>
                        <button type="button" onClick={() => updateSr(sr.id, 'in_progress')} className="rounded border border-ivory/15 px-2 py-0.5 text-[10px] text-ivory">In Progress</button>
                        <button type="button" onClick={() => updateSr(sr.id, 'completed')} className="rounded bg-emerald-800 px-2 py-0.5 text-[10px] text-white">Complete &amp; Post</button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <h2 className="font-serif text-xl font-semibold text-ivory">Ancillary Catalog ({ancillary.length})</h2>
              {ancillary.map((a) => (
                <div key={a.id} className="flex justify-between rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                  <div>
                    <p className="font-semibold text-ivory">{a.name}</p>
                    <p className="text-stone/80">{a.category} · {a.description}</p>
                  </div>
                  <span className="font-mono text-gold-light">₹{Number(a.price).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
