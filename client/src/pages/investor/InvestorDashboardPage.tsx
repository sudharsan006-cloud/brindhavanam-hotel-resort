import { useEffect, useState } from 'react';
import { Bell, Eye, FileText, Landmark, Mail, Printer, ShieldCheck, X } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateClean, toTitleLabel } from '../../utils/formatters';

export function InvestorDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [selectedDoc, setSelectedDoc] = useState<any>(null);

  useEffect(() => {
    apiFetch('/investor/dashboard')
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const inv = data?.investor;
  const contributions: any[] = data?.contributions || [];
  const records: any[] = data?.authorizedRecords || [];
  const totalVerified = contributions
    .filter((c) => c.verification_status === 'verified')
    .reduce((acc, c) => acc + Number(c.amount || 0), 0);

  const structureLabel = (code: string) =>
    (data?.disclosures?.legalStructures || []).find((s: any) => s.code === code)?.label ||
    toTitleLabel(code);

  const countLabel = `${contributions.length} recorded ${contributions.length === 1 ? 'contribution' : 'contributions'}`;

  return (
    <PortalLayout
      title="Confidential Investor Dashboard"
      subtitle="Verified Capital Contribution & Authorized Governance Reporting"
      navItems={MANAGEMENT_NAV_ITEMS}
    >
      {!data ? (
        <p className="text-sm text-stone">Loading investor relationship records...</p>
      ) : !inv ? (
        <div className="rounded-2xl border border-gold/30 bg-forest-deep p-6 text-ivory">
          <h2 className="font-serif text-2xl font-semibold">No Investor Profile Found</h2>
          <p className="mt-2 text-xs text-stone">
            This dashboard displays confidential investor records strictly scoped to an authenticated
            investor entity. Submit an application or contact Executive Management if needed.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Privacy Guard Banner */}
          <div className="rounded-2xl border border-gold/25 bg-forest-deep/70 p-4 text-xs text-stone">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <p>
                <strong className="text-gold-light">Single-Investor Confidentiality Enforced:</strong> You
                are viewing records authorized exclusively for <strong>{inv.entity_name}</strong> ({inv.investor_code}).
                Personal information and contributions of other investors are never accessible. Terms,
                arrangements, and reporting depend strictly on executed written agreements.
              </p>
            </div>
          </div>

          {/* Investor Summary Metrics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-gold/30 bg-forest-deep p-5">
              <p className="font-mono text-[10px] uppercase text-gold">Relationship Status</p>
              <div className="mt-2 flex items-center gap-2">
                <StatusBadge value={inv.relationship_status} />
                <span className="font-mono text-xs text-stone">{inv.investor_code}</span>
              </div>
              <p className="mt-2 text-xs text-stone">Stage: {toTitleLabel(inv.relationship_stage)}</p>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <p className="font-mono text-[10px] uppercase text-gold-light">Legal Structure</p>
              <p className="mt-2 font-serif text-xl font-semibold text-ivory">{structureLabel(inv.legal_structure)}</p>
              <p className="mt-1 text-xs text-stone">Category: {inv.preferred_category || 'Configurable'}</p>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <p className="font-mono text-[10px] uppercase text-gold-light">Verified Contribution</p>
              <p className="mt-2 font-serif text-3xl font-semibold text-ivory">
                ₹{totalVerified.toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-xs text-stone">{countLabel}</p>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <p className="font-mono text-[10px] uppercase text-gold-light">Reporting Period</p>
              <p className="mt-2 font-serif text-2xl font-semibold text-ivory">
                {inv.reporting_period || 'Pending Activation'}
              </p>
              <p className="mt-1 text-xs text-stone">
                Agreement Status: {toTitleLabel(inv.membership_status || 'pending')}
              </p>
            </div>
          </div>

          {/* Application Status + Contribution Records */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6 text-xs">
              <div className="flex items-center gap-2 text-gold-light">
                <Landmark className="h-4 w-4" />
                <h2 className="font-serif text-2xl font-semibold text-ivory">Investment Applications</h2>
              </div>
              <div className="mt-4 space-y-3">
                {(data.applications || []).map((app: any) => (
                  <div key={app.id} className="rounded-xl border border-ivory/10 bg-charcoal-obsidian/80 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-gold-light">{app.application_ref}</span>
                      <StatusBadge value={app.application_status} />
                    </div>
                    <p className="mt-2 font-semibold text-ivory">{app.preferred_investment_category}</p>
                    <p className="mt-1 text-stone">
                      Proposed Amount: ₹{Number(app.proposed_contribution_amount).toLocaleString('en-IN')} · Type:{' '}
                      {toTitleLabel(app.investor_type)}
                    </p>
                    {app.agreement_reference && (
                      <p className="mt-1 font-mono text-gold-light">Agreement Ref: {app.agreement_reference}</p>
                    )}
                    {app.proposal_summary && <p className="mt-2 text-stone/90">{app.proposal_summary}</p>}
                    {app.review_notes && <p className="mt-1 text-stone/70">Management Note: {app.review_notes}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6 text-xs">
              <h2 className="font-serif text-2xl font-semibold text-ivory">Verified Contribution Records</h2>
              <div className="mt-4 space-y-3">
                {contributions.length === 0 ? (
                  <p className="text-stone">
                    No approved contributions have been recorded yet. Contributions appear here only after
                    agreement execution and management verification.
                  </p>
                ) : (
                  contributions.map((c: any) => (
                    <div key={c.id} className="rounded-xl border border-gold/25 bg-forest-deep/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-gold-light">{c.contribution_ref}</span>
                        <StatusBadge value={c.verification_status} />
                      </div>
                      <p className="mt-2 font-serif text-2xl font-semibold text-ivory">
                        ₹{Number(c.amount).toLocaleString('en-IN')} {c.currency}
                      </p>
                      <p className="mt-1 text-stone">
                        Date: {formatDateClean(c.contribution_date)} · Agreement: {c.agreement_reference}
                      </p>
                      <p className="text-stone/80">
                        Structure: {structureLabel(c.arrangement_structure)} · Period: {c.reporting_period || 'N/A'}
                      </p>
                      {c.notes && <p className="mt-1 text-stone/75">{c.notes}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Authorized Investment Documents, Business Reports, Updates & Contacts */}
          <div className="grid gap-6 text-xs lg:grid-cols-3">
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5 lg:col-span-2">
              <div className="flex items-center gap-2 text-gold-light">
                <FileText className="h-4 w-4" />
                <h2 className="font-serif text-2xl font-semibold text-ivory">
                  Authorized Agreements, Business Reports &amp; Periodic Updates
                </h2>
              </div>
              <div className="mt-4 space-y-3">
                {records.length === 0 ? (
                  <p className="text-stone">No authorized documents or periodic reports have been published yet.</p>
                ) : (
                  records.map((rec: any) => (
                    <div key={rec.id} className="rounded-xl border border-ivory/10 bg-charcoal-obsidian/80 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase text-gold">{toTitleLabel(rec.record_type)}</span>
                        <span className="font-mono text-[10px] text-stone">{rec.reporting_period || formatDateClean(rec.created_at)}</span>
                      </div>
                      <h3 className="mt-1 font-serif text-lg font-semibold text-ivory">{rec.title}</h3>
                      {rec.reference_code && <p className="font-mono text-[11px] text-gold-light">Ref: {rec.reference_code}</p>}
                      <p className="mt-1 text-stone/90">{rec.summary}</p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(rec)}
                          className="inline-flex items-center gap-1 rounded-full border border-gold/40 px-3 py-1 text-[11px] font-medium text-gold-light hover:bg-forest"
                        >
                          <Eye className="h-3 w-3" />
                          <span>View Brief / Print</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <div className="flex items-center gap-2 text-gold-light">
                  <Bell className="h-4 w-4" />
                  <h3 className="font-serif text-xl font-semibold text-ivory">Notifications</h3>
                </div>
                <div className="mt-3 space-y-2">
                  {(data.notifications || []).length === 0 ? (
                    <p className="text-stone/70">No new investor notifications at this time.</p>
                  ) : (
                    data.notifications.map((n: any) => (
                      <div key={n.id} className="rounded-lg border border-ivory/10 bg-charcoal-obsidian/80 p-2.5">
                        <p className="font-semibold text-ivory">{n.title}</p>
                        <p className="text-stone/80">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <div className="flex items-center gap-2 text-gold-light">
                  <Mail className="h-4 w-4" />
                  <h3 className="font-serif text-xl font-semibold text-ivory">Management Contacts</h3>
                </div>
                <div className="mt-3 space-y-2">
                  {(data.managementContacts || []).map((c: any) => (
                    <div key={c.email} className="rounded-lg border border-ivory/10 bg-charcoal-obsidian/80 p-2.5">
                      <p className="font-semibold text-ivory">{c.full_name}</p>
                      <p className="text-gold-light">{c.role_name}</p>
                      <p className="text-stone/80">{c.email}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Investor Document Modal */}
          {selectedDoc && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-2xl border border-gold/40 bg-charcoal p-6 text-xs shadow-2xl">
                <div className="flex items-center justify-between border-b border-ivory/10 pb-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase text-gold">{toTitleLabel(selectedDoc.record_type)}</p>
                    <h3 className="mt-1 font-serif text-2xl font-semibold text-ivory">{selectedDoc.title}</h3>
                  </div>
                  <button type="button" onClick={() => setSelectedDoc(null)} className="rounded-lg border border-ivory/20 p-1.5 text-stone hover:text-ivory">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-4 space-y-2">
                  <p className="text-gold-light font-mono">Reference: {selectedDoc.reference_code || 'Authorized Record'}</p>
                  <p className="text-stone">Period: {selectedDoc.reporting_period || formatDateClean(selectedDoc.created_at)}</p>
                  <p className="mt-2 rounded-xl border border-ivory/10 bg-charcoal-obsidian p-4 leading-relaxed text-ivory/90">
                    {selectedDoc.summary}
                  </p>
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 font-semibold text-charcoal-obsidian"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print Authorized Copy</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
