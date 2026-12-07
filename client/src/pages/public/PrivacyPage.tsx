import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';

export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">Governance</p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest">Privacy Policy</h1>
        <div className="mt-8 space-y-5 rounded-2xl border border-stone bg-ivory-paper p-7 text-sm leading-relaxed text-charcoal-muted">
          <p>
            Brindhavanam Hotel &amp; Resort collects guest, partner owner, aggregator, and
            enquiry data solely to coordinate reservations, pre-arrival personalization,
            in-stay services, partner verification, and guest feedback follow-ups.
          </p>
          <p>
            Access to financial records, guest profiles, and partner contracts is
            enforced through strict role-based access control (RBAC) across staff,
            management, guest, and partner portals.
          </p>
          <p>
            Configurable data retention and privacy terms should be reviewed and finalized
            by Brindhavanam legal counsel prior to public commercial deployment.
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
