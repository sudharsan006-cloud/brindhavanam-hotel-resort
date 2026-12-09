import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';

interface DemoAccount {
  email: string;
  full_name: string;
  role_code: string;
  role_name: string;
  stakeholder_group: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demos, setDemos] = useState<DemoAccount[]>([]);
  const [demosLoaded, setDemosLoaded] = useState(false);

  useEffect(() => {
    apiFetch<DemoAccount[]>('/auth/demo-accounts')
      .then(setDemos)
      .catch(() => setDemos([]))
      .finally(() => setDemosLoaded(true));
  }, []);

  const submitLogin = async (targetEmail: string, targetPass: string) => {
    setError('');
    setLoading(true);
    try {
      const user = await login(targetEmail, targetPass);
      if (user.roleCode === 'partner_owner') {
        navigate('/owner/dashboard');
      } else if (user.roleCode === 'investor') {
        navigate('/investor/dashboard');
      } else if (user.roleCode === 'aggregator') {
        navigate('/manage/partners');
      } else if (['guest', 'member_standard', 'member_gold', 'member_premium'].includes(user.roleCode)) {
        navigate('/guest');
      } else {
        navigate('/manage');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8 lg:col-span-6">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-forest-soft">
              Multi-Stakeholder Access
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-forest">
              Brindhavanam Portal Login
            </h1>
            <p className="mt-2 text-xs text-charcoal-muted">
              Sign in as a Guest, Front Office Staff, Housekeeping, F&amp;B Team,
              Concierge, Finance, Marketing, Partner Owner, Aggregator, or Investor.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase text-forest-soft">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm"
                />
              </div>
              {error && <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-forest py-3 text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-forest-soft disabled:opacity-60"
              >
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-stone pt-4 text-xs">
              <Link to="/register" className="font-semibold text-forest hover:underline">
                New Guest Registration →
              </Link>
              <Link to="/membership" className="font-semibold text-gold-deep hover:underline">
                Membership Pathways →
              </Link>
              <Link to="/membership/owner-register" className="font-semibold text-forest hover:underline">
                Owner Enrollment →
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-stone bg-charcoal-obsidian p-6 text-ivory lg:col-span-6">
            {!demosLoaded ? (
              <p className="text-xs text-stone">Loading portal access directory...</p>
            ) : demos.length > 0 ? (
              <>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                  Development Evaluation Directory
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold">
                  Role-Based Access Test Accounts
                </h2>
                <p className="mt-1 text-xs text-stone">
                  Click any seeded stakeholder role below to verify RBAC permissions
                  immediately (Dev password: <code className="text-gold-light">Brindhavanam@2026</code>).
                </p>
                <div className="mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
                  {demos.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => submitLogin(acc.email, 'Brindhavanam@2026')}
                      className="flex w-full items-center justify-between rounded-xl border border-ivory/10 bg-forest-deep/60 px-3.5 py-2.5 text-left text-xs transition hover:border-gold"
                    >
                      <div>
                        <p className="font-semibold text-ivory">{acc.role_name}</p>
                        <p className="text-[11px] text-stone/80">{acc.email}</p>
                      </div>
                      <span className="rounded-full border border-gold/30 px-2.5 py-0.5 font-mono text-[10px] text-gold-light">
                        {acc.role_code}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
                  Production Security Mode
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold">
                  Brindhavanam Ecosystem Portals
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-stone">
                  One-click demo buttons are hidden in production. Sign in with your registered
                  email and password, or apply through a membership pathway below.
                </p>
                <div className="mt-4 space-y-2.5">
                  <Link
                    to="/membership/join"
                    className="flex items-center justify-between rounded-xl border border-ivory/10 bg-forest-deep/60 px-4 py-3 text-xs transition hover:border-gold"
                  >
                    <div>
                      <p className="font-semibold text-ivory">Paid Guest Membership</p>
                      <p className="text-[11px] text-stone/80">
                        Standard, Gold &amp; Premium digital pass &amp; stay privileges
                      </p>
                    </div>
                    <span className="font-mono text-[10px] text-gold-light">Join →</span>
                  </Link>
                  <Link
                    to="/membership/owner-register"
                    className="flex items-center justify-between rounded-xl border border-ivory/10 bg-forest-deep/60 px-4 py-3 text-xs transition hover:border-gold"
                  >
                    <div>
                      <p className="font-semibold text-ivory">Property Owner Network</p>
                      <p className="text-[11px] text-stone/80">
                        Submit accommodation estate &amp; manage date availability
                      </p>
                    </div>
                    <span className="font-mono text-[10px] text-gold-light">Apply →</span>
                  </Link>
                  <Link
                    to="/membership/investor-register"
                    className="flex items-center justify-between rounded-xl border border-ivory/10 bg-forest-deep/60 px-4 py-3 text-xs transition hover:border-gold"
                  >
                    <div>
                      <p className="font-semibold text-ivory">Investor Membership</p>
                      <p className="text-[11px] text-stone/80">
                        Confidential application &amp; management due-diligence portal
                      </p>
                    </div>
                    <span className="font-mono text-[10px] text-gold-light">Enquire →</span>
                  </Link>
                  <div className="pt-1 text-right">
                    <Link to="/membership/compare" className="text-[11px] font-semibold text-gold hover:underline">
                      Compare All Membership Pathways →
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
