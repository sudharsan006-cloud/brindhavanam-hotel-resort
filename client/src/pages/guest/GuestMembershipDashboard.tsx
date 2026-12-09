import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Award,
  Bell,
  CalendarCheck,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { apiFetch } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { GUEST_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { DigitalMembershipCard } from '../../components/ui/DigitalMembershipCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatDateClean, formatServiceLabel, toTitleLabel } from '../../utils/formatters';
import type { User } from '../../types';

export function GuestMembershipDashboard() {
  const { user, updateSession } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showCardModal, setShowCardModal] = useState(false);

  const [evalService, setEvalService] = useState('room_accommodation');
  const [evalAmount, setEvalAmount] = useState(12000);
  const [evalPromo, setEvalPromo] = useState('');
  const [evalResult, setEvalResult] = useState<any>(null);

  const [simulateFailure, setSimulateFailure] = useState(false);
  const [upgradeTargetId, setUpgradeTargetId] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');

  const load = () => {
    setLoading(true);
    apiFetch('/memberships/my')
      .then((res: any) => {
        setData(res);
        const plans = res.availableGuestPlans || [];
        const curId = res.guestMembership?.plan_id;
        const higher = plans.find(
          (p: any) => p.id !== curId && Number(p.price) > Number(res.guestMembership?.plan_price || 0)
        );
        if (higher) setUpgradeTargetId(higher.id);
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const m = data?.guestMembership;

  const evaluateBenefits = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/memberships/my/evaluate-benefits', {
      method: 'POST',
      body: JSON.stringify({
        serviceType: evalService,
        baseAmount: evalAmount,
        promoCode: evalPromo || undefined,
      }),
    });
    setEvalResult(res);
  };

  const handleRenew = async () => {
    if (!m) return;
    setStatusMsg(null);
    try {
      const res: any = await apiFetch('/memberships/my/renew', {
        method: 'POST',
        body: JSON.stringify({
          membershipId: m.id,
          paymentMethod: 'online_card',
          simulateOutcome: simulateFailure ? 'failed' : 'success',
        }),
      });
      setStatusMsg({
        type: 'ok',
        text: `Membership renewed cleanly until ${formatDateClean(res.membership.expiry_date)}.`,
      });
      load();
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err.message });
      load();
    }
  };

  const handleUpgrade = async () => {
    if (!m || !upgradeTargetId) return;
    setStatusMsg(null);
    try {
      const res: any = await apiFetch('/memberships/my/upgrade', {
        method: 'POST',
        body: JSON.stringify({
          membershipId: m.id,
          targetPlanId: upgradeTargetId,
          paymentMethod: 'online_card',
          simulateOutcome: simulateFailure ? 'failed' : 'success',
        }),
      });
      if (res.token && res.user) updateSession(res.token, res.user as User);
      setStatusMsg({ type: 'ok', text: `Membership upgraded to ${res.membership.tier}!` });
      load();
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err.message });
      load();
    }
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const created: any = await apiFetch('/memberships/support', {
      method: 'POST',
      body: JSON.stringify({
        membershipId: m?.id,
        pathway: 'guest',
        subject: ticketSubject,
        message: ticketMsg,
      }),
    });
    setTicketSubject('');
    setTicketMsg('');
    setStatusMsg({
      type: 'ok',
      text: `Support inquiry ${created.ticket_ref} submitted to Brindhavanam Member Desk.`,
    });
    load();
  };

  return (
    <PortalLayout
      title="Guest Membership & Digital Credential"
      subtitle="Paid Membership Tier, Benefits Engine & Card"
      navItems={GUEST_NAV_ITEMS}
    >
      {loading ? (
        <p className="text-sm text-stone">Loading your membership dashboard...</p>
      ) : !m ? (
        <div className="rounded-2xl border border-gold/30 bg-forest-deep p-8 text-ivory">
          <p className="font-mono text-xs uppercase tracking-widest text-gold">No Active Guest Membership</p>
          <h2 className="mt-2 font-serif text-3xl font-semibold">
            Unlock Standard, Gold, or Premium Hospitality Privileges
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-stone">
            Your account ({user?.email}) does not currently hold a Guest Membership subscription. Enrolling adds Guest
            Membership benefits directly onto your existing profile without creating a duplicate account.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/membership/join" className="rounded-full bg-gold px-6 py-2.5 text-xs font-semibold uppercase text-charcoal-obsidian">
              Join Guest Membership →
            </Link>
            <Link to="/membership/compare" className="rounded-full border border-ivory/30 px-5 py-2.5 text-xs text-ivory">
              Compare Tiers
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {statusMsg && (
            <div
              className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-xs ${
                statusMsg.type === 'ok'
                  ? 'border-emerald-700/50 bg-emerald-950/70 text-emerald-200'
                  : 'border-rose-700/50 bg-rose-950/70 text-rose-200'
              }`}
            >
              <span>{statusMsg.text}</span>
              <button type="button" onClick={() => setStatusMsg(null)} className="opacity-70 hover:opacity-100">✕</button>
            </div>
          )}

          {/* Top Summary + Digital Card */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-2xl border border-gold/25 bg-forest-deep p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-gold">
                    Member ID · {m.membership_code}
                  </p>
                  <h2 className="mt-1 font-serif text-3xl font-semibold text-ivory">
                    {user?.fullName} — {m.tier} Member
                  </h2>
                </div>
                <StatusBadge value={m.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-4 text-xs sm:grid-cols-3">
                <div>
                  <p className="font-mono text-[10px] uppercase text-stone/70">Start Date</p>
                  <p className="whitespace-nowrap font-mono text-ivory">{formatDateClean(m.start_date)}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-stone/70">Expiry Date</p>
                  <p className="whitespace-nowrap font-mono text-gold-light">{formatDateClean(m.expiry_date)}</p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase text-stone/70">Next Renewal</p>
                  <p className="whitespace-nowrap font-mono text-ivory">{formatDateClean(m.renewal_date)}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowCardModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light"
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>Open Full Card &amp; Print Pass</span>
                </button>
                <Link
                  to="/rooms"
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-xs font-semibold text-gold-light hover:bg-forest"
                >
                  <CalendarCheck className="h-3.5 w-3.5" />
                  <span>Book Stay With Member Benefits</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <DigitalMembershipCard
                compact
                memberName={user?.fullName || 'Guest Member'}
                membershipCode={m.membership_code}
                tier={m.tier}
                status={m.status}
                startDate={m.start_date}
                expiryDate={m.expiry_date}
                qrVerificationToken={m.qr_verification_token}
              />
            </div>
          </div>

          {/* Centered Modal for Full Card View */}
          {showCardModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
              <div className="w-full max-w-xl rounded-2xl border border-gold/50 bg-charcoal p-6 shadow-2xl">
                <div className="mb-4 flex items-center justify-between">
                  <p className="font-mono text-xs uppercase tracking-wider text-gold">
                    Verified Digital Membership Pass
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowCardModal(false)}
                    className="rounded-lg border border-ivory/20 p-1.5 text-stone hover:text-ivory"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <DigitalMembershipCard
                  memberName={user?.fullName || 'Guest Member'}
                  membershipCode={m.membership_code}
                  tier={m.tier}
                  status={m.status}
                  startDate={m.start_date}
                  expiryDate={m.expiry_date}
                  qrVerificationToken={m.qr_verification_token}
                />
              </div>
            </div>
          )}

          {/* Configured Benefits + Live Eligibility Explorer */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-2xl font-semibold text-ivory">
                  Active Membership Benefits &amp; Usage Limits
                </h3>
                <span className="font-mono text-[10px] text-stone">
                  Grace Period: {data.gracePeriodDays} Days
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {(data.benefits || []).map((b: any) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ivory/10 bg-charcoal-obsidian/80 p-3.5 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-gold" />
                        <strong className="text-ivory">{b.benefit_name}</strong>
                      </div>
                      <p className="mt-1 text-stone/80">
                        Service: {formatServiceLabel(b.applicable_service)} ·{' '}
                        {b.booking_conditions || b.description}
                      </p>
                    </div>
                    <div className="text-right font-mono text-[11px]">
                      <p className="text-gold-light">{b.benefit_value || `${b.discount_percent}%`}</p>
                      <p className="text-stone/70">
                        Used: {b.used_count} / {b.usage_limit ?? 'Unlimited'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Explore Benefits Live Calculator */}
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-6 lg:col-span-5">
              <div className="flex items-center gap-2 text-gold-light">
                <Sparkles className="h-4 w-4" />
                <h3 className="font-serif text-2xl font-semibold text-ivory">Explore &amp; Verify Benefits</h3>
              </div>
              <form onSubmit={evaluateBenefits} className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-stone">Service Category</label>
                  <select value={evalService} onChange={(e) => setEvalService(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory">
                    <option value="room_accommodation">Room Accommodation</option>
                    <option value="food_beverage">Food &amp; Beverage Dining</option>
                    <option value="leisure_experiences">Spa &amp; Leisure Experiences</option>
                    <option value="packages">Packages &amp; Escapes</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-stone">Booking Amount (INR)</label>
                    <input type="number" min={100} value={evalAmount} onChange={(e) => setEvalAmount(Number(e.target.value))} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                  </div>
                  <div>
                    <label className="mb-1 block font-mono text-[10px] uppercase text-stone">Promo Code (Optional)</label>
                    <input type="text" placeholder="e.g. SANCTUARY3" value={evalPromo} onChange={(e) => setEvalPromo(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                  </div>
                </div>
                <button type="submit" className="w-full rounded-full bg-gold py-2 text-xs font-semibold text-charcoal-obsidian hover:bg-gold-light">
                  Check Eligible Member Discount
                </button>
              </form>

              {evalResult && (
                <div className="mt-4 rounded-xl border border-gold/30 bg-forest-deep p-3.5 text-xs">
                  <p className="font-semibold text-gold-light">
                    {evalResult.eligible
                      ? `Eligible Savings: ₹${Number(evalResult.discountAmount).toLocaleString('en-IN')} (${evalResult.discountPercent}% Off)`
                      : evalResult.reason}
                  </p>
                  {evalResult.reason && evalResult.eligible && (
                    <p className="mt-1 text-amber-200">{evalResult.reason}</p>
                  )}
                </div>
              )}

              {/* Upgrade / Renew Controls */}
              <div className="mt-6 border-t border-ivory/10 pt-5">
                <h4 className="font-serif text-xl font-semibold text-ivory">Renew or Upgrade Membership</h4>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-[11px] text-stone">
                  <input type="checkbox" checked={simulateFailure} onChange={(e) => setSimulateFailure(e.target.checked)} />
                  <span>Simulate failed payment (tests inactive guard)</span>
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleRenew}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-4 py-2 text-xs font-semibold text-gold-light hover:bg-forest"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Renew ({m.tier}) · ₹{Number(m.plan_price).toLocaleString('en-IN')}</span>
                  </button>
                  {(data.availableGuestPlans || []).some((p: any) => p.id !== m.plan_id && Number(p.price) > Number(m.plan_price)) && (
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={upgradeTargetId}
                        onChange={(e) => setUpgradeTargetId(Number(e.target.value))}
                        className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-2.5 py-1.5 text-xs text-ivory"
                      >
                        {(data.availableGuestPlans || [])
                          .filter((p: any) => p.id !== m.plan_id && Number(p.price) > Number(m.plan_price))
                          .map((p: any) => (
                            <option key={p.id} value={p.id}>
                              {p.tier} (₹{Number(p.price).toLocaleString('en-IN')})
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleUpgrade}
                        className="inline-flex items-center gap-1 rounded-full bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        <span>Upgrade Tier</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Offers + Renewals + Support History */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
              <h3 className="font-serif text-xl font-semibold text-ivory">Available Member Offers</h3>
              <div className="mt-3 space-y-2">
                {(data.availableOffers || []).map((c: any) => (
                  <div key={c.id} className="rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-3">
                    <p className="font-semibold text-gold-light">{c.banner_title || c.name}</p>
                    <p className="mt-1 text-stone/80">{c.banner_subtitle}</p>
                    {c.promo_code && <p className="mt-1 font-mono text-[10px] text-gold">Code: {c.promo_code}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
              <h3 className="font-serif text-xl font-semibold text-ivory">Renewal, Upgrade &amp; Payments</h3>
              <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
                {(data.renewalHistory || []).map((h: any) => (
                  <div key={`h-${h.id}`} className="rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-3">
                    <div className="flex items-center justify-between">
                      <strong className="text-ivory">{toTitleLabel(h.action_type)}</strong>
                      <span className="font-mono text-gold-light">{h.new_plan_name}</span>
                    </div>
                    <p className="mt-1 text-stone/75">
                      New Expiry: {formatDateClean(h.new_expiry_date)}
                    </p>
                  </div>
                ))}
                {(data.payments || []).map((p: any) => (
                  <div key={`p-${p.id}`} className="flex items-center justify-between rounded-xl border border-ivory/10 bg-charcoal-obsidian/50 p-3">
                    <div>
                      <p className="font-mono text-ivory">{p.payment_ref}</p>
                      <p className="text-stone/70">₹{Number(p.amount).toLocaleString('en-IN')}</p>
                    </div>
                    <StatusBadge value={p.payment_status} />
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
              <div className="flex items-center gap-2 text-gold-light">
                <Bell className="h-4 w-4" />
                <h3 className="font-serif text-xl font-semibold text-ivory">Member Support &amp; Alerts</h3>
              </div>
              <form onSubmit={submitTicket} className="mt-3 space-y-2.5">
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-stone">Subject *</label>
                  <input type="text" required placeholder="How can our Member Desk assist?" value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[10px] uppercase text-stone">Message *</label>
                  <textarea rows={2} required placeholder="Share details..." value={ticketMsg} onChange={(e) => setTicketMsg(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-ivory" />
                </div>
                <button type="submit" className="rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-charcoal-obsidian">
                  Submit Support Inquiry
                </button>
              </form>

              {(data.supportTickets || []).length > 0 && (
                <div className="mt-4 space-y-2 border-t border-ivory/10 pt-3">
                  <p className="font-mono text-[10px] uppercase text-gold">Your Support Tickets</p>
                  {data.supportTickets.slice(0, 3).map((t: any) => (
                    <div key={t.id} className="rounded-lg border border-ivory/10 bg-charcoal-obsidian/70 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-gold-light">{t.ticket_ref}</span>
                        <StatusBadge value={t.status} />
                      </div>
                      <p className="mt-0.5 font-semibold text-ivory">{t.subject}</p>
                      {t.management_reply && <p className="mt-1 text-emerald-300">Reply: {t.management_reply}</p>}
                    </div>
                  ))}
                </div>
              )}

              {(data.notifications || []).length > 0 && (
                <div className="mt-3 max-h-40 space-y-2 overflow-y-auto border-t border-ivory/10 pt-3 pr-1">
                  {data.notifications.slice(0, 4).map((n: any) => (
                    <div key={n.id} className="rounded-lg border border-ivory/10 bg-charcoal-obsidian/70 p-2.5">
                      <p className="font-semibold text-ivory">{n.title}</p>
                      <p className="text-stone/80">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Benefits Usage Ledger */}
          {(data.usage || []).length > 0 && (
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
              <div className="flex items-center gap-2 text-gold-light">
                <ShieldCheck className="h-4 w-4" />
                <h3 className="font-serif text-xl font-semibold text-ivory">Recorded Benefit Redemptions</h3>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {data.usage.map((u: any) => (
                  <div key={u.id} className="rounded-xl border border-ivory/10 bg-charcoal-obsidian/70 p-3">
                    <p className="font-semibold text-ivory">{u.benefit_name}</p>
                    <p className="text-stone/80">{u.notes || formatServiceLabel(u.service_type)}</p>
                    <p className="mt-1 font-mono text-gold-light">Saved: ₹{Number(u.discount_applied).toLocaleString('en-IN')}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </PortalLayout>
  );
}
