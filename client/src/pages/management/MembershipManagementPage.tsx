import { useEffect, useState } from 'react';
import { Award, CheckCircle2, FileText, Plus, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateClean, formatServiceLabel, toTitleLabel } from '../../utils/formatters';

const ADMIN_SECTIONS = [
  { id: 'overview', label: '1. Overview' },
  { id: 'owners', label: '2. Property Owners' },
  { id: 'standard', label: '3. Standard Members' },
  { id: 'gold', label: '4. Gold Members' },
  { id: 'premium', label: '5. Premium Members' },
  { id: 'investor_apps', label: '6. Investor Applications' },
  { id: 'active_investors', label: '7. Active Investors' },
  { id: 'plans', label: '8. Membership Plans' },
  { id: 'benefits', label: '9. Benefits Engine' },
  { id: 'payments', label: '10. Payments' },
  { id: 'renewals', label: '11. Renewals' },
  { id: 'upgrades', label: '12. Upgrades' },
  { id: 'expiry', label: '13. Expiry' },
  { id: 'support', label: '14. Member Support' },
  { id: 'reports', label: '15. Reports & Audit' },
] as const;

type AdminSection = (typeof ADMIN_SECTIONS)[number]['id'];

export function MembershipManagementPage() {
  const { user } = useAuth();
  const [section, setSection] = useState<AdminSection>('overview');
  const [data, setData] = useState<any>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Plan edit state
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanTier, setNewPlanTier] = useState('');
  const [newPlanPrice, setNewPlanPrice] = useState(24999);
  const [newPlanDays, setNewPlanDays] = useState(365);
  const [newPlanDesc, setNewPlanDesc] = useState('');

  // Benefit form state
  const [benPlanId, setBenPlanId] = useState(2);
  const [benName, setBenName] = useState('');
  const [benType, setBenType] = useState('discount_percent');
  const [benDiscount, setBenDiscount] = useState(10);
  const [benValue, setBenValue] = useState('');
  const [benService, setBenService] = useState('room_accommodation');
  const [benLimit, setBenLimit] = useState('');
  const [benStackable, setBenStackable] = useState(false);

  // Investor contribution form state
  const [contribInvId, setContribInvId] = useState(0);
  const [contribAmount, setContribAmount] = useState(1000000);
  const [contribAgreement, setContribAgreement] = useState('');
  const [contribStructure, setContribStructure] = useState('partnership_contribution');
  const [contribCategory, setContribCategory] = useState('');
  const [contribTxn, setContribTxn] = useState('');

  // Investor record upload state
  const [recInvId, setRecInvId] = useState(0);
  const [recType, setRecType] = useState('business_report');
  const [recTitle, setRecTitle] = useState('');
  const [recPeriod, setRecPeriod] = useState('');
  const [recSummary, setRecSummary] = useState('');

  // Card verify lookup
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyOut, setVerifyOut] = useState<any>(null);

  const [graceDays, setGraceDays] = useState(7);

  const load = () => {
    apiFetch('/management/memberships/overview')
      .then((res: any) => {
        setData(res);
        if (res.plans?.length > 0 && !benPlanId) setBenPlanId(res.plans[0].id);
        if (res.investors?.length > 0) {
          if (!contribInvId) setContribInvId(res.investors[0].id);
          if (!recInvId) setRecInvId(res.investors[0].id);
        }
        setGraceDays(Number(res.config?.gracePeriodDays ?? 7));
      })
      .catch((err) => setNotice({ type: 'err', text: err.message }));
  };

  useEffect(() => {
    load();
  }, []);

  const runAction = async (fn: () => Promise<any>, okText: string) => {
    setNotice(null);
    try {
      await fn();
      setNotice({ type: 'ok', text: okText });
      load();
    } catch (err: any) {
      setNotice({ type: 'err', text: err.message });
    }
  };

  const memberships: any[] = data?.memberships || [];
  const filterByTier = (t: string) =>
    memberships.filter((m) => m.membership_type === 'guest' && m.tier.toLowerCase() === t);

  const metrics = data?.metrics;

  return (
    <PortalLayout
      title="Membership, Owner & Investor Hub"
      subtitle="15-Section Ecosystem Administration & Centralized Benefits Engine"
      navItems={MANAGEMENT_NAV_ITEMS}
    >
      {!data ? (
        <p className="text-sm text-stone">Loading Membership Management Console...</p>
      ) : (
        <div className="space-y-6">
          {/* Mobile Section Select Dropdown */}
          <div className="sm:hidden">
            <label htmlFor="admin-section-select" className="mb-1 block font-mono text-[10px] uppercase text-gold">
              Jump to Admin Section
            </label>
            <select
              id="admin-section-select"
              value={section}
              onChange={(e) => setSection(e.target.value as AdminSection)}
              className="w-full rounded-xl border border-gold/30 bg-charcoal px-3 py-2.5 text-xs font-semibold text-ivory"
            >
              {ADMIN_SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>

          {/* Desktop 15 Section Navigation Pills */}
          <div className="hidden flex-wrap gap-1.5 rounded-2xl border border-ivory/10 bg-charcoal p-3 sm:flex">
            {ADMIN_SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  section === s.id
                    ? 'bg-gold font-semibold text-charcoal-obsidian'
                    : 'bg-charcoal-obsidian text-stone hover:text-ivory'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {notice && (
            <div
              className={`flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-xs ${
                notice.type === 'ok'
                  ? 'border-emerald-700/50 bg-emerald-950/70 text-emerald-200'
                  : 'border-rose-700/50 bg-rose-950/70 text-rose-200'
              }`}
            >
              <span>{notice.text}</span>
              <button type="button" onClick={() => setNotice(null)} className="opacity-70 hover:opacity-100">✕</button>
            </div>
          )}

          {/* 1. OVERVIEW METRICS */}
          {section === 'overview' && metrics && (
            <div className="space-y-6">
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {[
                  ['Total Members', metrics.totalMembers],
                  ['Property Owner Members', metrics.propertyOwnerMembers],
                  ['Standard Members', metrics.standardMembers],
                  ['Gold Members', metrics.goldMembers],
                  ['Premium Members', metrics.premiumMembers],
                  ['Investor Applications', metrics.investorApplications],
                  ['Active Investors', metrics.activeInvestors],
                  ['Active Paid Memberships', metrics.activePaidMemberships],
                  ['Expired Memberships', metrics.expiredMemberships],
                  ['Pending Payments', metrics.pendingMembershipPayments],
                  ['Guest Membership Revenue', `₹${Number(metrics.membershipRevenue).toLocaleString('en-IN')}`],
                  ['Membership Renewal Rate', `${metrics.membershipRenewalRate}%`],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-2xl border border-gold/20 bg-forest-deep p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-gold">{label}</p>
                    <p className="mt-1 font-serif text-3xl font-semibold text-ivory">{val}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
                <h2 className="font-serif text-2xl font-semibold text-ivory">Ecosystem Governance Notes</h2>
                <p className="mt-1 text-stone">
                  Guest subscription revenue above (₹{Number(metrics.membershipRevenue).toLocaleString('en-IN')})
                  strictly excludes Investor capital contributions. Investors cannot view each other&apos;s
                  details, and Property Owners control date-specific availability protecting confirmed stays.
                </p>
              </div>
            </div>
          )}

          {/* 2. PROPERTY OWNER MEMBERS */}
          {section === 'owners' && (
            <div className="space-y-6 text-xs">
              <div className="space-y-3">
                <h2 className="font-serif text-2xl font-semibold text-ivory">
                  Property Owner Memberships &amp; Inspection Workflow
                </h2>
                {(data.ownerMemberships || []).map((om: any) => (
                  <div key={om.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-gold-light">{om.membership_code}</span>
                          <span className="font-mono text-stone">{om.property_code}</span>
                          <StatusBadge value={om.approval_status} />
                          <StatusBadge value={om.owner_availability_status || 'available'} />
                        </div>
                        <h3 className="mt-1 font-serif text-xl font-semibold text-ivory">
                          {om.property_name} — Owner: {om.owner_name}
                        </h3>
                        <p className="text-stone">
                          {om.destination} · {om.ownership_type_label} · Rate: ₹{Number(om.base_nightly_rate).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              () =>
                                apiFetch(`/management/memberships/owners/${om.id}/review`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ verificationStatus: 'verified', approvalStatus: 'inspection_scheduled' }),
                                }),
                              `Marked ${om.property_name} verified & inspection scheduled.`
                            )
                          }
                          className="rounded-xl border border-gold/40 px-3 py-1.5 text-gold-light"
                        >
                          Schedule Inspection
                        </button>
                        {user?.roleCode === 'admin' && om.approval_status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                () =>
                                  apiFetch(`/management/memberships/owners/${om.id}/review`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({ verificationStatus: 'verified', approvalStatus: 'approved' }),
                                  }),
                                `Approved & published ${om.property_name}!`
                              )
                            }
                            className="rounded-xl bg-emerald-800 px-3 py-1.5 font-semibold text-white"
                          >
                            Approve &amp; Publish Property
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <div className="flex items-center gap-2 text-gold-light">
                  <ShieldCheck className="h-4 w-4" />
                  <h3 className="font-serif text-xl font-semibold text-ivory">
                    Confidential Ownership Documents (Management Access Only)
                  </h3>
                </div>
                <div className="mt-3 space-y-2">
                  {(data.ownerDocuments || []).map((doc: any) => (
                    <div key={doc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory/10 bg-charcoal-obsidian/80 p-3">
                      <div>
                        <p className="font-semibold text-ivory">{doc.document_title} ({doc.property_name})</p>
                        <p className="text-stone">Owner: {doc.owner_name} · Ref: {doc.document_ref_number || 'N/A'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge value={doc.verification_status} />
                        {doc.verification_status !== 'verified' && (
                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                () =>
                                  apiFetch(`/management/memberships/owner-documents/${doc.id}`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({ verificationStatus: 'verified' }),
                                  }),
                                'Document marked verified.'
                              )
                            }
                            className="rounded-lg bg-emerald-800 px-2.5 py-1 text-white"
                          >
                            Verify Document
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3, 4, 5. STANDARD, GOLD & PREMIUM MEMBERS */}
          {(['standard', 'gold', 'premium'] as const).includes(section as any) && (
            <div className="space-y-3 text-xs">
              <h2 className="font-serif text-2xl font-semibold text-ivory">
                {toTitleLabel(section)} Tier Guest Members ({filterByTier(section).length})
              </h2>
              {filterByTier(section).map((m: any) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-gold-light">{m.membership_code}</span>
                      <StatusBadge value={m.status} />
                    </div>
                    <p className="mt-1 font-serif text-xl text-ivory">{m.full_name}</p>
                    <p className="text-stone">
                      {m.email} · Valid: {formatDateClean(m.start_date)} → {formatDateClean(m.expiry_date)}
                    </p>
                  </div>
                  <select
                    aria-label={`Change status for ${m.membership_code}`}
                    value={m.status}
                    onChange={(e) =>
                      runAction(
                        () =>
                          apiFetch(`/management/memberships/${m.id}/status`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: e.target.value }),
                          }),
                        `Updated ${m.membership_code} status.`
                      )
                    }
                    className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-ivory"
                  >
                    <option value="active">Active</option>
                    <option value="pending_payment">Pending Payment</option>
                    <option value="expired">Expired</option>
                    <option value="suspended">Suspended</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          {/* 6. INVESTOR APPLICATIONS */}
          {section === 'investor_apps' && (
            <div className="space-y-4 text-xs">
              <h2 className="font-serif text-2xl font-semibold text-ivory">
                Investor Applications &amp; Due Diligence Pipeline
              </h2>
              {!data.canViewInvestorData ? (
                <p className="rounded-xl border border-amber-700/50 bg-amber-950/60 p-4 text-amber-200">
                  Restricted: Detailed investor applications are accessible only to Executive Management and Finance.
                </p>
              ) : (
                (data.investorApplications || []).map((app: any) => (
                  <div key={app.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-gold-light">{app.application_ref}</span>
                        <h3 className="mt-1 font-serif text-xl text-ivory">{app.full_or_org_name}</h3>
                        <p className="text-stone">
                          {toTitleLabel(app.investor_type)} · {app.preferred_investment_category} · Proposed: ₹
                          {Number(app.proposed_contribution_amount).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <StatusBadge value={app.application_status} />
                    </div>
                    <p className="mt-2 text-stone/90">{app.investment_interest}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(['management_review', 'due_diligence', 'proposal_issued', 'agreement_pending', 'approved', 'rejected'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            runAction(
                              () =>
                                apiFetch(`/management/memberships/investor-applications/${app.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ applicationStatus: st }),
                                }),
                              `Updated ${app.application_ref} to ${toTitleLabel(st)}.`
                            )
                          }
                          className={`rounded-lg border px-2.5 py-1 ${
                            app.application_status === st
                              ? 'border-gold bg-gold text-charcoal-obsidian font-semibold'
                              : 'border-ivory/15 bg-charcoal-obsidian text-stone hover:text-ivory'
                          }`}
                        >
                          {toTitleLabel(st)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 7. ACTIVE INVESTORS */}
          {section === 'active_investors' && (
            <div className="space-y-6 text-xs">
              {!data.canViewInvestorData ? (
                <p className="rounded-xl border border-amber-700/50 bg-amber-950/60 p-4 text-amber-200">
                  Restricted: Investor records and contributions are accessible solely to Executive Management and Finance.
                </p>
              ) : (
                <>
                  <div className="grid gap-4 md:grid-cols-2">
                    {(data.investors || []).map((inv: any) => (
                      <div key={inv.id} className="rounded-2xl border border-gold/25 bg-charcoal p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-gold-light">{inv.investor_code}</span>
                          <StatusBadge value={inv.relationship_status} />
                        </div>
                        <h3 className="mt-1 font-serif text-2xl text-ivory">{inv.entity_name}</h3>
                        <p className="text-stone">
                          {toTitleLabel(inv.investor_type)} · Stage: {toTitleLabel(inv.relationship_stage)} ·{' '}
                          Structure: {toTitleLabel(inv.legal_structure)} · Verified Capital: ₹
                          {Number(inv.total_verified_contribution).toLocaleString('en-IN')}
                        </p>
                        {user?.roleCode === 'admin' && inv.relationship_status !== 'active' && (
                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                () =>
                                  apiFetch(`/management/memberships/investors/${inv.id}/activate`, {
                                    method: 'PATCH',
                                    body: JSON.stringify({ reportingPeriod: 'FY 2026-27' }),
                                  }),
                                `Activated Investor Account for ${inv.entity_name}`
                              )
                            }
                            className="mt-3 rounded-xl bg-emerald-800 px-3 py-1.5 font-semibold text-white"
                          >
                            Activate Investor Relationship
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        runAction(
                          () =>
                            apiFetch(`/management/memberships/investors/${contribInvId}/contributions`, {
                              method: 'POST',
                              body: JSON.stringify({
                                amount: contribAmount,
                                agreementReference: contribAgreement,
                                arrangementStructure: contribStructure,
                                investmentCategory: contribCategory,
                                transactionReference: contribTxn || `WIRE-${Date.now()}`,
                              }),
                            }),
                          'Recorded verified investor contribution (kept separate from guest subscription revenue).'
                        );
                      }}
                      className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5"
                    >
                      <h3 className="font-serif text-xl font-semibold text-ivory">Record Approved Investor Contribution</h3>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Select Investor *</label>
                        <select value={contribInvId} onChange={(e) => setContribInvId(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory">
                          {(data.investors || []).map((inv: any) => (
                            <option key={inv.id} value={inv.id}>{inv.entity_name} ({inv.investor_code})</option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Amount (INR) *</label>
                          <input type="number" required value={contribAmount} onChange={(e) => setContribAmount(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                        </div>
                        <div>
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Agreement Reference *</label>
                          <input type="text" required placeholder="e.g. AGR-BRV-2026-02" value={contribAgreement} onChange={(e) => setContribAgreement(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Legal Arrangement</label>
                          <select value={contribStructure} onChange={(e) => setContribStructure(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory">
                            <option value="partnership_contribution">Partnership Contribution</option>
                            <option value="equity">Equity Participation</option>
                            <option value="debt">Structured Debt</option>
                            <option value="revenue_participation">Revenue Participation</option>
                            <option value="custom_legal_arrangement">Custom Arrangement</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Category *</label>
                          <input type="text" required placeholder="e.g. Resort Wing Expansion" value={contribCategory} onChange={(e) => setContribCategory(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Bank Wire / RTGS Reference</label>
                        <input type="text" placeholder="e.g. RTGS-HDFC-..." value={contribTxn} onChange={(e) => setContribTxn(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                      </div>
                      <button type="submit" className="rounded-full bg-gold px-5 py-2 font-semibold text-charcoal-obsidian">
                        Record &amp; Verify Contribution
                      </button>
                    </form>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        runAction(
                          () =>
                            apiFetch(`/management/memberships/investors/${recInvId}/records`, {
                              method: 'POST',
                              body: JSON.stringify({
                                recordType: recType,
                                title: recTitle,
                                reportingPeriod: recPeriod || 'Current Cycle',
                                summary: recSummary,
                                isAuthorized: true,
                              }),
                            }),
                          'Authorized document / business report published to Investor Vault.'
                        );
                        setRecTitle('');
                        setRecSummary('');
                      }}
                      className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5"
                    >
                      <div className="flex items-center gap-2 text-gold-light">
                        <FileText className="h-4 w-4" />
                        <h3 className="font-serif text-xl font-semibold text-ivory">Authorize Investor Document / Report</h3>
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Select Investor *</label>
                        <select value={recInvId} onChange={(e) => setRecInvId(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory">
                          {(data.investors || []).map((inv: any) => (
                            <option key={inv.id} value={inv.id}>{inv.entity_name} ({inv.investor_code})</option>
                          ))}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Record Type</label>
                          <select value={recType} onChange={(e) => setRecType(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory">
                            <option value="business_report">Business Report</option>
                            <option value="agreement">Executed Agreement</option>
                            <option value="periodic_update">Periodic Update</option>
                            <option value="due_diligence_doc">Due Diligence Doc</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Reporting Period</label>
                          <input type="text" placeholder="e.g. FY 2026-27 Q4" value={recPeriod} onChange={(e) => setRecPeriod(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Document / Report Title *</label>
                        <input type="text" required placeholder="Title shown in Investor Vault" value={recTitle} onChange={(e) => setRecTitle(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Authorized Summary *</label>
                        <textarea rows={2} required placeholder="Executive summary authorized for this investor..." value={recSummary} onChange={(e) => setRecSummary(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                      </div>
                      <button type="submit" className="rounded-full bg-gold px-5 py-2 font-semibold text-charcoal-obsidian">
                        Publish Authorized Record
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 8. MEMBERSHIP PLANS */}
          {section === 'plans' && (
            <div className="space-y-6 text-xs">
              <div className="grid gap-4 md:grid-cols-3">
                {(data.plans || []).map((p: any) => (
                  <div key={p.id} className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5">
                    <div className="flex justify-between">
                      <span className="font-mono text-gold">{p.plan_code}</span>
                      <StatusBadge value={p.status} />
                    </div>
                    <h3 className="font-serif text-2xl text-ivory">{p.plan_name}</h3>
                    <p className="text-stone">
                      {toTitleLabel(p.membership_type)} · {p.duration_label || `${p.duration_days} days`}
                    </p>
                    {p.membership_type === 'guest' ? (
                      <div className="flex items-end gap-2">
                        <div>
                          <label className="mb-1 block font-mono text-[10px] uppercase text-stone">Annual Price (INR)</label>
                          <input
                            type="number"
                            defaultValue={p.price}
                            id={`price-${p.id}`}
                            className="w-32 rounded-lg border border-ivory/15 bg-charcoal-obsidian px-2.5 py-1.5 text-ivory"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const el = document.getElementById(`price-${p.id}`) as HTMLInputElement;
                            runAction(
                              () =>
                                apiFetch(`/management/memberships/plans/${p.id}`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ price: Number(el.value) }),
                                }),
                              `Updated ${p.plan_name} price live to ₹${el.value}.`
                            );
                          }}
                          className="rounded-lg bg-gold px-3 py-1.5 font-semibold text-charcoal-obsidian"
                        >
                          Save Price
                        </button>
                      </div>
                    ) : (
                      <p className="rounded-lg border border-ivory/10 bg-charcoal-obsidian/70 p-2.5 text-[11px] text-stone">
                        {p.membership_type === 'property_owner'
                          ? 'Governed by partner network policy (configurable fee).'
                          : 'Governed individually per executed investment agreement.'}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAction(
                      () =>
                        apiFetch('/management/memberships/plans', {
                          method: 'POST',
                          body: JSON.stringify({
                            planName: newPlanName,
                            tier: newPlanTier,
                            price: newPlanPrice,
                            durationDays: newPlanDays,
                            description: newPlanDesc,
                          }),
                        }),
                      'Created new configurable Guest Membership plan.'
                    );
                    setNewPlanName('');
                    setNewPlanTier('');
                    setNewPlanDesc('');
                  }}
                  className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5"
                >
                  <div className="flex items-center gap-2 text-gold-light">
                    <Plus className="h-4 w-4" />
                    <h3 className="font-serif text-xl text-ivory">Create Additional Guest Plan</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Plan Name *</label>
                      <input type="text" required placeholder="e.g. Brindhavanam Heritage" value={newPlanName} onChange={(e) => setNewPlanName(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Tier Label *</label>
                      <input type="text" required placeholder="e.g. Platinum" value={newPlanTier} onChange={(e) => setNewPlanTier(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Price (INR) *</label>
                      <input type="number" min={0} required value={newPlanPrice} onChange={(e) => setNewPlanPrice(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                    </div>
                    <div>
                      <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Validity (Days) *</label>
                      <input type="number" min={1} required value={newPlanDays} onChange={(e) => setNewPlanDays(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Plan Description *</label>
                    <textarea rows={2} required placeholder="Describe tier privileges..." value={newPlanDesc} onChange={(e) => setNewPlanDesc(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                  </div>
                  <button type="submit" className="rounded-full bg-gold px-5 py-2 font-semibold text-charcoal-obsidian">+ Create Plan</button>
                </form>

                <div className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5">
                  <h3 className="font-serif text-xl text-ivory">Configurable Grace Period</h3>
                  <p className="text-stone">Days past expiry during which benefits remain valid if explicitly configured (0 disables grace).</p>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Grace Period (Days)</label>
                    <div className="flex items-center gap-3">
                      <input type="number" min={0} value={graceDays} onChange={(e) => setGraceDays(Number(e.target.value))} className="w-28 rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            () => apiFetch('/management/memberships/config', { method: 'PUT', body: JSON.stringify({ gracePeriodDays: graceDays }) }),
                            `Updated configurable grace period to ${graceDays} days.`
                          )
                        }
                        className="rounded-full bg-gold px-5 py-2 font-semibold text-charcoal-obsidian"
                      >
                        Save Grace Period
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 9. MEMBERSHIP BENEFITS ENGINE */}
          {section === 'benefits' && (
            <div className="space-y-6 text-xs">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(
                    () =>
                      apiFetch('/management/memberships/benefits', {
                        method: 'POST',
                        body: JSON.stringify({
                          planId: benPlanId,
                          benefitName: benName,
                          benefitType: benType,
                          discountPercent: benDiscount,
                          benefitValue: benValue || `${benDiscount}% off`,
                          applicableService: benService,
                          usageLimit: benLimit ? Number(benLimit) : null,
                          stackableWithPromo: benStackable,
                        }),
                      }),
                    'Added configurable rule to Benefits Engine.'
                  );
                  setBenName('');
                  setBenValue('');
                }}
                className="space-y-4 rounded-2xl border border-ivory/10 bg-charcoal p-5"
              >
                <h2 className="font-serif text-2xl font-semibold text-ivory">Centralized Membership Benefits Configurator</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Target Membership Plan *</label>
                    <select value={benPlanId} onChange={(e) => setBenPlanId(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory">
                      {(data.plans || []).map((p: any) => (
                        <option key={p.id} value={p.id}>{p.plan_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Benefit Rule Name *</label>
                    <input type="text" required placeholder="e.g. Weekend Suite Discount" value={benName} onChange={(e) => setBenName(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Benefit Category</label>
                    <select value={benType} onChange={(e) => setBenType(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory">
                      <option value="discount_percent">Discount %</option>
                      <option value="dining_privilege">Dining Privilege</option>
                      <option value="leisure_privilege">Leisure / Wellness</option>
                      <option value="priority_booking">Priority Booking</option>
                      <option value="complimentary_service">Complimentary Service</option>
                      <option value="room_upgrade">Room Upgrade</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Discount Percentage (%)</label>
                    <input type="number" min={0} max={100} value={benDiscount} onChange={(e) => setBenDiscount(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Applicable Service Pillar</label>
                    <select value={benService} onChange={(e) => setBenService(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory">
                      <option value="room_accommodation">Room Accommodation</option>
                      <option value="food_beverage">Food &amp; Beverage</option>
                      <option value="leisure_experiences">Leisure Experiences</option>
                      <option value="packages">Packages</option>
                      <option value="ancillary">Ancillary Services</option>
                      <option value="all">All Eligible Services</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Usage Limit / Cycle</label>
                    <input type="number" min={1} placeholder="Leave blank = Unlimited" value={benLimit} onChange={(e) => setBenLimit(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                  </div>
                </div>
                <div className="flex flex-wrap items-end gap-4">
                  <div className="min-w-[200px]">
                    <label className="mb-1 block font-mono text-[10px] uppercase text-gold">Display Value Label</label>
                    <input type="text" placeholder="e.g. 10% off eligible nights" value={benValue} onChange={(e) => setBenValue(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                  </div>
                  <label className="mb-2 flex items-center gap-2 text-stone">
                    <input type="checkbox" checked={benStackable} onChange={(e) => setBenStackable(e.target.checked)} />
                    <span>Stackable with Promo Codes</span>
                  </label>
                  <button type="submit" className="rounded-full bg-gold px-5 py-2 font-semibold text-charcoal-obsidian">+ Add Benefit Rule</button>
                </div>
              </form>

              <div className="grid gap-3 md:grid-cols-2">
                {(data.benefits || []).map((b: any) => (
                  <div key={b.id} className="flex items-center justify-between rounded-xl border border-ivory/10 bg-charcoal p-4">
                    <div>
                      <p className="font-mono text-[10px] text-gold">
                        {b.plan_name} · {formatServiceLabel(b.applicable_service)}
                      </p>
                      <p className="font-semibold text-ivory">{b.benefit_name}</p>
                      <p className="text-stone">
                        Discount: {b.discount_percent}% · Limit: {b.usage_limit ?? 'Unlimited'} · Stackable:{' '}
                        {b.stackable_with_promo ? 'Yes' : 'No'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          () =>
                            apiFetch(`/management/memberships/benefits/${b.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ status: b.status === 'active' ? 'inactive' : 'active' }),
                            }),
                          `Toggled benefit ${b.benefit_name}.`
                        )
                      }
                      className="rounded-lg border border-ivory/20 px-3 py-1 text-gold-light"
                    >
                      {b.status === 'active' ? 'Active (Pause)' : 'Inactive (Enable)'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. PAYMENTS LEDGER */}
          {section === 'payments' && (
            <div className="space-y-3 text-xs">
              <h2 className="font-serif text-2xl font-semibold text-ivory">Membership &amp; Contribution Payments Ledger</h2>
              {(data.payments || []).map((p: any) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-gold-light">{p.payment_ref}</span>
                      <StatusBadge value={p.payment_status} />
                    </div>
                    <p className="mt-1 font-semibold text-ivory">
                      {p.full_name} ({p.email}) — ₹{Number(p.amount).toLocaleString('en-IN')} {p.currency}
                    </p>
                    <p className="text-stone">
                      Category: {toTitleLabel(p.payment_category)} · Txn: {p.transaction_reference || 'N/A'}
                      {p.related_agreement ? ` · Agreement: ${p.related_agreement}` : ''}
                    </p>
                  </div>
                  <select
                    aria-label={`Payment status for ${p.payment_ref}`}
                    value={p.payment_status}
                    onChange={(e) =>
                      runAction(
                        () =>
                          apiFetch(`/management/memberships/payments/${p.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ paymentStatus: e.target.value }),
                          }),
                        `Updated payment ${p.payment_ref}.`
                      )
                    }
                    className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-ivory"
                  >
                    <option value="pending">Pending</option>
                    <option value="successful">Successful</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          {/* 11. RENEWALS & 12. UPGRADES */}
          {(section === 'renewals' || section === 'upgrades') && (
            <div className="space-y-3 text-xs">
              <h2 className="font-serif text-2xl font-semibold text-ivory">
                Membership {section === 'upgrades' ? 'Upgrades' : 'Renewals & Activations'} History
              </h2>
              {(data.renewalHistory || [])
                .filter((h: any) => (section === 'upgrades' ? h.action_type === 'upgrade' : h.action_type === 'renewal' || h.action_type === 'initial_activation'))
                .map((h: any) => (
                  <div key={h.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-4">
                    <div className="flex justify-between">
                      <strong className="text-ivory">{h.full_name} ({h.membership_code})</strong>
                      <span className="font-mono text-gold-light uppercase">{toTitleLabel(h.action_type)}</span>
                    </div>
                    <p className="mt-1 text-stone">
                      {h.previous_plan_name ? `${h.previous_plan_name} → ` : ''}{h.new_plan_name} · Ref: {h.payment_reference}
                    </p>
                    <p className="text-stone/80">
                      Previous Expiry: {formatDateClean(h.previous_expiry_date)} → New Expiry: {formatDateClean(h.new_expiry_date)}
                    </p>
                  </div>
                ))}
            </div>
          )}

          {/* 13. MEMBERSHIP EXPIRY & REMINDERS */}
          {section === 'expiry' && (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl font-semibold text-ivory">Expired &amp; Expiring Memberships</h2>
                <button
                  type="button"
                  onClick={() =>
                    runAction(
                      () => apiFetch('/management/memberships/send-expiry-reminders', { method: 'POST' }),
                      'Triggered renewal reminders for expiring memberships.'
                    )
                  }
                  className="rounded-full bg-gold px-5 py-2 font-semibold text-charcoal-obsidian"
                >
                  Send Expiry Reminders (Next 30 Days)
                </button>
              </div>
              {memberships
                .filter((m) => m.status === 'expired' || m.expiry_date)
                .map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-4">
                    <div>
                      <span className="font-mono text-gold-light">{m.membership_code}</span> · <strong>{m.full_name}</strong> ({m.tier})
                      <p className="text-stone">Expiry Date: {formatDateClean(m.expiry_date)}</p>
                    </div>
                    <StatusBadge value={m.status} />
                  </div>
                ))}
            </div>
          )}

          {/* 14. MEMBER SUPPORT */}
          {section === 'support' && (
            <div className="space-y-3 text-xs">
              <h2 className="font-serif text-2xl font-semibold text-ivory">Member Support Desk</h2>
              {(data.supportTickets || []).map((t: any) => (
                <div key={t.id} className="space-y-2 rounded-2xl border border-ivory/10 bg-charcoal p-4">
                  <div className="flex justify-between">
                    <span className="font-mono text-gold-light">{t.ticket_ref} · {t.full_name}</span>
                    <StatusBadge value={t.status} />
                  </div>
                  <p className="font-semibold text-ivory">{t.subject}</p>
                  <p className="text-stone">{t.message}</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      defaultValue={t.management_reply || ''}
                      id={`reply-${t.id}`}
                      placeholder="Write management response..."
                      className="flex-1 rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-ivory"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById(`reply-${t.id}`) as HTMLInputElement;
                        runAction(
                          () =>
                            apiFetch(`/management/memberships/support/${t.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'resolved', managementReply: el.value }),
                            }),
                          `Resolved ticket ${t.ticket_ref}.`
                        );
                      }}
                      className="rounded-xl bg-emerald-800 px-3 py-1.5 font-semibold text-white"
                    >
                      Reply &amp; Resolve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 15. REPORTS, STYLED VERIFICATION CARD & FORMATTED AUDIT LOGS */}
          {section === 'reports' && (
            <div className="space-y-6 text-xs">
              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <div className="flex items-center gap-2 text-gold-light">
                  <Award className="h-4 w-4" />
                  <h2 className="font-serif text-2xl font-semibold text-ivory">Instant Member Credential Lookup</h2>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      const out = await apiFetch(`/memberships/verify/${encodeURIComponent(verifyCode)}`);
                      setVerifyOut(out);
                    } catch (err: any) {
                      setVerifyOut({ valid: false, error: err.message });
                    }
                  }}
                  className="mt-3 space-y-2"
                >
                  <label htmlFor="admin-verify-input" className="block font-mono text-[10px] uppercase text-gold">
                    Member ID or QR Verification Token *
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="admin-verify-input"
                      type="text"
                      required
                      placeholder="e.g. BRV-MEM-GLD-1001 or VRF-..."
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      className="flex-1 rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 font-mono text-ivory"
                    />
                    <button type="submit" className="rounded-xl bg-gold px-4 py-2 font-semibold text-charcoal-obsidian">
                      Verify Credential
                    </button>
                  </div>
                </form>

                {verifyOut && (
                  <div
                    className={`mt-4 rounded-xl border p-4 ${
                      verifyOut.valid
                        ? 'border-emerald-700/50 bg-emerald-950/60 text-emerald-100'
                        : 'border-rose-700/50 bg-rose-950/60 text-rose-100'
                    }`}
                  >
                    {verifyOut.error ? (
                      <p className="font-semibold">{verifyOut.error}</p>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-4">
                        <div>
                          <p className="font-mono text-[10px] uppercase opacity-75">Member ID</p>
                          <p className="font-mono font-semibold text-gold-light">{verifyOut.membershipCode}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase opacity-75">Holder Label</p>
                          <p className="font-semibold">{verifyOut.holderLabel}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase opacity-75">Plan &amp; Tier</p>
                          <p className="font-semibold">{verifyOut.planName}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[10px] uppercase opacity-75">Status &amp; Validity</p>
                          <div className="flex items-center gap-2">
                            <StatusBadge value={verifyOut.status} />
                            <span className="font-mono">{formatDateClean(verifyOut.expiryDate)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
                <h3 className="font-serif text-xl font-semibold text-ivory">Membership &amp; Ecosystem Activity Log</h3>
                <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
                  {(data.auditLogs || []).map((al: any) => (
                    <div key={al.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-3">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-gold" />
                        <div>
                          <p className="font-semibold text-ivory">{toTitleLabel(al.action)}</p>
                          <p className="text-stone/80">
                            Module: {toTitleLabel(al.entity_type)} · By: {al.actor_name || 'System'}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-stone/70">
                        {new Date(al.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
