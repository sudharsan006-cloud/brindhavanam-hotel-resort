import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileLock2, Plus, Trash2, Upload } from 'lucide-react';
import { parseApiErrorPayload } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { MembershipSubnav } from '../../components/navigation/MembershipSubnav';
import type { User } from '../../types';

const OWNER_WORKFLOW = [
  '1. Owner Registration',
  '2. Verification',
  '3. Property Inspection',
  '4. Management Approval',
  '5. Published Listing',
  '6. Owner Calendar Control',
];

const PRESET_IMAGES = [
  { url: '/images/partner-estate.jpg', label: 'Partner Estate Villa' },
  { url: '/images/room-villa.jpg', label: 'Sanctuary Plunge Villa' },
  { url: '/images/room-luxury.jpg', label: 'Luxury Timber Suite' },
  { url: '/images/resort-hero.jpg', label: 'Courtyard Grounds' },
];

const FACILITY_CHIPS = [
  'Private Courtyard',
  'Wi-Fi',
  'Private Parking',
  'Breakfast Kitchen',
  'Air Conditioning',
  'Swimming Pool',
  '24x7 Caretaker',
  'Garden Deck',
];

export function OwnerMembershipRegisterPage() {
  const { user, updateSession } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [companyName, setCompanyName] = useState('');

  const [propertyOwnershipType, setPropertyOwnershipType] = useState('Freehold Private Ownership');
  const [propertyName, setPropertyName] = useState('');
  const [propertyType, setPropertyType] = useState('Boutique Villa');
  const [propertyLocation, setPropertyLocation] = useState('');
  const [numberOfRooms, setNumberOfRooms] = useState(4);
  const [accommodationCapacity, setAccommodationCapacity] = useState(8);
  const [propertyDescription, setPropertyDescription] = useState('');
  const [selectedImage, setSelectedImage] = useState('/images/partner-estate.jpg');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([
    'Private Courtyard',
    'Wi-Fi',
    'Private Parking',
  ]);
  const [customFacilities, setCustomFacilities] = useState('');
  const [expectedPrice, setExpectedPrice] = useState(9500);
  const [availabilityStatus, setAvailabilityStatus] = useState<
    'available' | 'not_available' | 'partially_available' | 'temporarily_closed'
  >('available');
  const [availabilityInfo, setAvailabilityInfo] = useState('Open for seasonal bookings year-round');

  const [documents, setDocuments] = useState<
    Array<{
      documentType: 'title_deed' | 'tax_receipt' | 'noc_fire_safety' | 'identity_kyc' | 'bank_mandate' | 'other';
      documentTitle: string;
      documentRefNumber: string;
      fileName: string;
    }>
  >([
    {
      documentType: 'title_deed',
      documentTitle: 'Property Ownership Title Deed',
      documentRefNumber: '',
      fileName: '',
    },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<any>(null);

  const toggleFacility = (item: string) => {
    setSelectedFacilities((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const addDocumentRow = () => {
    setDocuments((prev) => [
      ...prev,
      { documentType: 'identity_kyc', documentTitle: '', documentRefNumber: '', fileName: '' },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      const imgs = [customImageUrl.trim(), selectedImage].filter(Boolean);
      const allFacilities = [
        ...selectedFacilities,
        ...customFacilities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ];

      const res = await fetch('/api/owner/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('brindhavanam_auth_token')
            ? { Authorization: `Bearer ${localStorage.getItem('brindhavanam_auth_token')}` }
            : {}),
        },
        body: JSON.stringify({
          fullName,
          email,
          mobileNumber,
          ...(user ? {} : { password }),
          address,
          companyName: companyName || undefined,
          propertyOwnershipType,
          propertyName,
          propertyType,
          propertyLocation,
          numberOfRooms,
          accommodationCapacity,
          propertyDescription,
          propertyImages: imgs,
          facilities: Array.from(new Set(allFacilities)),
          expectedPrice,
          availabilityStatus,
          availabilityInfo,
          documents: documents
            .filter((d) => d.documentTitle.trim().length >= 2)
            .map((d) => ({ ...d, fileName: d.fileName || undefined, documentRefNumber: d.documentRefNumber || undefined })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const parsedErr = parseApiErrorPayload(data, res.status);
        setError(parsedErr.message);
        setFieldErrors(parsedErr.fieldErrors || {});
        return;
      }
      if (data.token && data.user) {
        updateSession(data.token, data.user as User);
      }
      setSubmitted(data);
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <div className="pt-[60px]">
        <MembershipSubnav />
      </div>
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
          Pathway 01 · Property Owner Membership Registration
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
          Associate Your Property with Brindhavanam
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-charcoal-muted">
          Submit your estate details and private ownership verification records, then manage
          date-specific availability directly from your Property Owner Dashboard.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {OWNER_WORKFLOW.map((step) => (
            <span key={step} className="rounded-full border border-stone bg-ivory-paper px-3 py-1 text-[11px] text-forest">
              {step}
            </span>
          ))}
        </div>

        {submitted ? (
          <div className="mt-8 rounded-2xl border border-emerald-300 bg-emerald-50 p-7 text-emerald-950">
            <div className="flex items-center gap-2 font-serif text-2xl font-semibold">
              <CheckCircle2 className="h-6 w-6 text-emerald-700" />
              <span>Property Owner Membership Registered</span>
            </div>
            <p className="mt-2 text-sm">
              Membership ID: <code className="font-mono font-semibold">{submitted.membership?.membership_code}</code> ·
              Property: <strong>{submitted.property?.name}</strong> ({submitted.property?.property_code})
            </p>
            <p className="mt-2 text-xs text-emerald-900">
              Your property is now in the ownership verification and inspection review queue. You can already
              manage availability calendars from your Property Owner Dashboard.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/owner/dashboard"
                className="rounded-full bg-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory"
              >
                Open Property Owner Dashboard →
              </Link>
              <Link
                to="/membership/join"
                className="rounded-full border border-forest px-5 py-2.5 text-xs font-semibold text-forest"
              >
                Also Add Guest Membership (Multi-Role)
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-6 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-forest">
              1. Owner Profile &amp; Account Credentials
            </h2>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Senthil Nathan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                />
                {fieldErrors.fullName && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.fullName}</p>}
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  readOnly={Boolean(user)}
                  placeholder="owner@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm read-only:opacity-75"
                />
                {fieldErrors.email && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.email}</p>}
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Mobile Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="+91 98400 00000"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                />
                {fieldErrors.mobileNumber && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.mobileNumber}</p>}
              </div>

              {!user && (
                <div>
                  <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                    Portal Password (min 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="Create password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                  />
                  {fieldErrors.password && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.password}</p>}
                </div>
              )}

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-charcoal-muted">
                  Company / Estate Entity (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Nilgiri Heritage Estates"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Property Ownership Type *
                </label>
                <select
                  value={propertyOwnershipType}
                  onChange={(e) => setPropertyOwnershipType(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                >
                  <option value="Freehold Private Ownership">Freehold Private Ownership</option>
                  <option value="Joint Family Estate">Joint Family Estate</option>
                  <option value="Long-Term Leasehold">Long-Term Leasehold</option>
                  <option value="Corporate / Trust Owned">Corporate / Trust Owned</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                Owner Residential or Property Street Address *
              </label>
              <input
                type="text"
                required
                placeholder="Street, City, State & PIN"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
              />
              {fieldErrors.address && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.address}</p>}
            </div>

            <h2 className="pt-3 font-serif text-2xl font-semibold text-forest">
              2. Property Inventory &amp; Pricing Specifications
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Property Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Serene Mist Villa"
                  value={propertyName}
                  onChange={(e) => setPropertyName(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                />
                {fieldErrors.propertyName && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.propertyName}</p>}
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Property Type *
                </label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                >
                  <option value="Boutique Villa">Boutique Villa</option>
                  <option value="Estate Bungalow">Estate Bungalow</option>
                  <option value="Heritage Courtyard">Heritage Courtyard</option>
                  <option value="Eco-Retreat Cottage">Eco-Retreat Cottage</option>
                  <option value="Luxury Resort Wing">Luxury Resort Wing</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Property Location / Region *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Coorg, Karnataka"
                  value={propertyLocation}
                  onChange={(e) => setPropertyLocation(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                />
                {fieldErrors.propertyLocation && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.propertyLocation}</p>}
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Number of Rooms *
                </label>
                <input type="number" min={1} required value={numberOfRooms} onChange={(e) => setNumberOfRooms(Number(e.target.value))} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm" />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Total Guest Capacity *
                </label>
                <input type="number" min={1} required value={accommodationCapacity} onChange={(e) => setAccommodationCapacity(Number(e.target.value))} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm" />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Expected Nightly Rate (INR) *
                </label>
                <input type="number" min={0} required value={expectedPrice} onChange={(e) => setExpectedPrice(Number(e.target.value))} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-sm" />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-charcoal-muted">
                  Primary Property Photograph
                </label>
                <select value={selectedImage} onChange={(e) => setSelectedImage(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
                  {PRESET_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>{img.label} ({img.url})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-charcoal-muted">
                  Additional Photo URL (Optional)
                </label>
                <input type="text" placeholder="https://..." value={customImageUrl} onChange={(e) => setCustomImageUrl(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              </div>
            </div>

            <div>
              <label className="mb-2 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                Property Facilities (Tap to Select or Add Custom)
              </label>
              <div className="flex flex-wrap gap-2">
                {FACILITY_CHIPS.map((chip) => {
                  const on = selectedFacilities.includes(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => toggleFacility(chip)}
                      className={`rounded-full px-3 py-1 text-xs transition ${
                        on
                          ? 'bg-forest text-ivory font-semibold'
                          : 'border border-stone bg-ivory text-forest hover:border-forest'
                      }`}
                    >
                      {on ? `✓ ${chip}` : `+ ${chip}`}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                placeholder="Additional custom facilities (comma separated, optional)"
                value={customFacilities}
                onChange={(e) => setCustomFacilities(e.target.value)}
                className="mt-3 w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                Property Description *
              </label>
              <textarea
                rows={3}
                required
                placeholder="Describe architectural style, surroundings, suites, and hospitality character..."
                value={propertyDescription}
                onChange={(e) => setPropertyDescription(e.target.value)}
                className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
              />
              {fieldErrors.propertyDescription && (
                <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.propertyDescription}</p>
              )}
            </div>

            <h2 className="pt-3 font-serif text-2xl font-semibold text-forest">
              3. Initial Availability &amp; Verification Documents
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-charcoal-muted">
                  Initial Availability Status
                </label>
                <select value={availabilityStatus} onChange={(e) => setAvailabilityStatus(e.target.value as any)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
                  <option value="available">Available</option>
                  <option value="partially_available">Partially Available</option>
                  <option value="not_available">Not Available</option>
                  <option value="temporarily_closed">Temporarily Closed</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-charcoal-muted">
                  Availability Information
                </label>
                <input type="text" value={availabilityInfo} onChange={(e) => setAvailabilityInfo(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              </div>
            </div>

            {/* Confidential Ownership Documents */}
            <div className="rounded-xl border border-forest/25 bg-ivory p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-forest">
                  <FileLock2 className="h-4 w-4 text-gold-deep" />
                  <span>Private Ownership Verification Documents (Restricted to Authorized Management Only)</span>
                </div>
                <button type="button" onClick={addDocumentRow} className="inline-flex items-center gap-1 rounded-full border border-forest px-3 py-1 text-[11px] font-semibold text-forest">
                  <Plus className="h-3 w-3" /> Add Document
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {documents.map((doc, idx) => (
                  <div key={idx} className="grid gap-3 rounded-xl border border-stone bg-ivory-paper p-3 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-3">
                      <label className="mb-1 block font-mono text-[9px] uppercase text-charcoal-muted">Document Type</label>
                      <select
                        value={doc.documentType}
                        onChange={(e) =>
                          setDocuments((prev) => prev.map((d, i) => (i === idx ? { ...d, documentType: e.target.value as any } : d)))
                        }
                        className="w-full rounded-xl border border-stone bg-ivory px-2.5 py-2 text-xs"
                      >
                        <option value="title_deed">Title Deed</option>
                        <option value="tax_receipt">Property Tax Receipt</option>
                        <option value="noc_fire_safety">Fire &amp; Safety NOC</option>
                        <option value="identity_kyc">Owner Identity KYC</option>
                        <option value="bank_mandate">Bank Mandate</option>
                        <option value="other">Other Supporting Doc</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block font-mono text-[9px] uppercase text-charcoal-muted">Document Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Title Deed Extract"
                        value={doc.documentTitle}
                        onChange={(e) =>
                          setDocuments((prev) => prev.map((d, i) => (i === idx ? { ...d, documentTitle: e.target.value } : d)))
                        }
                        className="w-full rounded-xl border border-stone bg-ivory px-2.5 py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block font-mono text-[9px] uppercase text-charcoal-muted">Ref / Reg Number</label>
                      <input
                        type="text"
                        placeholder="e.g. DEED-881"
                        value={doc.documentRefNumber}
                        onChange={(e) =>
                          setDocuments((prev) => prev.map((d, i) => (i === idx ? { ...d, documentRefNumber: e.target.value } : d)))
                        }
                        className="w-full rounded-xl border border-stone bg-ivory px-2.5 py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block font-mono text-[9px] uppercase text-charcoal-muted">Attach File (PDF/Image)</label>
                      <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-forest/40 bg-ivory px-2.5 py-1.5 text-xs text-forest hover:bg-ivory-warm">
                        <Upload className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{doc.fileName || 'Choose file...'}</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setDocuments((prev) =>
                                prev.map((d, i) =>
                                  i === idx
                                    ? {
                                        ...d,
                                        fileName: f.name,
                                        documentTitle: d.documentTitle || f.name.replace(/\.[^.]+$/, ''),
                                      }
                                    : d
                                )
                              );
                            }
                          }}
                        />
                      </label>
                    </div>
                    <div className="sm:col-span-1">
                      <button
                        type="button"
                        onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                        className="flex h-9 w-full items-center justify-center rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50"
                        aria-label="Remove document"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-forest px-7 py-3 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-forest-soft disabled:opacity-60"
            >
              {submitting ? 'Submitting Registration...' : 'Submit Owner Membership & Property'}
            </button>
          </form>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
