import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Landmark, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { parseApiErrorPayload } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { MembershipSubnav } from '../../components/navigation/MembershipSubnav';
import type { User } from '../../types';

const STAGES = [
  '1. Investor Application',
  '2. Management Review',
  '3. Due Diligence',
  '4. Investment Proposal',
  '5. Executed Agreement',
  '6. Verified Contribution',
  '7. Active Investor Dashboard',
];

export function InvestorRegisterPage() {
  const { user, updateSession } = useAuth();

  const [fullOrOrgName, setFullOrOrgName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState('');
  const [investorType, setInvestorType] = useState<'individual' | 'organization' | 'business_partner'>('organization');
  const [preferredCategory, setPreferredCategory] = useState('Resort Estate Expansion');
  const [proposedAmount, setProposedAmount] = useState(2500000);
  const [investmentInterest, setInvestmentInterest] = useState('');
  const [docs, setDocs] = useState([{ title: 'Entity Profile / KYC Document', ref: '', type: 'kyc', fileName: '' }]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await fetch('/api/investor/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('brindhavanam_auth_token')
            ? { Authorization: `Bearer ${localStorage.getItem('brindhavanam_auth_token')}` }
            : {}),
        },
        body: JSON.stringify({
          fullOrOrgName,
          email,
          mobile,
          ...(user ? {} : { password }),
          address,
          investorType,
          preferredInvestmentCategory: preferredCategory,
          proposedContributionAmount: proposedAmount,
          investmentInterest,
          supportingDocuments: docs
            .filter((d) => d.title.trim().length >= 2)
            .map((d) => ({ title: d.title, ref: d.ref || d.fileName || undefined, type: d.type })),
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
      setError(err.message || 'Submission failed');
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
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
          Pathway 03 · Institutional &amp; Private Investor Program
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
          Investor Membership Application
        </h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          Investor relationships are governed separately from guest subscriptions. Submitting an
          application enters Executive Management Review and Due Diligence—accounts remain in
          pending review until formal agreement execution and contribution verification.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {STAGES.map((st) => (
            <span key={st} className="rounded-full border border-stone bg-ivory-paper px-3 py-1 text-[11px] text-forest">
              {st}
            </span>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-gold/40 bg-forest p-5 text-xs text-ivory">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
            <p className="leading-relaxed text-stone">
              <strong className="text-gold-light">Governance &amp; Compliance Notice:</strong> This
              platform does not publicly advertise guaranteed profits, returns, dividends, or
              automatic equity. Legal structure (equity, structured debt, partnership contribution,
              or custom arrangement) is configured solely upon signed agreement after due diligence.
            </p>
          </div>
        </div>

        {submitted ? (
          <div className="mt-8 rounded-2xl border border-emerald-300 bg-emerald-50 p-7 text-emerald-950">
            <div className="flex items-center gap-2 font-serif text-2xl font-semibold">
              <CheckCircle2 className="h-6 w-6 text-emerald-700" />
              <span>Investor Application Recorded (Status: Submitted)</span>
            </div>
            <p className="mt-2 text-sm">
              Application Reference: <code className="font-mono font-semibold">{submitted.application?.application_ref}</code> ·
              Relationship Stage: <code className="font-mono">{submitted.investor?.relationship_stage}</code>
            </p>
            <p className="mt-2 text-xs text-emerald-900">{submitted.message}</p>
            <Link
              to="/investor/dashboard"
              className="mt-5 inline-block rounded-full bg-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory"
            >
              View Your Investor Application Tracker →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-5 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8">
            <div className="flex items-center gap-2 text-forest">
              <Landmark className="h-5 w-5 text-gold-deep" />
              <h2 className="font-serif text-2xl font-semibold">Applicant &amp; Capital Proposal Details</h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Full Name / Organization Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lakshmi Capital Advisory"
                  value={fullOrOrgName}
                  onChange={(e) => setFullOrOrgName(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                />
                {fieldErrors.fullOrOrgName && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.fullOrOrgName}</p>}
              </div>

              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                  Official Email *
                </label>
                <input
                  type="email"
                  required
                  readOnly={Boolean(user)}
                  placeholder="investor@organization.com"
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
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                />
                {fieldErrors.mobile && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.mobile}</p>}
              </div>

              {!user && (
                <div>
                  <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                    Dashboard Password (min 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                  />
                  {fieldErrors.password && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.password}</p>}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                Registered Business or Residential Address *
              </label>
              <input
                type="text"
                required
                placeholder="Street, City, State & Postal Code"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
              />
              {fieldErrors.address && <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.address}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">Investor Type *</label>
                <select value={investorType} onChange={(e) => setInvestorType(e.target.value as any)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm">
                  <option value="individual">Individual</option>
                  <option value="organization">Organization</option>
                  <option value="business_partner">Business Partner</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">Preferred Category *</label>
                <input type="text" required value={preferredCategory} onChange={(e) => setPreferredCategory(e.target.value)} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">Proposed Contribution (INR) *</label>
                <input type="number" min={100000} required value={proposedAmount} onChange={(e) => setProposedAmount(Number(e.target.value))} className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                Investment Interest &amp; Governance Notes *
              </label>
              <textarea
                rows={4}
                required
                placeholder="Describe your investment interest, horizon, and governance expectations..."
                value={investmentInterest}
                onChange={(e) => setInvestmentInterest(e.target.value)}
                className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
              />
              {fieldErrors.investmentInterest && (
                <p className="mt-1 text-[11px] text-rose-700">{fieldErrors.investmentInterest}</p>
              )}
            </div>

            <div className="rounded-xl border border-stone bg-ivory p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-forest">Supporting Credentials / Due Diligence Documents</p>
                <button
                  type="button"
                  onClick={() => setDocs((prev) => [...prev, { title: '', ref: '', type: 'financial_profile', fileName: '' }])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-forest"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Document
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {docs.map((d, idx) => (
                  <div key={idx} className="grid gap-2 rounded-xl border border-stone bg-ivory-paper p-3 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-4">
                      <label className="mb-1 block font-mono text-[9px] uppercase text-charcoal-muted">Document Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Board Resolution"
                        value={d.title}
                        onChange={(e) => setDocs((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}
                        className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block font-mono text-[9px] uppercase text-charcoal-muted">Reference Code</label>
                      <input
                        type="text"
                        placeholder="Ref number"
                        value={d.ref}
                        onChange={(e) => setDocs((prev) => prev.map((x, i) => (i === idx ? { ...x, ref: e.target.value } : x)))}
                        className="w-full rounded-xl border border-stone bg-ivory px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block font-mono text-[9px] uppercase text-charcoal-muted">Attach File (Optional)</label>
                      <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-forest/40 bg-ivory px-3 py-1.5 text-xs text-forest hover:bg-ivory-warm">
                        <Upload className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{d.fileName || 'Choose PDF / Image...'}</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              setDocs((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, fileName: f.name, title: x.title || f.name.replace(/\.[^.]+$/, '') } : x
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
                        onClick={() => setDocs((prev) => prev.filter((_, i) => i !== idx))}
                        className="flex h-9 w-full items-center justify-center rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50"
                        aria-label="Remove supporting doc"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {error && <p className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-800">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-forest px-7 py-3 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-forest-soft disabled:opacity-60"
            >
              {submitting ? 'Submitting Application...' : 'Submit Investor Application for Review'}
            </button>
          </form>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
