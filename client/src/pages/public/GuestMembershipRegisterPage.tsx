import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Award, CheckCircle2, CreditCard, ShieldAlert } from 'lucide-react';
import { apiFetch, parseApiErrorPayload } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { MembershipSubnav } from '../../components/navigation/MembershipSubnav';
import { DigitalMembershipCard } from '../../components/ui/DigitalMembershipCard';
import type { MembershipPlan, User } from '../../types';

export function GuestMembershipRegisterPage() {
  const [searchParams] = useSearchParams();
  const { user, updateSession } = useAuth();
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number>(Number(searchParams.get('planId') || 0));

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('online_card');
  const [transactionReference, setTransactionReference] = useState('');
  const [simulateFailure, setSimulateFailure] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    apiFetch<MembershipPlan[]>('/memberships/plans')
      .then((all) => {
        const guest = all.filter((p) => p.membership_type === 'guest');
        setPlans(guest);
        if (!selectedPlanId && guest.length > 0) {
          const gold = guest.find((g) => g.tier.toLowerCase() === 'gold') || guest[0];
          setSelectedPlanId(gold.id);
        }
      })
      .catch(() => {});
  }, []);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      const payload: Record<string, any> = {
        planId: selectedPlan.id,
        paymentMethod,
        transactionReference: transactionReference || undefined,
        simulateOutcome: simulateFailure ? 'failed' : 'success',
        dateOfBirth: dateOfBirth || undefined,
        address: address || undefined,
      };
      if (!user) {
        payload.fullName = fullName;
        payload.email = email;
        payload.mobile = mobile;
        payload.password = password;
      }

      const res = await fetch('/api/memberships/guest-join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(localStorage.getItem('brindhavanam_auth_token')
            ? { Authorization: `Bearer ${localStorage.getItem('brindhavanam_auth_token')}` }
            : {}),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.token && data.user) {
        updateSession(data.token, data.user as User);
      }
      if (!res.ok) {
        if (data.membership && !data.activated) {
          setResult(data);
        } else {
          const parsedErr = parseApiErrorPayload(data, res.status);
          setError(parsedErr.message);
          setFieldErrors(parsedErr.fieldErrors || {});
        }
        return;
      }
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Enrollment error');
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
          Paid Guest Club Enrollment
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest sm:text-5xl">
          Become a Brindhavanam Member
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-charcoal-muted">
          {user
            ? `Signed in as ${user.fullName} (${user.roleName}). Adding a Guest Membership attaches cleanly to your existing profile without creating a duplicate account.`
            : 'Choose your tier, enter your member profile, review configured benefits, and complete payment to receive your instant QR Digital Membership Card.'}
        </p>

        {/* Aligned Stepper Matching Form Steps 1 -> 4 */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            '1. Select Tier',
            '2. Member Details',
            '3. Payment & Verification',
            '4. Digital Membership Card',
          ].map((s) => (
            <span key={s} className="rounded-full border border-stone bg-ivory-paper px-3 py-1 text-[11px] font-medium text-forest">
              {s}
            </span>
          ))}
        </div>

        {result ? (
          <div className="mt-8 space-y-6">
            {result.activated ? (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-950">
                <div className="flex items-center gap-2 font-serif text-2xl font-semibold">
                  <CheckCircle2 className="h-6 w-6 text-emerald-700" />
                  <span>{result.message}</span>
                </div>
                <p className="mt-2 text-xs">
                  Payment Ref: <code className="font-mono">{result.payment?.payment_ref}</code> · Member ID:{' '}
                  <code className="font-mono font-semibold">{result.membership?.membership_code}</code>
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-rose-300 bg-rose-50 p-6 text-rose-900">
                <div className="flex items-center gap-2 font-serif text-2xl font-semibold">
                  <ShieldAlert className="h-6 w-6 text-rose-700" />
                  <span>Payment Unsuccessful — Membership Remains Inactive</span>
                </div>
                <p className="mt-2 text-xs">
                  Status recorded: <strong>{result.membership?.status.replace(/_/g, ' ')}</strong> · Payment Ref:{' '}
                  <code className="font-mono">{result.payment?.payment_ref}</code>. Complete verified payment to
                  unlock benefits.
                </p>
              </div>
            )}

            {result.membership && (
              <DigitalMembershipCard
                memberName={user?.fullName || fullName}
                membershipCode={result.membership.membership_code}
                tier={result.membership.tier}
                status={result.membership.status}
                startDate={result.membership.start_date}
                expiryDate={result.membership.expiry_date}
                qrVerificationToken={result.membership.qr_verification_token}
              />
            )}

            <div className="flex flex-wrap gap-3">
              <Link
                to="/guest/membership"
                className="rounded-full bg-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory"
              >
                Open Guest Club Dashboard →
              </Link>
              <Link
                to="/rooms"
                className="rounded-full border border-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-forest"
              >
                Book Stay With Member Benefits
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Left: Form + Plan Selection */}
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-2xl border border-stone bg-ivory-paper p-6">
                <h2 className="font-serif text-2xl font-semibold text-forest">
                  Step 1 · Select Membership Tier
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {plans.map((p) => {
                    const active = selectedPlan?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlanId(p.id)}
                        className={`rounded-xl border p-4 text-left transition ${
                          active
                            ? 'border-2 border-forest bg-forest text-ivory shadow-md'
                            : 'border-stone bg-ivory text-charcoal hover:border-forest'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`font-mono text-[10px] uppercase ${active ? 'text-gold-light' : 'text-gold-deep'}`}>
                            {p.tier}
                          </span>
                          <Award className={`h-4 w-4 ${active ? 'text-gold' : 'text-forest'}`} />
                        </div>
                        <p className="mt-2 font-serif text-2xl font-semibold">
                          ₹{Number(p.price).toLocaleString('en-IN')}
                        </p>
                        <p className={`text-[11px] ${active ? 'text-stone' : 'text-charcoal-muted'}`}>
                          {p.duration_label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-stone bg-ivory-paper p-6">
                <h2 className="font-serif text-2xl font-semibold text-forest">
                  Step 2 · Member Identity Details
                </h2>
                {user ? (
                  <div className="mt-3 rounded-xl border border-gold/40 bg-ivory p-4 text-xs text-forest">
                    <p><strong>Signed In Account:</strong> {user.fullName} ({user.email})</p>
                    <p className="mt-1 text-charcoal-muted">
                      Roles: {(user.roles ?? [user.roleCode]).join(', ')}. Membership links directly to your account.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Aarav Subramanian"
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
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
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
                    <div>
                      <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                        Create Password (min 6 chars) *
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
                  </div>
                )}

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-charcoal-muted">
                      Date of Birth (Optional)
                    </label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-charcoal-muted">
                      Residential Address (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="City / Address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-stone bg-ivory-paper p-6">
                <div className="flex items-center gap-2 text-forest">
                  <CreditCard className="h-5 w-5 text-gold-deep" />
                  <h2 className="font-serif text-2xl font-semibold">Step 3 · Membership Payment</h2>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-forest-soft">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                    >
                      <option value="online_card">Credit / Debit Card</option>
                      <option value="online_upi">UPI / Instant Transfer</option>
                      <option value="net_banking">Corporate / Net Banking</option>
                      <option value="front_desk_terminal">Hospitality Desk Terminal</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] font-semibold uppercase text-charcoal-muted">
                      Transaction Ref (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Auto-generated if left blank"
                      value={transactionReference}
                      onChange={(e) => setTransactionReference(e.target.value)}
                      className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <label className="mt-4 inline-flex items-center gap-2 text-xs text-charcoal-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                  />
                  <span>Simulate failed payment (tests inactive membership guard)</span>
                </label>
              </div>
            </div>

            {/* Right: Benefits Summary & Checkout CTA */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 rounded-2xl border border-gold/40 bg-charcoal-obsidian p-6 text-ivory shadow-xl">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                  Membership Summary
                </p>
                {selectedPlan ? (
                  <>
                    <h3 className="mt-2 font-serif text-3xl font-semibold text-ivory">
                      {selectedPlan.plan_name}
                    </h3>
                    <p className="mt-1 text-xs text-stone">{selectedPlan.description}</p>
                    <div className="my-5 flex items-baseline justify-between border-y border-ivory/15 py-4">
                      <span className="text-xs text-stone">Configured Membership Fee</span>
                      <span className="font-serif text-3xl font-semibold text-gold-light">
                        ₹{Number(selectedPlan.price).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <p className="font-mono text-[10px] uppercase tracking-wider text-gold">
                      Active Privileges Configured for {selectedPlan.tier}
                    </p>
                    <ul className="mt-3 space-y-2 text-xs text-ivory/90">
                      {(selectedPlan.configuredBenefits && selectedPlan.configuredBenefits.length > 0
                        ? selectedPlan.configuredBenefits.map(
                            (b) => `${b.benefit_name}${b.usage_limit ? ` (Limit: ${b.usage_limit}/cycle)` : ''}`
                          )
                        : selectedPlan.benefits || []
                      ).map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>

                    {error && (
                      <div className="mt-4 rounded-xl bg-rose-950/85 p-3 text-xs text-rose-200 space-y-2">
                        <p>{error}</p>
                        {error.toLowerCase().includes('sign in') && (
                          <Link to="/login" className="inline-block font-semibold text-gold-light underline">
                            Sign in to your existing account →
                          </Link>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-6 w-full rounded-full bg-gold py-3 text-xs font-semibold uppercase tracking-wider text-charcoal-obsidian hover:bg-gold-light disabled:opacity-60"
                    >
                      {submitting
                        ? 'Verifying Payment...'
                        : `Complete Payment · ₹${Number(selectedPlan.price).toLocaleString('en-IN')}`}
                    </button>
                  </>
                ) : (
                  <p className="mt-3 text-xs text-stone">Loading live membership plans...</p>
                )}
              </div>
            </div>
          </form>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
