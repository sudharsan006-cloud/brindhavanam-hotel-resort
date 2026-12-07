import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function StaffSettingsManager({ mode }: { mode: 'staff' | 'settings' }) {
  const [staffData, setStaffData] = useState<any>(null);
  const [settingsData, setSettingsData] = useState<any>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [savedMsg, setSavedMsg] = useState('');

  const load = () => {
    if (mode === 'staff') {
      apiFetch('/management/staff').then(setStaffData);
    } else {
      apiFetch<any>('/management/settings').then((d) => {
        setSettingsData(d);
        const map: Record<string, string> = {};
        (d.settings || []).forEach((s: any) => {
          map[s.key] = JSON.stringify(s.value);
        });
        setEditValues(map);
      });
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const saveSetting = async (key: string) => {
    try {
      const parsed = JSON.parse(editValues[key]);
      await apiFetch(`/management/settings/${key}`, {
        method: 'PATCH',
        body: JSON.stringify({ value: parsed }),
      });
      setSavedMsg(`Updated configurable assumption '${key}'.`);
      load();
    } catch {
      setSavedMsg(`Invalid JSON syntax for '${key}'.`);
    }
  };

  return (
    <PortalLayout
      title={mode === 'staff' ? 'Staff, Roles, Suppliers & Vendors' : 'Business Assumptions, PMS Readiness & Audit Logs'}
      subtitle={mode === 'staff' ? 'Part 8 & 9 · Key Resources & Stakeholder RBAC' : 'Part 8 & 15 · Configurable Policies & Governance'}
      navItems={MANAGEMENT_NAV_ITEMS}
    >
      {mode === 'staff' && staffData && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
            <h2 className="mb-3 font-serif text-xl font-semibold text-ivory">Hospitality Team &amp; Departmental Assignments</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {staffData.employees.map((e: any) => (
                <div key={e.id} className="rounded-xl bg-charcoal-obsidian/70 p-3 text-xs">
                  <div className="flex justify-between">
                    <strong className="text-ivory">{e.full_name} ({e.employee_code})</strong>
                    <StatusBadge value={e.employment_status} />
                  </div>
                  <p className="text-gold-light">{e.job_title} · {e.department_name}</p>
                  <p className="text-stone/80">{e.responsibilities} · Shift: {e.shift_schedule}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <h2 className="mb-3 font-serif text-xl font-semibold text-ivory">Stakeholder Roles &amp; RBAC</h2>
              <div className="space-y-2 text-xs">
                {staffData.roles.map((r: any) => (
                  <div key={r.id} className="rounded-xl bg-charcoal-obsidian/70 p-3">
                    <div className="flex justify-between"><strong className="text-ivory">{r.name}</strong><span className="font-mono text-gold-light">{r.stakeholder_group}</span></div>
                    <p className="text-stone/80">{r.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
              <h2 className="mb-3 font-serif text-xl font-semibold text-ivory">Suppliers &amp; Service Vendors</h2>
              <div className="space-y-2 text-xs">
                {staffData.suppliers.map((s: any) => (
                  <div key={s.id} className="rounded-xl bg-charcoal-obsidian/70 p-3">
                    <strong className="text-ivory">{s.name}</strong> <span className="text-gold-light">({s.category})</span>
                    <p className="text-stone/80">{s.contact_person} · {s.email}</p>
                  </div>
                ))}
                {staffData.vendors.map((v: any) => (
                  <div key={v.id} className="rounded-xl bg-charcoal-obsidian/70 p-3">
                    <strong className="text-ivory">{v.name}</strong> <span className="text-gold-light">({v.service_type})</span>
                    <p className="text-stone/80">{v.contract_notes}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {mode === 'settings' && settingsData && (
        <div className="space-y-6">
          {savedMsg && <p className="rounded-xl bg-emerald-950/70 p-3 text-xs text-emerald-200">{savedMsg}</p>}
          <div className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5">
            <h2 className="font-serif text-xl font-semibold text-ivory">Configurable Assumptions &amp; Technology Integrations</h2>
            {settingsData.settings.map((s: any) => (
              <div key={s.key} className="rounded-xl bg-charcoal-obsidian/70 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-gold-light">{s.key}</span>
                  <span className="text-stone/75">{s.category}</span>
                </div>
                <p className="mt-1 text-stone">{s.description}</p>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={editValues[s.key] || ''}
                    onChange={(e) => setEditValues((p) => ({ ...p, [s.key]: e.target.value }))}
                    className="flex-1 rounded-lg border border-ivory/15 bg-charcoal px-3 py-1.5 font-mono text-[11px] text-ivory"
                  />
                  <button type="button" onClick={() => saveSetting(s.key)} className="rounded-lg bg-gold px-3 py-1.5 font-semibold text-charcoal-obsidian">
                    Save
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-ivory/10 bg-charcoal p-5">
            <h2 className="mb-3 font-serif text-xl font-semibold text-ivory">Recent Governance &amp; Audit Logs</h2>
            <div className="space-y-1.5 text-xs">
              {settingsData.auditLogs.map((al: any) => (
                <div key={al.id} className="flex flex-wrap justify-between rounded-lg bg-charcoal-obsidian/70 px-3 py-2 text-stone">
                  <span><strong className="text-ivory">{al.action}</strong> on {al.entity_type} #{al.entity_id}</span>
                  <span className="font-mono text-[11px]">{al.actor_name || 'System'} · {new Date(al.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
