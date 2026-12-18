import { useEffect, useState } from 'react';
import { AlertTriangle, Play, ShieldAlert } from 'lucide-react';
import type { Category, Complaint } from '@ts360/shared';
import { api } from '../../lib/api';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTime } from '../../lib/format';
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/Badges';
import { ComplaintDrawer } from '../../components/ComplaintDrawer';

export function AdminSlaPage() {
  const { toast } = useToast();
  const [breached, setBreached] = useState<Complaint[]>([]);
  const [escalations, setEscalations] = useState<any[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [sweeping, setSweeping] = useState(false);

  const load = () => {
    api<{ complaints: Complaint[] }>('/complaints?sla_state=BREACHED&limit=100').then((r) => setBreached(r.complaints));
    api<{ escalations: any[] }>('/admin/escalations').then((r) => setEscalations(r.escalations));
    api<{ categories: Category[] }>('/public/categories').then((r) => setCategories(r.categories));
  };

  useEffect(() => {
    load();
    api<{ staff: any[] }>('/admin/staff').then((r) => setStaff(r.staff));
  }, []);

  const runSweep = async () => {
    setSweeping(true);
    try {
      const res = await api<{ checked: number; escalated: number; markedBreached: number }>('/admin/sla/sweep', { method: 'POST' });
      toast(`Checked ${res.checked} overdue · ${res.escalated} newly escalated · ${res.markedBreached} marked breached.`, 'info');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSweeping(false);
    }
  };

  const updateSla = async (catId: number, sla_hours: number) => {
    try {
      await api(`/admin/categories/${catId}/sla`, { method: 'PATCH', body: JSON.stringify({ sla_hours }) });
      toast(`SLA policy updated to ${sla_hours} hours.`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-civic-900 tracking-tight">SLA Monitoring & Auto-Escalation</h1>
          <p className="text-xs sm:text-sm text-slate-500">Multi-tier escalation matrix: L1 Ward Officer → L2 Deputy Commissioner → L3 Municipal Commissioner.</p>
        </div>
        <button onClick={runSweep} disabled={sweeping} className="btn-accent !py-2 !text-xs self-start">
          <Play className="w-3.5 h-3.5" />
          {sweeping ? 'Running Sweep...' : 'Trigger SLA Sweep Now'}
        </button>
      </div>

      {/* Escalation Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {[
          { lvl: 'Level 1', trigger: 'Past SLA deadline (0h+ overdue)', target: 'Assigned Ward Officer', color: 'border-amber-300 bg-amber-50/70 text-amber-900' },
          { lvl: 'Level 2', trigger: '≥ 50% SLA overdue (or 12h+)', target: 'Deputy Municipal Commissioner', color: 'border-orange-300 bg-orange-50/70 text-orange-900' },
          { lvl: 'Level 3', trigger: '≥ 100% SLA overdue (or 24h+)', target: 'Municipal Commissioner (TMC)', color: 'border-rose-300 bg-rose-50/70 text-rose-900' },
        ].map((t) => (
          <div key={t.lvl} className={`rounded-xl border p-4 ${t.color}`}>
            <div className="text-xs font-extrabold uppercase tracking-wider">{t.lvl} Escalation</div>
            <div className="text-sm font-bold mt-1">{t.target}</div>
            <div className="text-xs opacity-80 mt-0.5">{t.trigger} · WhatsApp + Push</div>
          </div>
        ))}
      </div>

      {/* Breached Tickets */}
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-rose-800 flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4" />
          Active Overdue / Breached Complaints ({breached.length})
        </h2>
        <div className="divide-y divide-slate-100">
          {breached.map((c) => (
            <button key={c.id} onClick={() => setSelectedId(c.id)} className="w-full py-3 px-2 rounded-lg hover:bg-rose-50/40 text-left flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-civic-900">{c.ticket_no}</span>
                  <PriorityBadge priority={c.priority} />
                  {c.escalation_level > 0 && <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">ESC L{c.escalation_level}</span>}
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">{c.title}</div>
                <div className="text-xs text-slate-500">{c.ward_name_en} · Officer: {c.assigned_officer_name || '—'} · Field: {c.assigned_field_name || 'Unassigned'}</div>
              </div>
              <div className="flex items-center gap-2">
                <SlaBadge slaDueAt={c.sla_due_at} status={c.status} slaHours={c.sla_hours} />
                <StatusBadge status={c.status} />
              </div>
            </button>
          ))}
          {!breached.length && <p className="text-xs text-emerald-700 py-4 font-semibold">All active complaints are within SLA.</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* SLA Policies */}
        <div className="lg:col-span-5 card p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-civic-900">Category SLA Policies</h2>
          <div className="divide-y divide-slate-100 text-xs">
            {categories.map((cat) => (
              <div key={cat.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900">{cat.name_en}</div>
                  <div className="text-[10px] text-slate-500">{cat.department} · {cat.default_priority}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={720}
                    defaultValue={cat.sla_hours}
                    onBlur={(e) => {
                      const val = Number(e.target.value);
                      if (val > 0 && val !== cat.sla_hours) updateSla(cat.id, val);
                    }}
                    className="input-field !w-16 !py-1 text-center text-xs font-bold tabular-nums"
                  />
                  <span className="text-slate-500">hrs</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Escalation Log */}
        <div className="lg:col-span-7 card p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-civic-900 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-saffron-600" />
            Escalation Audit Log
          </h2>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto text-xs">
            {escalations.map((e) => (
              <div key={e.id} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900">
                    <span className="font-mono text-civic-800">{e.ticket_no}</span> · L{e.from_level} → <span className="text-rose-700">L{e.to_level}</span> ({e.escalated_to_name})
                  </div>
                  <div className="text-slate-600 mt-0.5">{e.reason}</div>
                  <div className="text-[10px] text-slate-400">{e.ward_name}</div>
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap tabular-nums">{formatDateTime(e.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ComplaintDrawer complaintId={selectedId} onClose={() => setSelectedId(null)} onUpdated={load} staff={staff} />
    </div>
  );
}
