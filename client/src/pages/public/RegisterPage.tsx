import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('India');
  const [referralCode, setReferralCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await register({ fullName, email, password, phone, city, country, referralCode });
      navigate('/guest');
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-2xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
          Guest Loyalty &amp; Bookings
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest">
          Create Your Brindhavanam Guest Account
        </h1>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-2xl border border-stone bg-ivory-paper p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <input type="text" required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="email" required placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <input type="password" required minLength={6} placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="text" placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <input type="text" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="text" placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
            <input type="text" placeholder="Referral Code (Optional)" value={referralCode} onChange={(e) => setReferralCode(e.target.value)} className="rounded-xl border border-stone bg-ivory px-3 py-2.5 text-sm" />
          </div>
          {error && <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">{error}</p>}
          <button type="submit" className="w-full rounded-full bg-forest py-3 text-xs font-semibold uppercase tracking-wider text-ivory">
            Register &amp; Enter Guest Portal
          </button>
          <p className="text-center text-xs text-charcoal-muted">
            Already registered? <Link to="/login" className="font-semibold text-forest underline">Sign in</Link>
          </p>
        </form>
      </main>
      <PublicFooter />
    </div>
  );
}
