import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import type { BusinessSetting } from '../../types';

const STATIC_FAQS = [
  {
    q: 'Are all listed properties owned directly by Brindhavanam Hotel & Resort?',
    a: 'No. Every listing clearly indicates whether it is Brindhavanam Owned, Brindhavanam Managed, or an independently owned Partner Network Property verified through our onboarding workflow.',
  },
  {
    q: 'Is an online payment gateway required to complete a reservation?',
    a: 'Not for this platform stage. Reservations generate a centralized booking reference and folio record; payment coordination can be managed pre-arrival or at front office check-in/out.',
  },
  {
    q: 'Are rooms under maintenance or out of service ever available to book?',
    a: 'No. Any room placed in Maintenance or Out of Service status is automatically blocked at both the availability search layer and the reservation API validation layer.',
  },
  {
    q: 'Is the 3D resort model on the homepage an architectural rendering of a completed physical building?',
    a: 'It is a modular architectural visualization representing the Brindhavanam resort concept ("From Blueprint to Paradise") and can be swapped with final architectural CAD/BIM models when available.',
  },
];

export function FaqPage() {
  const [settings, setSettings] = useState<BusinessSetting[]>([]);

  useEffect(() => {
    apiFetch<BusinessSetting[]>('/public/settings').then(setSettings).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      <PublicNavbar />
      <main className="mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-forest-soft">
          Clarity &amp; Configurable Operational Terms
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-forest">
          Frequently Asked Questions
        </h1>

        <div className="mt-8 space-y-4">
          {STATIC_FAQS.map((item) => (
            <div key={item.q} className="rounded-2xl border border-stone bg-ivory-paper p-6">
              <h2 className="font-serif text-xl font-semibold text-forest">{item.q}</h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">{item.a}</p>
            </div>
          ))}
        </div>

        {settings.length > 0 && (
          <section className="mt-12 rounded-2xl border border-stone bg-ivory-warm p-6">
            <h2 className="font-serif text-2xl font-semibold text-forest">
              Configurable Platform Assumptions (Live Database Settings)
            </h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              Rather than fabricating unconfirmed policies, the operational defaults below
              are configurable directly by Executive Management in Settings.
            </p>
            <div className="mt-4 space-y-2 text-xs">
              {settings.map((s) => (
                <div key={s.key} className="rounded-xl bg-ivory-paper p-3">
                  <p className="font-mono font-semibold text-forest">{s.key}</p>
                  <p className="text-charcoal-muted">{s.description}</p>
                  <pre className="mt-1 overflow-x-auto font-mono text-[11px] text-gold-deep">
                    {JSON.stringify(s.value)}
                  </pre>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
