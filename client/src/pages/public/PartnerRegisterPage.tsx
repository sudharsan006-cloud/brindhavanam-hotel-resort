import { useState } from 'react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';

const WORKFLOW_STEPS = [
  'Property Lead',
  'Owner Contacted',
  'Property Info Collected',
  'Verification',
  'Inventory Added',
  'Management Approval',
  'Published Listing',
];

export function PartnerRegisterPage() {
  const [ownerName, setOwnerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [partnerRole, setPartnerRole] = useState<'owner' | 'aggregator' | 'social_builder' | 'operator'>('owner');
  const [propertyName, setPropertyName] = useState('');
  const [category, setCategory] = useState('Boutique Villas');
  const [destination, setDestination] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [description, setDescription] = useState('');
  const [baseNightlyRate, setBaseNightlyRate] = useState(8500);
  const [totalUnits, setTotalUnits] = useState(4);
  const [facilitiesText, setFacilitiesText] = useState('Garden Deck, Wi-Fi, Private Parking');
  const [result, setResult] = useState<{ property_code: string; name: string; onboarding_stage: string } | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch<{ property: { property_code: string; name: string; onboarding_stage: string } }>(
        '/auth/partner-register',
        {
          method: 'POST',
          body: JSON.stringify({
            ownerName,
            companyName,
            email,
            phone,
            partnerRole,
            propertyName,
            category,
            destination,
            locationAddress,
            description,
            baseNightlyRate,
            totalUnits,
            facilities: facilitiesText.split(',').map((s) => s.trim()).filter(Boolean),
          }),
        }
      );
      setResult(res.property);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
          Partner Property Onboarding
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
          Join the Brindhavanam Property Network
        </h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          Open to independent property owners, aggregators, social builders, and regional
          operators. Partner properties remain transparently distinguished from
          Brindhavanam-owned estates.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {WORKFLOW_STEPS.map((step, i) => (
            <span key={step} className="rounded-full border border-stone bg-ivory-paper px-3 py-1 text-[11px] font-medium text-forest">
              {i + 1}. {step}
            </span>
          ))}
        </div>

        {result ? (
          <div className="mt-8 rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-950">
            <h2 className="font-serif text-2xl font-semibold">Property Submitted to Onboarding Pipeline</h2>
            <p className="mt-2 text-sm">
              <strong>{result.name}</strong> ({result.property_code}) is now recorded at stage{' '}
              <span className="font-mono uppercase">{result.onboarding_stage}</span> and awaits
              verification and Executive Management approval before public listing.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-forest">Owner / Partner Details</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <input type="text" required placeholder="Owner / Representative Name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <input type="text" placeholder="Company / Collective Name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <input type="email" required placeholder="Contact Email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <input type="text" required placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            </div>

            <h2 className="pt-2 font-serif text-2xl font-semibold text-forest">Property Specifications</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <select value={partnerRole} onChange={(e) => setPartnerRole(e.target.value as any)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
                <option value="owner">Property Owner</option>
                <option value="aggregator">Property Aggregator</option>
                <option value="social_builder">Social Builder</option>
                <option value="operator">Hospitality Operator</option>
              </select>
              <input type="text" required placeholder="Property Name" value={propertyName} onChange={(e) => setPropertyName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <input type="text" required placeholder="Category (e.g. Estate Villas)" value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <input type="text" required placeholder="Destination / Region" value={destination} onChange={(e) => setDestination(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <input type="number" min={0} required placeholder="Base Nightly Rate (INR)" value={baseNightlyRate} onChange={(e) => setBaseNightlyRate(Number(e.target.value))} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              <input type="number" min={1} required placeholder="Accommodation Units" value={totalUnits} onChange={(e) => setTotalUnits(Number(e.target.value))} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            </div>
            <input type="text" required placeholder="Full Property Address" value={locationAddress} onChange={(e) => setLocationAddress(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="text" placeholder="Facilities (comma separated)" value={facilitiesText} onChange={(e) => setFacilitiesText(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <textarea rows={4} required placeholder="Describe accommodation layout, hospitality character, and availability..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />

            {error && <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">{error}</p>}
            <button type="submit" className="rounded-full bg-forest px-6 py-3 text-xs font-semibold uppercase tracking-wider text-ivory">
              Submit Partner Property for Review
            </button>
          </form>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
