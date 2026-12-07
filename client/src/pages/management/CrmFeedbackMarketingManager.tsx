import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function CrmFeedbackMarketingManager({
  mode,
}: {
  mode: 'guests' | 'leads' | 'feedback' | 'marketing';
}) {
  const [guests, setGuests] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [responses, setResponses] = useState<Record<number, string>>({});

  const [campName, setCampName] = useState('');
  const [campChannel, setCampChannel] = useState('Website');
  const [campBanner, setCampBanner] = useState('');
  const [campCode, setCampCode] = useState('');

  const load = () => {
    if (mode === 'guests') apiFetch<any[]>('/management/guests').then(setGuests);
    if (mode === 'leads') apiFetch<any[]>('/management/leads').then(setLeads);
    if (mode === 'feedback') apiFetch<any[]>('/management/feedback').then(setFeedback);
    if (mode === 'marketing') apiFetch<any[]>('/management/marketing').then(setCampaigns);
  };

  useEffect(() => {
    load();
  }, [mode]);

  const updateLead = async (id: number, status: string) => {
    await apiFetch(`/management/leads/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  };

  const moderateFeedback = async (id: number, moderationStatus: string, complaintStatus?: string) => {
    await apiFetch(`/management/feedback/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        moderationStatus,
        complaintStatus,
        managementResponse: responses[id] || undefined,
        followUpSent: true,
      }),
    });
    load();
  };

  const addCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/management/marketing', {
      method: 'POST',
      body: JSON.stringify({ name: campName, channel: campChannel, bannerTitle: campBanner, promoCode: campCode }),
    });
    setCampName('');
    setCampBanner('');
    setCampCode('');
    load();
  };

  const titles = {
    guests: ['Guest CRM & Repeat Stays', 'Stage 7 · Loyalty & Relationship Directory'],
    leads: ['Leads & Enquiries Pipeline', 'Dept 4.1 · Guest, Corporate & Partner Lead Tracking'],
    feedback: ['Feedback, Reviews & Complaint Resolution', 'Dept 4.7 · Guest Voice & Moderation'],
    marketing: ['Marketing & Brand Campaigns', 'Dept 4.1 · Digital Campaigns, Offers & Banners'],
  }[mode];

  return (
    <PortalLayout title={titles[0]} subtitle={titles[1]} navItems={MANAGEMENT_NAV_ITEMS}>
      {mode === 'guests' && (
        <div className="overflow-x-auto rounded-2xl border border-ivory/10 bg-charcoal">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-ivory/10 font-mono text-[10px] uppercase text-gold">
              <tr>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Loyalty Tier</th>
                <th className="px-4 py-3">Completed Stays</th>
                <th className="px-4 py-3">Points</th>
                <th className="px-4 py-3">Referral Code</th>
                <th className="px-4 py-3">Referrals Made</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory/10">
              {guests.map((g) => (
                <tr key={g.id}>
                  <td className="px-4 py-3"><strong className="text-ivory">{g.full_name}</strong><p className="text-[11px] text-stone/75">{g.email}</p></td>
                  <td className="px-4 py-3 text-gold-light">{g.loyalty_tier}</td>
                  <td className="px-4 py-3 font-mono text-ivory">{g.completed_stays_count}</td>
                  <td className="px-4 py-3 font-mono text-stone">{g.loyalty_points}</td>
                  <td className="px-4 py-3 font-mono text-gold-light">{g.referral_code}</td>
                  <td className="px-4 py-3 font-mono text-stone">{g.referrals_made}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {mode === 'leads' && (
        <div className="space-y-3">
          {leads.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gold-light">{l.lead_type.replace(/_/g, ' ')}</span>
                  <StatusBadge value={l.status} />
                </div>
                <h2 className="mt-1 font-serif text-xl font-semibold text-ivory">{l.full_name} — {l.subject || 'Enquiry'}</h2>
                <p className="text-stone">{l.email} · Source: {l.source}</p>
                <p className="mt-1 text-stone/80">{l.message}</p>
              </div>
              <select value={l.status} onChange={(e) => updateLead(l.id, e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory">
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="converted">Converted</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          ))}
        </div>
      )}

      {mode === 'feedback' && (
        <div className="space-y-4">
          {feedback.map((f) => (
            <div key={f.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-gold-light">{f.overall_rating}/5 ★ · {f.guest_name}</span>
                  <h2 className="mt-1 font-serif text-xl font-semibold text-ivory">{f.title || 'Stay Feedback'}</h2>
                  <p className="mt-1 text-stone">{f.comment}</p>
                </div>
                <div className="flex gap-2">
                  <StatusBadge value={f.moderation_status} />
                  {f.is_complaint && <StatusBadge value={f.complaint_status} />}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ivory/10 pt-3">
                <input
                  type="text"
                  placeholder="Write management response..."
                  value={responses[f.id] ?? (f.management_response || '')}
                  onChange={(e) => setResponses((p) => ({ ...p, [f.id]: e.target.value }))}
                  className="min-w-[240px] flex-1 rounded-lg border border-ivory/15 bg-charcoal-obsidian px-3 py-1.5 text-xs text-ivory"
                />
                <button type="button" onClick={() => moderateFeedback(f.id, 'approved', f.is_complaint ? 'resolved' : undefined)} className="rounded-lg bg-emerald-800 px-3 py-1.5 text-white">
                  Approve &amp; Publish Review
                </button>
                <button type="button" onClick={() => moderateFeedback(f.id, 'hidden', f.is_complaint ? 'investigating' : undefined)} className="rounded-lg border border-ivory/20 px-3 py-1.5 text-stone">
                  Hide
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {mode === 'marketing' && (
        <div className="space-y-6">
          <form onSubmit={addCampaign} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-5">
            <input type="text" required placeholder="Campaign Name" value={campName} onChange={(e) => setCampName(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <select value={campChannel} onChange={(e) => setCampChannel(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              <option>Website</option>
              <option>Social Media</option>
              <option>Digital Ads</option>
              <option>PR</option>
              <option>Travel Agents</option>
            </select>
            <input type="text" placeholder="Homepage Banner Headline" value={campBanner} onChange={(e) => setCampBanner(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <input type="text" placeholder="Promo Code" value={campCode} onChange={(e) => setCampCode(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Launch Campaign</button>
          </form>
          <div className="grid gap-4 md:grid-cols-2">
            {campaigns.map((c) => (
              <div key={c.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
                <div className="flex justify-between"><span className="font-mono text-gold-light">{c.channel}</span><StatusBadge value={c.status} /></div>
                <h2 className="mt-1 font-serif text-xl font-semibold text-ivory">{c.name}</h2>
                <p className="mt-1 text-stone">{c.banner_title}</p>
                <p className="mt-2 font-mono text-stone/80">Code: {c.promo_code || 'N/A'} · Leads: {c.leads_count}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
