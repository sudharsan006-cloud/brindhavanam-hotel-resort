import { useEffect, useState } from 'react';
import { apiFetch } from '../../api/client';
import { MANAGEMENT_NAV_ITEMS, PortalLayout } from '../../components/navigation/PortalLayout';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { Room } from '../../types';

export function HousekeepingMaintenanceManager({ mode = 'housekeeping' }: { mode?: 'housekeeping' | 'maintenance' }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [maintenance, setMaintenance] = useState<any[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);

  const [hkRoomId, setHkRoomId] = useState('');
  const [hkType, setHkType] = useState('daily_refresh');
  const [hkNotes, setHkNotes] = useState('');

  const [mRoomId, setMRoomId] = useState('');
  const [issueTitle, setIssueTitle] = useState('');
  const [description, setDescription] = useState('');
  const [putsOos, setPutsOos] = useState(true);

  const load = () => {
    Promise.all([
      apiFetch<any[]>('/operations/housekeeping'),
      apiFetch<any[]>('/operations/maintenance'),
      apiFetch<Room[]>('/operations/rooms'),
    ]).then(([t, m, r]) => {
      setTasks(t);
      setMaintenance(m);
      setRooms(r);
      if (r[0]) {
        setHkRoomId((p) => p || String(r[0].id));
        setMRoomId((p) => p || String(r[0].id));
      }
    });
  };

  useEffect(() => {
    load();
  }, []);

  const addHk = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/operations/housekeeping', {
      method: 'POST',
      body: JSON.stringify({ roomId: Number(hkRoomId), taskType: hkType, notes: hkNotes }),
    });
    setHkNotes('');
    load();
  };

  const verifyHk = async (id: number, status: string) => {
    await apiFetch(`/operations/housekeeping/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, hygieneScore: status === 'verified' ? 98 : undefined }),
    });
    load();
  };

  const addMaint = async (e: React.FormEvent) => {
    e.preventDefault();
    const room = rooms.find((r) => String(r.id) === mRoomId);
    await apiFetch('/operations/maintenance', {
      method: 'POST',
      body: JSON.stringify({
        propertyId: room?.property_id || 1,
        roomId: Number(mRoomId),
        issueTitle,
        description,
        priority: 'high',
        putsRoomOutOfService: putsOos,
      }),
    });
    setIssueTitle('');
    setDescription('');
    load();
  };

  const resolveMaint = async (id: number) => {
    await apiFetch(`/operations/maintenance/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved', restoreRoomBookable: true }),
    });
    load();
  };

  return (
    <PortalLayout
      title={mode === 'maintenance' ? 'Maintenance & Out-of-Service Control' : 'Housekeeping & Hygiene Inspections'}
      subtitle="Dept 4.4 · Housekeeping & Maintenance"
      navItems={MANAGEMENT_NAV_ITEMS}
    >
      {mode === 'housekeeping' ? (
        <div className="space-y-6">
          <form onSubmit={addHk} className="grid gap-3 rounded-2xl border border-ivory/10 bg-charcoal p-5 sm:grid-cols-4">
            <select value={hkRoomId} onChange={(e) => setHkRoomId(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              {rooms.map((r) => <option key={r.id} value={r.id}>{r.room_number} — {r.room_name} ({r.status})</option>)}
            </select>
            <select value={hkType} onChange={(e) => setHkType(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
              <option value="turnover_clean">Turnover Clean</option>
              <option value="daily_refresh">Daily Refresh</option>
              <option value="deep_sanitization">Deep Sanitization</option>
              <option value="inspection">Quality Inspection</option>
            </select>
            <input type="text" placeholder="Schedule / checklist notes" value={hkNotes} onChange={(e) => setHkNotes(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">+ Assign Task</button>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {tasks.map((t) => (
              <div key={t.id} className="rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ivory">Room {t.room_number} · {t.room_name}</span>
                  <StatusBadge value={t.status} />
                </div>
                <p className="mt-1 text-stone">Task: {t.task_type.replace(/_/g, ' ')} · Room Status: {t.room_status}</p>
                <p className="mt-1 text-stone/80">{t.notes}</p>
                <div className="mt-3 flex gap-2">
                  {t.status !== 'verified' && (
                    <button type="button" onClick={() => verifyHk(t.id, 'verified')} className="rounded-lg bg-emerald-800 px-3 py-1 text-[11px] text-white">
                      Verify Clean &amp; Mark Available
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={addMaint} className="space-y-3 rounded-2xl border border-ivory/10 bg-charcoal p-5">
            <h2 className="font-serif text-xl font-semibold text-ivory">Log Maintenance Request</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <select value={mRoomId} onChange={(e) => setMRoomId(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory">
                {rooms.map((r) => <option key={r.id} value={r.id}>{r.room_number} — {r.room_name}</option>)}
              </select>
              <input type="text" required placeholder="Issue Title" value={issueTitle} onChange={(e) => setIssueTitle(e.target.value)} className="rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
              <label className="flex items-center gap-2 text-xs text-stone">
                <input type="checkbox" checked={putsOos} onChange={(e) => setPutsOos(e.target.checked)} />
                Place Room Out of Service (Unbookable)
              </label>
            </div>
            <textarea rows={2} required placeholder="Engineering details..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-ivory/15 bg-charcoal-obsidian px-3 py-2 text-xs text-ivory" />
            <button type="submit" className="rounded-xl bg-gold px-4 py-2 text-xs font-semibold text-charcoal-obsidian">Log Maintenance Ticket</button>
          </form>

          <div className="space-y-3">
            {maintenance.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ivory/10 bg-charcoal p-5 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ivory">{m.issue_title}</span>
                    <StatusBadge value={m.status} />
                    {m.puts_room_out_of_service && <StatusBadge value="out_of_service" />}
                  </div>
                  <p className="mt-1 text-stone">{m.property_name} {m.room_number ? `· Room ${m.room_number}` : ''} — {m.description}</p>
                </div>
                {m.status !== 'resolved' && (
                  <button type="button" onClick={() => resolveMaint(m.id)} className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs text-white">
                    Resolve &amp; Restore to Cleaning
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
