const STATUS_STYLES: Record<string, string> = {
  available: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  confirmed: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  published: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  verified: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  completed: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  active: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  successful: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  approved_investor: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  active_relationship: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  paid: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  settled: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  approved: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50',
  brindhavanam_owned: 'bg-forest text-gold-light border-gold/40',
  brindhavanam_managed: 'bg-slate-900 text-sky-200 border-sky-700/40',
  partner_aggregated: 'bg-amber-950/80 text-amber-200 border-amber-700/50',
  premium: 'bg-forest text-gold-light border-gold/60',
  gold: 'bg-amber-950/90 text-gold-light border-gold/50',
  standard: 'bg-slate-800 text-ivory border-stone/40',
  checked_in: 'bg-sky-950/80 text-sky-300 border-sky-700/50',
  occupied: 'bg-sky-950/80 text-sky-300 border-sky-700/50',
  partially_available: 'bg-amber-950/80 text-amber-300 border-amber-700/50',
  in_progress: 'bg-amber-950/80 text-amber-300 border-amber-700/50',
  due_diligence: 'bg-indigo-950/80 text-indigo-200 border-indigo-700/50',
  management_review: 'bg-amber-950/80 text-amber-200 border-amber-700/50',
  proposal_issued: 'bg-indigo-950/80 text-indigo-200 border-indigo-700/50',
  agreement_pending: 'bg-indigo-950/80 text-indigo-200 border-indigo-700/50',
  pending_payment: 'bg-amber-950/80 text-amber-200 border-amber-700/40',
  pending_verification: 'bg-amber-950/80 text-amber-200 border-amber-700/40',
  pending_review: 'bg-amber-950/80 text-amber-200 border-amber-700/40',
  cleaning: 'bg-amber-950/80 text-amber-300 border-amber-700/50',
  pending: 'bg-amber-950/80 text-amber-200 border-amber-700/40',
  pending_approval: 'bg-amber-950/80 text-amber-200 border-amber-700/40',
  submitted: 'bg-slate-800 text-slate-200 border-slate-600/50',
  quoted: 'bg-indigo-950/80 text-indigo-200 border-indigo-700/50',
  enquiry: 'bg-slate-800 text-slate-200 border-slate-600/50',
  out_of_service: 'bg-rose-950/90 text-rose-200 border-rose-700/60',
  not_available: 'bg-rose-950/90 text-rose-200 border-rose-700/60',
  blocked: 'bg-rose-950/90 text-rose-200 border-rose-700/60',
  temporarily_closed: 'bg-rose-950/90 text-rose-200 border-rose-700/60',
  expired: 'bg-rose-950/90 text-rose-200 border-rose-700/60',
  failed: 'bg-rose-950/90 text-rose-200 border-rose-700/60',
  suspended: 'bg-rose-950/90 text-rose-200 border-rose-700/60',
  maintenance: 'bg-rose-950/80 text-rose-300 border-rose-700/50',
  cancelled: 'bg-rose-950/80 text-rose-300 border-rose-700/50',
  rejected: 'bg-rose-950/80 text-rose-300 border-rose-700/50',
};

const LABELS: Record<string, string> = {
  brindhavanam_owned: 'Brindhavanam Owned',
  brindhavanam_managed: 'Brindhavanam Managed',
  partner_aggregated: 'Partner Property',
};

export function StatusBadge({ value }: { value: string }) {
  const key = (value || 'unknown').toLowerCase();
  const cls =
    STATUS_STYLES[key] ||
    'bg-charcoal-muted/40 text-stone border-stone/25';
  const label = LABELS[key] || value.replace(/_/g, ' ');
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize tracking-wide ${cls}`}
    >
      {label}
    </span>
  );
}
