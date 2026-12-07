import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';

export function TermsPage() {
  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">Governance</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest">Terms &amp; Conditions</h1>
        <div className="mt-8 space-y-5 rounded-2xl border border-stone bg-ivory-paper p-7 text-sm leading-relaxed text-charcoal-muted">
          <p>
            Reservation requests, event quotations, partner property onboarding
            submissions, and configurable packages are subject to verification and
            official confirmation by Brindhavanam Hotel &amp; Resort management or the
            designated partner property operator.
          </p>
          <p>
            Check-in/check-out windows, cancellation policies, commission arrangements,
            and owner payout schedules are intentionally managed as configurable
            settings rather than fixed statutory commitments during platform setup.
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
