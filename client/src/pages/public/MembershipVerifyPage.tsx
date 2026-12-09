import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { MembershipSubnav } from '../../components/navigation/MembershipSubnav';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function MembershipVerifyPage() {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const initialCode = token || searchParams.get('code') || '';
  const [query, setQuery] = useState(initialCode);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(initialCode));

  const verify = async (code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const res = await apiFetch(`/memberships/verify/${encodeURIComponent(clean)}`);
      setResult(res);
    } catch (err: any) {
      setError(err.message || 'Verification record not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      setQuery(initialCode);
      verify(initialCode);
    }
  }, [initialCode]);

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <div className="pt-[60px]">
        <MembershipSubnav />
      </div>
      <main className="mx-auto max-w-2xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-forest-soft">
          Digital Card Authentication
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest">
          Verify Brindhavanam Membership
        </h1>
        <p className="mt-2 text-xs text-charcoal-muted">
          Enter a Member ID or scanned QR verification token. Only membership status, tier, and
          validity dates are exposed—zero customer emails, phone numbers, or addresses are shared.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify(query);
          }}
          className="mt-6 space-y-2"
        >
          <label htmlFor="verify-code" className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-forest-soft">
            Member ID or Verification Token *
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="verify-code"
              type="text"
              required
              placeholder="e.g. BRV-MEM-GLD-1001 or VRF-..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 rounded-xl border border-stone bg-ivory-paper px-4 py-2.5 text-sm font-mono focus:border-forest focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-forest-soft"
            >
              Verify Credential
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-charcoal-muted">
            <span>Quick Sample Check:</span>
            {['BRV-MEM-GLD-1001', 'BRV-MEM-PRM-1002', 'BRV-MEM-STD-1003'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  verify(sample);
                }}
                className="rounded-full border border-stone bg-ivory-paper px-2.5 py-0.5 font-mono text-forest hover:border-forest"
              >
                {sample}
              </button>
            ))}
          </div>
        </form>

        {loading && (
          <div className="mt-6 rounded-2xl border border-stone bg-ivory-paper p-5 text-xs text-forest-soft">
            Verifying digital membership credential <code className="font-mono font-semibold text-forest">{query}</code>...
          </div>
        )}

        {error && (
          <div className="mt-6 flex items-center gap-2 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-800">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div
            className={`mt-6 rounded-2xl border p-6 ${
              result.valid
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {result.valid ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                ) : (
                  <ShieldCheck className="h-5 w-5 text-amber-700" />
                )}
                <h2 className="font-serif text-2xl font-semibold">
                  {result.valid ? 'Verified Active Credential' : 'Credential Not Currently Active'}
                </h2>
              </div>
              <StatusBadge value={result.status} />
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <p className="font-mono text-[10px] uppercase opacity-70">Member ID</p>
                <p className="font-mono font-semibold">{result.membershipCode}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase opacity-70">Holder Label</p>
                <p className="font-semibold">{result.holderLabel}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase opacity-70">Plan &amp; Tier</p>
                <p className="font-semibold">{result.planName} ({result.tier})</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase opacity-70">Validity Period</p>
                <p className="whitespace-nowrap font-mono">
                  {result.startDate ? String(result.startDate).slice(0, 10) : '—'} →{' '}
                  {result.expiryDate ? String(result.expiryDate).slice(0, 10) : '—'}
                </p>
              </div>
            </div>
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
