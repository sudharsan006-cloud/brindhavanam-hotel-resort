import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { GUEST_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';

export function GuestProfile() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [dietary, setDietary] = useState('');
  const [pillow, setPillow] = useState('');
  const [saved, setSaved] = useState('');

  useEffect(() => {
    apiFetch<any>('/guest/dashboard').then((d) => {
      if (d.guest) {
        setFullName(d.guest.full_name || '');
        setPhone(d.guest.phone || '');
        setCity(d.guest.city || '');
        setCountry(d.guest.country || '');
        setDietary(d.guest.preferences?.dietary || '');
        setPillow(d.guest.preferences?.pillow || '');
      }
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/guest/profile', {
      method: 'PUT',
      body: JSON.stringify({
        fullName,
        phone,
        city,
        country,
        preferences: { dietary, pillow },
      }),
    });
    setSaved('Profile & stay preferences updated.');
  };

  return (
    <PortalLayout title="Guest Profile & Preferences" subtitle="Guest Portal" navItems={GUEST_NAV_ITEMS}>
      <form onSubmit={handleSave} className="max-w-2xl space-y-4 rounded-2xl border border-ivory/10 bg-charcoal p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Full Name</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Phone</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">City</label>
            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Country</label>
            <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Dietary Preference</label>
            <input type="text" value={dietary} onChange={(e) => setDietary(e.target.value)} placeholder="e.g. Vegetarian, Gluten Conscious" className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Pillow / Room Preference</label>
            <input type="text" value={pillow} onChange={(e) => setPillow(e.target.value)} placeholder="e.g. Soft Feather, Quiet Floor" className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-sm text-ivory" />
          </div>
        </div>
        <button type="submit" className="rounded-full bg-gold px-6 py-2.5 text-xs font-semibold text-charcoal-obsidian">
          Save Preferences
        </button>
        {saved && <p className="text-xs text-emerald-300">{saved}</p>}
      </form>
    </PortalLayout>
  );
}
