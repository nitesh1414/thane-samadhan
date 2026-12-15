import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  Play,
  RefreshCw,
  Star,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Complaint } from '@ts360/shared';
import { api } from '../../lib/api';
import { useRealtime } from '../../contexts/RealtimeContext';
import { useToast } from '../../contexts/ToastContext';
import { formatRelative } from '../../lib/format';
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/Badges';
import { ComplaintDrawer } from '../../components/ComplaintDrawer';

interface OverviewData {
  kpis: {
    total_complaints: number;
    open_complaints: number;
    resolved_complaints: number;
    resolution_rate_pct: number;
    sla_compliance_pct: number;
    sla_breached: number;
    sla_at_risk: number;
    escalated_count: number;
    avg_resolution_hours: number;
    avg_rating: number;
    feedback_count: number;
    active_tankers: number;
    total_tankers: number;
    verified_deliveries: number;
    setu_today: number;
    setu_active: number;
  };
  by_category: Array<{ code: string; name: string; color: string; total: number; open: number; resolved: number; breached: number }>;
  by_channel: Array<{ channel: string; count: number }>;
  by_ward: Array<{ ward_id: number; code: string; ward_name: string; total: number; open: number; resolved: number; breached: number; sla_pct: number }>;
  daily_trend: Array<{ date: string; label: string; filed: number; resolved: number }>;
  sentiment: { POSITIVE: number; NEUTRAL: number; NEGATIVE: number };
}

export function AdminOverviewPage() {
  const { subscribe } = useRealtime();
  const { toast } = useToast();
  const [data, setData] = useState<OverviewData | null>(null);
  const [recent, setRecent] = useState<Complaint[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [sweeping, setSweeping] = useState(false);

  const load = (fresh = false) => {
    api<OverviewData>(`/analytics/overview${fresh ? '?fresh=true' : ''}`).then(setData).catch(() => {});
    api<{ complaints: Complaint[] }>('/complaints?limit=8').then((r) => setRecent(r.complaints)).catch(() => {});
  };

  useEffect(() => {
    load();
    api<{ staff: any[] }>('/admin/staff').then((r) => setStaff(r.staff)).catch(() => {});
  }, []);

  useEffect(() => {
    return subscribe((ev) => {
      if (['COMPLAINT_CREATED', 'COMPLAINT_UPDATED', 'COMPLAINT_ESCALATED'].includes(ev.type)) {
        load(true);
      }
    });
  }, [subscribe]);

  const runSweep = async () => {
    setSweeping(true);
    try {
      const res = await api<{ checked: number; escalated: number; markedBreached: number }>('/admin/sla/sweep', { method: 'POST' });
      toast(`SLA sweep complete: ${res.checked} overdue checked, ${res.escalated} newly escalated.`, 'info');
      load(true);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSweeping(false);
    }
  };

  const k = data?.kpis;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-civic-900 tracking-tight">Executive Command Overview</h1>
          <p className="text-xs sm:text-sm text-slate-500">Live analytics powered by Python FastAPI + GIS Ward Engine across 9 Prabhaag Samitis.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => load(true)} className="btn-secondary !py-2 !text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button type="button" disabled={sweeping} onClick={runSweep} className="btn-accent !py-2 !text-xs">
            <Play className="w-3.5 h-3.5" />
            {sweeping ? 'Checking...' : 'Run SLA Sweep'}
          </button>
        </div>
      </div>

      {/* SLA Alert Banner */}
      {k && (k.sla_breached > 0 || k.sla_at_risk > 0) && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-rose-900 font-semibold">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>{k.sla_breached}</strong> active complaint(s) breached SLA · <strong>{k.sla_at_risk}</strong> at risk (&ge;75% elapsed) · <strong>{k.escalated_count}</strong> escalated.
            </span>
          </div>
          <Link to="/admin/sla" className="font-bold text-rose-700 hover:underline inline-flex items-center gap-1">
            Inspect SLA Monitor <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {[
          { label: 'Total Tickets', val: k?.total_complaints ?? '—', sub: `${k?.open_complaints ?? 0} open`, icon: ClipboardList, tone: 'text-civic-800 bg-civic-50' },
          { label: 'Resolved', val: k?.resolved_complaints ?? '—', sub: `${k?.resolution_rate_pct ?? 0}% rate`, icon: CheckCircle2, tone: 'text-emerald-700 bg-emerald-50' },
          { label: 'SLA Compliance', val: k ? `${k.sla_compliance_pct}%` : '—', sub: `${k?.sla_breached ?? 0} breached`, icon: AlertTriangle, tone: 'text-saffron-700 bg-saffron-50' },
          { label: 'Avg Resolution', val: k ? `${k.avg_resolution_hours}h` : '—', sub: 'End-to-end cycle', icon: Clock, tone: 'text-blue-700 bg-blue-50' },
          { label: 'Citizen Rating', val: k ? `${k.avg_rating} / 5` : '—', sub: `${k?.feedback_count ?? 0} ratings`, icon: Star, tone: 'text-amber-600 bg-amber-50' },
          { label: 'Active Tankers', val: k ? `${k.active_tankers}/${k.total_tankers}` : '—', sub: `${k?.setu_active ?? 0} Setu active`, icon: Droplets, tone: 'text-cyan-700 bg-cyan-50' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{card.label}</span>
                <span className={`p-1.5 rounded-lg ${card.tone}`}><Icon className="w-3.5 h-3.5" /></span>
              </div>
              <div className="text-2xl font-extrabold text-civic-900 tabular-nums mt-2">{card.val}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-extrabold text-civic-900">Ward-Wise Complaint Volume & SLA</h2>
            <Link to="/admin/gis" className="text-xs font-semibold text-civic-700 hover:underline">Open GIS Map →</Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.by_ward || []} margin={{ top: 5, right: 10, left: -18, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="resolved" stackId="a" fill="#10B981" name="Resolved" radius={[0, 0, 0, 0]} />
                <Bar dataKey="open" stackId="a" fill="#0F2D52" name="Open" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 card p-5">
          <h2 className="text-sm font-extrabold text-civic-900 mb-4">14-Day Intake vs Resolution Trend</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.daily_trend || []} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#475569' }} interval={2} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="filed" stroke="#D95D16" fill="#FED7AA" fillOpacity={0.5} name="Filed" />
                <Area type="monotone" dataKey="resolved" stroke="#047857" fill="#A7F3D0" fillOpacity={0.5} name="Resolved" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category + Channel + Recent Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 card p-5 space-y-5">
          <div>
            <h2 className="text-sm font-extrabold text-civic-900 mb-3">Complaints by Category</h2>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.by_category || []} layout="vertical" margin={{ top: 0, right: 16, left: 20, bottom: 0 }}>
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="code" tick={{ fontSize: 10, fill: '#334155' }} width={86} />
                  <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                  <Bar dataKey="total" name="Tickets" radius={[0, 4, 4, 0]}>
                    {(data?.by_category || []).map((entry) => (
                      <Cell key={entry.code} fill={entry.color || '#0F2D52'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">Intake Channels</h3>
            <div className="grid grid-cols-4 gap-2 text-center">
              {(data?.by_channel || []).map((c) => (
                <div key={c.channel} className="rounded-lg bg-slate-50 border border-slate-200/70 p-2">
                  <div className="text-lg font-extrabold text-civic-900 tabular-nums">{c.count}</div>
                  <div className="text-[10px] font-bold text-slate-500">{c.channel}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-extrabold text-civic-900">Live Incoming & Recent Complaints</h2>
            <Link to="/admin/complaints" className="text-xs font-semibold text-civic-700 hover:underline">View all →</Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recent.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className="w-full py-2.5 px-2 rounded-lg hover:bg-slate-50 text-left flex items-center justify-between gap-3 transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-civic-800">{c.ticket_no}</span>
                    <PriorityBadge priority={c.priority} />
                    <span className="text-[10px] text-slate-400">{formatRelative(c.created_at)}</span>
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-slate-900 truncate mt-0.5">{c.title}</div>
                  <div className="text-[11px] text-slate-500">{c.ward_name_en} · {c.assigned_field_name || 'Unassigned'}</div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <StatusBadge status={c.status} />
                  <SlaBadge slaDueAt={c.sla_due_at} status={c.status} slaHours={c.sla_hours} showTime={false} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      <ComplaintDrawer complaintId={selectedId} onClose={() => setSelectedId(null)} onUpdated={() => load(true)} staff={staff} />
    </div>
  );
}
