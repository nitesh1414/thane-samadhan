import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  LogIn,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { OFFICER_ROLES, type Complaint } from '@ts360/shared';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../lib/api';
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/Badges';
import { ComplaintDrawer } from '../../components/ComplaintDrawer';

export function OfficerWorkbenchPage() {
  const { user, openAuthModal } = useAuth();
  const { toast } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'UNASSIGNED' | 'BREACHED' | 'REVIEW'>('ALL');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pick, setPick] = useState<Record<number, string>>({});

  const allowed = user && OFFICER_ROLES.includes(user.role);

  const load = () => {
    if (!allowed) return;
    api<{ complaints: Complaint[] }>('/complaints?mine=true&limit=60').then((r) => setComplaints(r.complaints)).catch(() => {});
    api<{ staff: any[] }>('/admin/staff').then((r) => setStaff(r.staff)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]);

  if (!allowed) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-4">
        <div className="card max-w-md w-full p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-50 text-cyan-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold text-civic-900">Officer Operations App</h1>
          <p className="text-sm text-slate-600">
            Sign in as a Ward Officer (e.g. <span className="font-mono font-bold">9820555601</span> — Suresh Deshmukh) or Admin to triage, auto-assign, and approve field resolutions.
          </p>
          <div className="flex justify-center gap-2">
            <Link to="/" className="btn-secondary !text-xs"><ArrowLeft className="w-3.5 h-3.5" /> Portal</Link>
            <button onClick={openAuthModal} className="btn-primary !text-xs"><LogIn className="w-3.5 h-3.5" /> OTP Sign In</button>
          </div>
        </div>
      </div>
    );
  }

  const fieldStaff = staff.filter((s) => s.role === 'FIELD_STAFF');
  const visible = complaints.filter((c) => {
    if (filter === 'UNASSIGNED') return !c.assigned_field_id && !['RESOLVED', 'CLOSED'].includes(c.status);
    if (filter === 'BREACHED') return Boolean(c.sla_breached) && !['RESOLVED', 'CLOSED'].includes(c.status);
    if (filter === 'REVIEW') return c.status === 'RESOLVED';
    return !['CLOSED', 'REJECTED'].includes(c.status);
  });

  const assign = async (id: number, auto = false) => {
    const fid = pick[id];
    if (!auto && !fid) return toast('Choose a field staff member.', 'info');
    try {
      await api(`/complaints/${id}/assign`, {
        method: 'PATCH',
        body: JSON.stringify(auto ? { auto: true } : { assigned_field_id: Number(fid) }),
      });
      toast(auto ? 'Auto-assigned to least-loaded field staff.' : 'Assigned successfully.');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const approveClose = async (id: number) => {
    await api(`/complaints/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CLOSED', note: 'Approved & closed by Ward Officer after evidence review.' }),
    });
    toast('Complaint approved & closed.');
    load();
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9]">
      <div className="tricolor-bar" />
      <header className="sticky top-0 z-30 bg-civic-900 text-white px-4 py-3 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link to="/" className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"><ArrowLeft className="w-4 h-4" /></Link>
            <UserCheck className="w-5 h-5 text-cyan-300" />
            <div>
              <div className="text-sm font-extrabold">Officer Operations App</div>
              <div className="text-[10px] text-amber-200">{user.full_name} · {user.ward_name || 'All Wards'}</div>
            </div>
          </div>
          <Link to="/admin" className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold">
            Full Command Center →
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-slate-200 text-xs font-bold">
          {[
            { k: 'ALL', label: 'Active Queue' },
            { k: 'UNASSIGNED', label: 'Unassigned' },
            { k: 'BREACHED', label: 'SLA Breached' },
            { k: 'REVIEW', label: 'Awaiting Sign-Off' },
          ].map((t) => (
            <button
              key={t.k}
              onClick={() => setFilter(t.k as any)}
              className={`px-3 py-1.5 rounded-lg ${filter === t.k ? 'bg-civic-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {visible.map((c) => (
            <div key={c.id} className="card p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <button onClick={() => setSelectedId(c.id)} className="text-left flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-civic-900">{c.ticket_no}</span>
                    <PriorityBadge priority={c.priority} />
                    {c.escalation_level > 0 && <span className="rounded bg-rose-600 text-white px-1.5 py-0.5 text-[10px] font-bold">L{c.escalation_level}</span>}
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{c.title}</div>
                  <div className="text-xs text-slate-500">{c.ward_name_en} · {c.address}</div>
                </button>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={c.status} />
                  <SlaBadge slaDueAt={c.sla_due_at} status={c.status} slaHours={c.sla_hours} />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <select
                  value={pick[c.id] ?? (c.assigned_field_id ? String(c.assigned_field_id) : '')}
                  onChange={(e) => setPick((p) => ({ ...p, [c.id]: e.target.value }))}
                  className="input-field !py-1.5 !w-56 text-xs"
                >
                  <option value="">Select field staff...</option>
                  {fieldStaff.map((f) => (
                    <option key={f.id} value={f.id}>{f.full_name} ({f.ward_name} · {f.open_load} open)</option>
                  ))}
                </select>
                <button onClick={() => assign(c.id, false)} className="btn-primary !py-1.5 !px-3 !text-xs">Assign</button>
                <button onClick={() => assign(c.id, true)} className="btn-secondary !py-1.5 !px-3 !text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-saffron-600" /> Auto
                </button>
                {c.status === 'RESOLVED' && (
                  <button onClick={() => approveClose(c.id)} className="ml-auto inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-xs font-bold hover:bg-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Close
                  </button>
                )}
                {c.status !== 'RESOLVED' && (
                  <button onClick={() => setSelectedId(c.id)} className="ml-auto text-xs font-bold text-civic-700 hover:underline inline-flex items-center gap-1">
                    {Boolean(c.sla_breached) && <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
                    Inspect Dossier →
                  </button>
                )}
              </div>
            </div>
          ))}
          {!visible.length && <div className="card p-10 text-center text-xs text-slate-500">No complaints in this view.</div>}
        </div>
      </main>

      <ComplaintDrawer complaintId={selectedId} onClose={() => setSelectedId(null)} onUpdated={load} staff={staff} />
    </div>
  );
}
