import { useEffect, useState } from 'react';
import { Download, MapPin, QrCode, RefreshCw, Search } from 'lucide-react';
import type { Category, Complaint, Ward } from '@ts360/shared';
import { api, downloadWithAuth } from '../../lib/api';
import { formatRelative } from '../../lib/format';
import { useToast } from '../../contexts/ToastContext';
import { ChannelBadge, PriorityBadge, SlaBadge, StatusBadge } from '../../components/Badges';
import { ComplaintDrawer } from '../../components/ComplaintDrawer';

export function AdminComplaintsPage() {
  const { toast } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [total, setTotal] = useState(0);
  const [wards, setWards] = useState<Ward[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState('');
  const [wardId, setWardId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [categoryCode, setCategoryCode] = useState('ALL');
  const [priority, setPriority] = useState('ALL');
  const [channel, setChannel] = useState('ALL');

  const load = () => {
    setLoading(true);
    const qs = new URLSearchParams({ limit: '150' });
    if (q.trim()) qs.set('q', q.trim());
    if (wardId !== 'ALL') qs.set('ward_id', wardId);
    if (status !== 'ALL') qs.set('status', status);
    if (categoryCode !== 'ALL') qs.set('category_code', categoryCode);
    if (priority !== 'ALL') qs.set('priority', priority);
    if (channel !== 'ALL') qs.set('channel', channel);
    api<{ total: number; complaints: Complaint[] }>(`/complaints?${qs}`)
      .then((r) => {
        setComplaints(r.complaints);
        setTotal(r.total);
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api<{ wards: Ward[] }>('/public/wards').then((r) => setWards(r.wards));
    api<{ categories: Category[] }>('/public/categories').then((r) => setCategories(r.categories));
    api<{ staff: any[] }>('/admin/staff').then((r) => setStaff(r.staff));
  }, []);

  useEffect(() => {
    load();
  }, [wardId, status, categoryCode, priority, channel]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-civic-900 tracking-tight">Centralized Complaint Management</h1>
          <p className="text-xs sm:text-sm text-slate-500">Showing {complaints.length} of {total} total tickets. Click any row to assign, verify, or update.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="btn-secondary !py-2 !text-xs"><RefreshCw className="w-3.5 h-3.5" /> Refresh</button>
          <button
            onClick={() => downloadWithAuth('/complaints/export.csv', 'thane-samadhan-complaints.csv').catch(() => toast('Export failed', 'error'))}
            className="btn-primary !py-2 !text-xs"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 grid grid-cols-2 md:grid-cols-7 gap-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="col-span-2 relative"
        >
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ticket, title, address..." className="input-field !py-1.5 pl-8 text-xs" />
        </form>
        <select value={wardId} onChange={(e) => setWardId(e.target.value)} className="input-field !py-1.5 text-xs">
          <option value="ALL">All Wards</option>
          {wards.map((w) => <option key={w.id} value={w.id}>{w.name_en}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field !py-1.5 text-xs">
          <option value="ALL">All Statuses</option>
          <option value="OPEN">All Open</option>
          {['SUBMITTED', 'ASSIGNED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={categoryCode} onChange={(e) => setCategoryCode(e.target.value)} className="input-field !py-1.5 text-xs">
          <option value="ALL">All Categories</option>
          {categories.map((c) => <option key={c.code} value={c.code}>{c.name_en}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="input-field !py-1.5 text-xs">
          <option value="ALL">All Priorities</option>
          {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={channel} onChange={(e) => setChannel(e.target.value)} className="input-field !py-1.5 text-xs">
          <option value="ALL">All Channels</option>
          {['WEB', 'MOBILE', 'QR', 'WHATSAPP', 'HELPLINE'].map((ch) => <option key={ch} value={ch}>{ch}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Ticket / Filed</th>
                <th className="px-4 py-3">Issue & Ward</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">SLA</th>
                <th className="px-4 py-3">Assigned Staff</th>
                <th className="px-4 py-3">Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {complaints.map((c) => (
                <tr key={c.id} onClick={() => setSelectedId(c.id)} className="hover:bg-civic-50/40 cursor-pointer transition">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-mono font-bold text-civic-900">{c.ticket_no}</div>
                    <div className="text-[10px] text-slate-400">{formatRelative(c.created_at)}</div>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <div className="font-semibold text-slate-900 truncate">{c.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{c.ward_name_en} · {c.category_code}</div>
                  </td>
                  <td className="px-4 py-3"><ChannelBadge channel={c.channel} /></td>
                  <td className="px-4 py-3"><PriorityBadge priority={c.priority} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <StatusBadge status={c.status} />
                      {c.escalation_level > 0 && <span className="rounded bg-rose-600 px-1 py-0.5 text-[9px] font-bold text-white">L{c.escalation_level}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3"><SlaBadge slaDueAt={c.sla_due_at} status={c.status} slaHours={c.sla_hours} /></td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">{c.assigned_field_name || <span className="text-amber-700 font-semibold">Unassigned</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      {Boolean(c.gps_verified) && <span title="GPS Verified" className="text-emerald-600"><MapPin className="w-3.5 h-3.5" /></span>}
                      {Boolean(c.qr_verified) && <span title="QR Verified" className="text-emerald-600"><QrCode className="w-3.5 h-3.5" /></span>}
                      {!c.gps_verified && !c.qr_verified && <span className="text-slate-300">—</span>}
                    </div>
                  </td>
                </tr>
              ))}
              {!complaints.length && !loading && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">No complaints match your filter criteria.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ComplaintDrawer complaintId={selectedId} onClose={() => setSelectedId(null)} onUpdated={load} staff={staff} />
    </div>
  );
}
