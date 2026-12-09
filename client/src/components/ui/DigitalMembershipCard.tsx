import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Award, CheckCircle2, Printer, ShieldCheck } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

export function DigitalMembershipCard({
  memberName,
  membershipCode,
  tier,
  status,
  startDate,
  expiryDate,
  qrVerificationToken,
  compact = false,
  previewOnly = false,
}: {
  memberName: string;
  membershipCode: string;
  tier: string;
  status: string;
  startDate?: string | null;
  expiryDate?: string | null;
  qrVerificationToken: string;
  compact?: boolean;
  previewOnly?: boolean;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const normalizedTier = tier.toLowerCase();

  // QR contains ONLY the non-PII opaque verification path — zero email, phone, or personal data
  useEffect(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const verifyPayload = previewOnly
      ? `${origin}/membership/verify`
      : `${origin}/membership/verify/${qrVerificationToken}`;
    const darkColor = normalizedTier === 'standard' ? '#14281D' : '#0C0F0D';
    const lightColor = normalizedTier === 'standard' ? '#FBF9F4' : '#F7F4EC';
    QRCode.toDataURL(verifyPayload, {
      margin: 1,
      width: 160,
      color: { dark: darkColor, light: lightColor },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [qrVerificationToken, normalizedTier, previewOnly]);

  const cardTheme =
    normalizedTier === 'premium'
      ? 'border-gold/70 bg-gradient-to-br from-forest-deep via-forest to-charcoal-obsidian text-ivory shadow-2xl'
      : normalizedTier === 'gold'
      ? 'border-gold bg-gradient-to-br from-charcoal-obsidian via-[#2A2213] to-[#1A160B] text-ivory shadow-xl'
      : 'border-forest/30 bg-gradient-to-br from-ivory-paper via-ivory to-stone/35 text-charcoal shadow-md';

  const mutedText = normalizedTier === 'standard' ? 'text-charcoal-muted' : 'text-stone';
  const accentText = normalizedTier === 'standard' ? 'text-forest' : 'text-gold-light';

  return (
    <div className={`relative overflow-hidden rounded-2xl border p-6 transition ${cardTheme} ${compact ? '' : 'max-w-xl'}`}>
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full border border-gold/25" />
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full border border-gold/35" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={`font-serif text-xl font-semibold tracking-[0.14em] ${normalizedTier === 'standard' ? 'text-forest' : 'text-ivory'}`}>
            BRINDHAVANAM
          </p>
          <p className={`font-mono text-[9px] uppercase tracking-[0.26em] ${accentText}`}>
            Hotel &amp; Resort · Member Credential
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={status} />
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${
              normalizedTier === 'premium'
                ? 'border-gold bg-gold text-charcoal-obsidian'
                : normalizedTier === 'gold'
                ? 'border-gold/60 bg-gold/25 text-gold-light'
                : 'border-forest/40 bg-forest text-ivory'
            }`}
          >
            <Award className="h-3 w-3" />
            <span>{tier}</span>
          </span>
        </div>
      </div>

      <div className="mt-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <p className={`font-mono text-[9px] uppercase tracking-widest ${mutedText}`}>Member Name</p>
            <p className="font-serif text-2xl font-semibold">{memberName}</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
            <div>
              <p className={`font-mono text-[9px] uppercase tracking-widest ${mutedText}`}>Member ID</p>
              <p className={`whitespace-nowrap font-mono font-semibold ${accentText}`}>{membershipCode}</p>
            </div>
            <div>
              <p className={`font-mono text-[9px] uppercase tracking-widest ${mutedText}`}>Validity Period</p>
              <p className="whitespace-nowrap font-mono font-medium">
                {startDate ? String(startDate).slice(0, 10) : 'Pending'} →{' '}
                {expiryDate ? String(expiryDate).slice(0, 10) : 'Pending'}
              </p>
            </div>
          </div>
          <div className={`flex flex-wrap items-center gap-3 text-[11px] ${mutedText}`}>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className={`h-3.5 w-3.5 ${normalizedTier === 'standard' ? 'text-forest' : 'text-gold'}`} />
              <span>
                Code: <code className={`font-mono font-semibold ${accentText}`}>{qrVerificationToken}</code>
              </span>
            </span>
            {!previewOnly && typeof window !== 'undefined' && (
              <button
                type="button"
                onClick={() => window.print()}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition print:hidden ${
                  normalizedTier === 'standard'
                    ? 'border-forest/30 text-forest hover:bg-forest/10'
                    : 'border-ivory/25 text-ivory/90 hover:border-gold'
                }`}
              >
                <Printer className="h-3 w-3" />
                <span>Print Pass</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-center gap-1.5 self-start sm:self-end">
          <div className="rounded-xl border border-gold/40 bg-ivory p-1.5 shadow-sm">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Member QR Verification Code" className="h-24 w-24" />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center text-[10px] text-charcoal">QR Ready</div>
            )}
          </div>
          <Link
            to={previewOnly ? '/membership/verify?code=BRV-MEM-GLD-1001' : `/membership/verify/${qrVerificationToken}`}
            className={`inline-flex items-center gap-1 whitespace-nowrap font-mono text-[10px] hover:underline ${accentText}`}
          >
            <CheckCircle2 className="h-3 w-3" />
            <span>{previewOnly ? 'Try Live Verify Tool' : 'Verify Live'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
