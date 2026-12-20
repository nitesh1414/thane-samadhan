import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  MapPin,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useToast } from '../contexts/ToastContext';
import { NAGPUR_CATEGORIES, NAGPUR_DISTRICTS, NAGPUR_OFFICE, NAGPUR_STAFF } from './config';
import { useNagpurData } from './NagpurDataContext';
import { NagpurDemoNotice, NagpurEmptyState, NagpurPageHeader, NagpurPriorityBadge, NagpurStatusBadge } from './NagpurUI';
import type { NagpurComplaint, NagpurDistrictCode, NagpurStatus } from './types';
import { categoryByCode, downloadCsv, districtByCode, formatNagpurDate, formatSlaRemaining, slaInfo } from './utils';

type AdminSection = 'overview' | 'complaints' | 'gis' | 'sla' | 'officers' | 'services';

const sectionLabels: Record<AdminSection, string> = {
  overview: 'Overview', complaints: 'Complaints', gis: 'GIS Map', sla: 'SLA Monitor', officers: 'Officers', services: 'Services',
};

function AdminTabs({ section }: { section: AdminSection }) {
  const tabs: Array<{ id: AdminSection; to: string }> = [
    { id: 'overview', to: '/nagpur/admin' }, { id: 'complaints', to: '/nagpur/admin/complaints' }, { id: 'gis', to: '/nagpur/admin/gis' },
    { id: 'sla', to: '/nagpur/admin/sla' }, { id: 'officers', to: '/nagpur/admin/officers' }, { id: 'services', to: '/nagpur/admin/services' },
  ];
  return <div className="flex gap-1 overflow-x-auto rounded-xl bg-white border border-slate-200 p-1">{tabs.map((tab) => <Link key={tab.id} to={tab.to} className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${section === tab.id ? 'bg-civic-800 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{sectionLabels[tab.id]}</Link>)}</div>;
}

function KpiCard({ label, value, sub, icon: Icon, tone }: { label: string; value: string | number; sub: string; icon: typeof ClipboardList; tone: string }) {
  return <div className="card p-4"><div className="flex items-center justify-between gap-2"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</span><span className={`p-1.5 rounded-lg ${tone}`}><Icon className="w-3.5 h-3.5" /></span></div><div className="text-2xl font-extrabold text-civic-900 tabular-nums mt-2">{value}</div><div className="text-[11px] text-slate-500 mt-0.5">{sub}</div></div>;
}

function ComplaintTable({ complaints, onSelect, selectedId }: { complaints: NagpurComplaint[]; onSelect: (complaint: NagpurComplaint) => void; selectedId?: string | null }) {
  return <div className="card overflow-x-auto"><table className="w-full text-left text-xs min-w-[900px]"><thead className="bg-slate-50 text-slate-500 uppercase tracking-wide text-[10px]"><tr><th className="px-5 py-3">Ticket / issue</th><th className="px-4 py-3">District</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">SLA</th><th className="px-5 py-3">Assigned to</th></tr></thead><tbody className="divide-y divide-slate-100">{complaints.map((complaint) => <tr key={complaint.id} onClick={() => onSelect(complaint)} className={`cursor-pointer hover:bg-civic-50/50 ${selectedId === complaint.id ? 'bg-civic-50' : ''}`}><td className="px-5 py-3"><div className="font-mono font-bold text-civic-800">{complaint.ticketNo}</div><div className="font-semibold text-slate-900 mt-1 max-w-[260px] truncate">{complaint.title}</div><div className="text-[10px] text-slate-400 mt-0.5">{formatNagpurDate(complaint.createdAt)}</div></td><td className="px-4 py-3">{districtByCode(complaint.districtCode).name}</td><td className="px-4 py-3">{categoryByCode(complaint.categoryCode).name}</td><td className="px-4 py-3"><NagpurPriorityBadge priority={complaint.priority} /></td><td className="px-4 py-3"><NagpurStatusBadge status={complaint.status} /></td><td className="px-4 py-3"><span className={`text-[11px] font-semibold ${slaInfo(complaint).tone === 'rose' ? 'text-rose-700' : slaInfo(complaint).tone === 'amber' ? 'text-amber-700' : 'text-slate-600'}`}>{formatSlaRemaining(complaint)}</span></td><td className="px-5 py-3 text-slate-600">{complaint.assignedTo}</td></tr>)}</tbody></table>{complaints.length === 0 && <div className="p-6"><NagpurEmptyState /></div>}</div>;
}

export function NagpurAdminPage({ section = 'overview' }: { section?: AdminSection }) {
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const { complaints, tankerRequests, appointments, updateComplaint, runSlaSweep, resetDemoData } = useNagpurData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<NagpurStatus>('SUBMITTED');
  const [draftAssigned, setDraftAssigned] = useState('');
  const districtParam = params.get('district') || 'ALL';
  const districtCode = districtParam === 'ALL' ? 'ALL' : districtParam as NagpurDistrictCode;
  const selected = complaints.find((complaint) => complaint.id === selectedId) || null;

  useEffect(() => {
    if (selected) { setDraftStatus(selected.status); setDraftAssigned(selected.assignedTo); }
  }, [selectedId, selected?.updatedAt]);

  const filtered = useMemo(() => complaints.filter((complaint) => {
    const matchesDistrict = districtCode === 'ALL' || complaint.districtCode === districtCode;
    const matchesStatus = statusFilter === 'ALL' || complaint.status === statusFilter;
    const text = `${complaint.ticketNo} ${complaint.title} ${complaint.address} ${complaint.assignedTo}`.toLowerCase();
    return matchesDistrict && matchesStatus && text.includes(search.toLowerCase());
  }), [complaints, districtCode, statusFilter, search]);

  const districtStats = NAGPUR_DISTRICTS.map((district) => {
    const items = complaints.filter((complaint) => complaint.districtCode === district.code);
    return { code: district.code, name: district.name, total: items.length, open: items.filter((item) => !['RESOLVED', 'CLOSED'].includes(item.status)).length, resolved: items.filter((item) => ['RESOLVED', 'CLOSED'].includes(item.status)).length, breached: items.filter((item) => item.slaBreached).length };
  });
  const resolved = complaints.filter((complaint) => ['RESOLVED', 'CLOSED'].includes(complaint.status)).length;
  const open = complaints.length - resolved;
  const breached = complaints.filter((complaint) => complaint.slaBreached && !['RESOLVED', 'CLOSED'].includes(complaint.status)).length;
  const averageRating = complaints.filter((complaint) => complaint.rating).length ? (complaints.reduce((sum, complaint) => sum + (complaint.rating || 0), 0) / complaints.filter((complaint) => complaint.rating).length).toFixed(1) : '—';

  const sweep = () => {
    const count = runSlaSweep();
    toast(count ? `SLA sweep complete: ${count} overdue demo ticket(s) escalated.` : 'SLA sweep complete: no new overdue demo tickets.', 'info');
  };
  const exportRows = () => {
    downloadCsv('nagpur-demo-complaints.csv', filtered.map((complaint) => ({ ticket: complaint.ticketNo, district: districtByCode(complaint.districtCode).name, category: categoryByCode(complaint.categoryCode).name, title: complaint.title, status: complaint.status, priority: complaint.priority, assigned_to: complaint.assignedTo, sla_due_at: complaint.slaDueAt })));
    toast('Filtered demonstration CSV downloaded.', 'info');
  };
  const selectComplaint = (complaint: NagpurComplaint) => { setSelectedId(complaint.id); setDraftStatus(complaint.status); setDraftAssigned(complaint.assignedTo); };
  const saveComplaint = () => {
    if (!selected) return;
    updateComplaint(selected.id, { status: draftStatus, assignedTo: draftAssigned });
    toast(`Demo ticket ${selected.ticketNo} updated.`, 'info');
  };
  const titles: Record<AdminSection, { eyebrow: string; title: string; description: string }> = {
    overview: { eyebrow: 'Executive command', title: 'Divisional Command Overview', description: 'Live demonstration analytics for the Divisional Commissioner and district coordination teams.' },
    complaints: { eyebrow: 'Grievance operations', title: 'Centralized Complaint Queue', description: 'Search, filter, assign and update demonstration grievances across all six districts.' },
    gis: { eyebrow: 'Spatial oversight', title: 'Division GIS Command Map', description: 'District-level complaint distribution and demonstration coordinates. No external map API key is required.' },
    sla: { eyebrow: 'Accountability engine', title: 'SLA & Escalation Monitor', description: 'Review deadlines, run the demonstration sweep and escalate overdue items for supervisory action.' },
    officers: { eyebrow: 'Staff operations', title: 'Officer Performance & Workload', description: 'A demonstration view of district teams and their assigned complaint workload.' },
    services: { eyebrow: 'Service oversight', title: 'Tankers, Setu & Citizen Feedback', description: 'Monitor demonstration service requests and appointments alongside the grievance pipeline.' },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NagpurPageHeader {...titles[section]} actions={<><button type="button" onClick={() => { setSearch(''); setStatusFilter('ALL'); setParams({}); }} className="btn-secondary !py-2 !text-xs"><RefreshCw className="w-3.5 h-3.5" />Clear filters</button><button type="button" onClick={sweep} className="btn-accent !py-2 !text-xs"><Play className="w-3.5 h-3.5" />Run SLA Sweep</button></>} />
      <AdminTabs section={section} />
      <NagpurDemoNotice compact />

      {section === 'overview' && <>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          <KpiCard label="Total Tickets" value={complaints.length} sub={`${open} open`} icon={ClipboardList} tone="text-civic-800 bg-civic-50" />
          <KpiCard label="Resolved" value={resolved} sub={`${complaints.length ? Math.round(resolved / complaints.length * 100) : 0}% rate`} icon={CheckCircle2} tone="text-emerald-700 bg-emerald-50" />
          <KpiCard label="SLA Breaches" value={breached} sub="Need supervisory review" icon={AlertTriangle} tone="text-rose-700 bg-rose-50" />
          <KpiCard label="Avg Rating" value={averageRating} sub="Demo citizen feedback" icon={Star} tone="text-amber-600 bg-amber-50" />
          <KpiCard label="Tankers" value={tankerRequests.length} sub={`${tankerRequests.filter((item) => item.status === 'DELIVERED').length} delivered`} icon={Clock} tone="text-cyan-700 bg-cyan-50" />
          <KpiCard label="Appointments" value={appointments.length} sub={`${appointments.filter((item) => item.status === 'BOOKED').length} booked`} icon={Users} tone="text-violet-700 bg-violet-50" />
        </div>
        {breached > 0 && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"><div className="flex items-center gap-2 text-rose-900 font-semibold"><AlertTriangle className="w-4 h-4 text-rose-600" /><span><strong>{breached}</strong> active demonstration complaint(s) have breached SLA.</span></div><Link to="/nagpur/admin/sla" className="font-bold text-rose-700 hover:underline inline-flex items-center gap-1">Inspect SLA Monitor<ArrowRight className="w-3.5 h-3.5" /></Link></div>}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-7 card p-5"><div className="flex items-center justify-between mb-4"><h2 className="text-sm font-extrabold text-civic-900">District Complaint Volume & SLA</h2><Link to="/nagpur/admin/gis" className="text-xs font-semibold text-civic-700 hover:underline">Open GIS Map →</Link></div><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={districtStats} margin={{ top: 5, right: 10, left: -18, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" /><XAxis dataKey="code" tick={{ fontSize: 11, fill: '#475569' }} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} /><Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} /><Bar dataKey="resolved" stackId="a" fill="#10B981" name="Resolved" radius={[0, 0, 0, 0]} /><Bar dataKey="open" stackId="a" fill="#0F2D52" name="Open" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></section>
          <section className="lg:col-span-5 card p-5"><div className="flex items-center gap-2 mb-4"><BarChart3 className="w-4 h-4 text-civic-700" /><h2 className="text-sm font-extrabold text-civic-900">Category Mix</h2></div><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={NAGPUR_CATEGORIES.map((category) => ({ code: category.code, name: category.name, total: complaints.filter((complaint) => complaint.categoryCode === category.code).length }))} layout="vertical" margin={{ top: 0, right: 16, left: 20, bottom: 0 }}><XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} /><YAxis type="category" dataKey="code" tick={{ fontSize: 10, fill: '#334155' }} width={86} /><Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} /><Bar dataKey="total" name="Tickets" radius={[0, 4, 4, 0]}>{NAGPUR_CATEGORIES.map((category) => <Cell key={category.code} fill={category.color} />)}</Bar></BarChart></ResponsiveContainer></div></section>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section className="lg:col-span-8 card p-5"><div className="flex items-center justify-between mb-3"><h2 className="text-sm font-extrabold text-civic-900">Recent Demonstration Complaints</h2><Link to="/nagpur/admin/complaints" className="text-xs font-semibold text-civic-700 hover:underline">View all →</Link></div><ComplaintTable complaints={complaints.slice(0, 5)} onSelect={selectComplaint} selectedId={selectedId} /></section>
          <section className="lg:col-span-4 card overflow-hidden"><div className="h-1.5 bg-gradient-to-r from-saffron-500 via-white to-emerald-600" /><div className="p-5"><div className="flex items-center gap-3"><div className="w-14 h-16 rounded-lg border border-slate-200 bg-civic-50 flex items-center justify-center text-civic-800 font-black text-lg">VPB</div><div><div className="text-[10px] font-bold uppercase tracking-wide text-saffron-600">Divisional Commissioner</div><div className="text-sm font-extrabold text-civic-900 mt-1">Smt. Vijayalakshmi<br />Prasanna Bidari, IAS</div></div></div><p className="text-xs text-slate-500 leading-relaxed mt-4">Executive view for coordinated, transparent and SLA-driven governance across Nagpur Division.</p><Link to="/nagpur/profile" className="inline-flex items-center gap-1 text-xs font-bold text-civic-700 hover:text-saffron-600 mt-4">View official profile<ArrowRight className="w-3.5 h-3.5" /></Link></div></section>
        </div>
        {selected && <ComplaintEditor selected={selected} draftStatus={draftStatus} setDraftStatus={setDraftStatus} draftAssigned={draftAssigned} setDraftAssigned={setDraftAssigned} onSave={saveComplaint} onClose={() => setSelectedId(null)} />}
      </>}

      {section === 'complaints' && <>
        <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"><label><span className="label-field">Search</span><input value={search} onChange={(event) => setSearch(event.target.value)} className="input-field" placeholder="Ticket, title, address or team" /></label><label><span className="label-field">District</span><select value={districtCode} onChange={(event) => setParams(event.target.value === 'ALL' ? {} : { district: event.target.value })} className="input-field"><option value="ALL">All six districts</option>{NAGPUR_DISTRICTS.map((district) => <option key={district.code} value={district.code}>{district.name}</option>)}</select></label><label><span className="label-field">Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="input-field"><option value="ALL">All statuses</option>{['SUBMITTED', 'ASSIGNED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED', 'REJECTED'].map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label><div className="flex items-end"><button type="button" onClick={exportRows} className="btn-secondary w-full !text-xs"><Download className="w-3.5 h-3.5" />Export Filtered CSV</button></div></div>
        <div className="flex items-center justify-between text-xs text-slate-500"><span>Showing {filtered.length} of {complaints.length} demonstration tickets</span><span>Click a row to edit assignment and status</span></div>
        <ComplaintTable complaints={filtered} onSelect={selectComplaint} selectedId={selectedId} />
        {selected && <ComplaintEditor selected={selected} draftStatus={draftStatus} setDraftStatus={setDraftStatus} draftAssigned={draftAssigned} setDraftAssigned={setDraftAssigned} onSave={saveComplaint} onClose={() => setSelectedId(null)} />}
      </>}

      {section === 'gis' && <>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"><section className="lg:col-span-8 card p-5 sm:p-6"><div className="flex items-center justify-between mb-4"><div><h2 className="text-sm font-extrabold text-civic-900">Nagpur Division district grid</h2><p className="text-[11px] text-slate-500 mt-1">Illustrative layout using district-center coordinates</p></div><span className="text-[10px] font-bold uppercase tracking-wide text-civic-700 bg-civic-50 px-2 py-1">Demo GIS</span></div><div className="relative h-80 rounded-xl overflow-hidden bg-civic-950" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)', backgroundSize: '36px 36px' }}><svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" preserveAspectRatio="none"><path d="M15 25L45 15L80 28L85 65L55 85L20 72Z" fill="none" stroke="#2A5C92" strokeWidth="1" strokeDasharray="3 2" /><path d="M45 15L55 85M15 25L85 65M80 28L20 72" stroke="#2A5C92" strokeWidth=".5" opacity=".5" /></svg>{districtStats.map((stat, index) => { const district = districtByCode(stat.code as NagpurDistrictCode); const x = 12 + ((district.lng - 78.4) / 2.1) * 76; const y = 82 - ((district.lat - 19.7) / 2.0) * 66; return <Link key={stat.code} to={`/nagpur/admin?district=${stat.code}`} className="absolute -translate-x-1/2 -translate-y-1/2 group" style={{ left: `${x}%`, top: `${y}%` }}><span className="block w-5 h-5 rounded-full bg-saffron-500 border-4 border-white/20 shadow-lg group-hover:bg-amber-300 transition" /><span className="block mt-1 rounded bg-white/90 px-2 py-1 text-[10px] font-bold text-civic-900 whitespace-nowrap shadow">{district.name} · {stat.total}</span></Link>; })}</div></section><section className="lg:col-span-4 card p-5"><h2 className="text-sm font-extrabold text-civic-900 mb-4">District layers</h2><div className="space-y-2">{districtStats.map((stat) => <Link key={stat.code} to={`/nagpur/admin?district=${stat.code}`} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-civic-50"><div><div className="text-xs font-bold text-civic-900">{stat.name}</div><div className="text-[10px] text-slate-500 mt-0.5">{stat.open} open · {stat.breached} breached</div></div><ArrowRight className="w-3.5 h-3.5 text-civic-700" /></Link>)}</div><p className="text-[11px] text-slate-400 mt-4 leading-relaxed">For production, replace this schematic with approved GeoJSON boundaries and a configured Google Maps or GIS service.</p></section></div>
      </>}

      {section === 'sla' && <>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><KpiCard label="Open tickets" value={open} sub="Across six districts" icon={ClipboardList} tone="text-civic-800 bg-civic-50" /><KpiCard label="Breached" value={breached} sub="Require escalation" icon={AlertTriangle} tone="text-rose-700 bg-rose-50" /><KpiCard label="Escalated" value={complaints.filter((item) => item.escalationLevel > 0).length} sub="Demo escalation records" icon={ShieldCheck} tone="text-orange-700 bg-orange-50" /></div>
        <section><div className="flex items-center justify-between mb-3"><h2 className="text-lg font-extrabold text-civic-900">Deadline monitor</h2><button type="button" onClick={sweep} className="btn-accent !text-xs"><Play className="w-3.5 h-3.5" />Run 60-second Demo Sweep</button></div><ComplaintTable complaints={[...complaints].sort((a, b) => new Date(a.slaDueAt).getTime() - new Date(b.slaDueAt).getTime())} onSelect={selectComplaint} selectedId={selectedId} /></section>
        {selected && <ComplaintEditor selected={selected} draftStatus={draftStatus} setDraftStatus={setDraftStatus} draftAssigned={draftAssigned} setDraftAssigned={setDraftAssigned} onSave={saveComplaint} onClose={() => setSelectedId(null)} />}
      </>}

      {section === 'officers' && <section className="card overflow-x-auto"><div className="p-5 border-b border-slate-200"><h2 className="text-lg font-extrabold text-civic-900">Demonstration staff directory</h2><p className="text-xs text-slate-500 mt-1">Workload is calculated from the local complaint records. Names are fictional demo staff.</p></div><table className="w-full text-left text-xs min-w-[760px]"><thead className="bg-slate-50 text-slate-500 uppercase text-[10px]"><tr><th className="px-5 py-3">Team member</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">District</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Assigned tickets</th><th className="px-5 py-3">Demo score</th></tr></thead><tbody className="divide-y divide-slate-100">{NAGPUR_STAFF.map((staff, index) => { const assigned = complaints.filter((complaint) => complaint.assignedTo === staff.department || complaint.assignedTo === staff.name).length; const score = 72 + ((index * 7) % 23); return <tr key={staff.id}><td className="px-5 py-3"><div className="font-bold text-civic-900">{staff.name}</div><div className="text-[10px] text-slate-400 mt-0.5">Demo · {staff.phone}</div></td><td className="px-4 py-3">{staff.role}</td><td className="px-4 py-3">{districtByCode(staff.districtCode).name}</td><td className="px-4 py-3">{staff.department}</td><td className="px-4 py-3 font-bold tabular-nums">{assigned}</td><td className="px-5 py-3"><span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2 py-1 font-bold"><Star className="w-3 h-3" />{score}/100</span></td></tr>; })}</tbody></table></section>}

      {section === 'services' && <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start"><section className="card p-5 sm:p-6"><div className="flex items-center justify-between mb-4"><h2 className="text-lg font-extrabold text-civic-900">Tanker requests</h2><Link to="/nagpur/tankers" className="text-xs font-bold text-civic-700">Open service →</Link></div><div className="space-y-2">{tankerRequests.map((request) => <div key={request.id} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-3"><div><div className="font-mono text-xs font-bold text-civic-800">{request.reference}</div><div className="text-[11px] text-slate-500 mt-1">{districtByCode(request.districtCode).name} · {request.quantity.toLocaleString('en-IN')} L</div></div><span className="text-[10px] font-bold text-slate-600">{request.status}</span></div>)}</div></section><section className="card p-5 sm:p-6"><div className="flex items-center justify-between mb-4"><h2 className="text-lg font-extrabold text-civic-900">Setu appointments</h2><Link to="/nagpur/setu" className="text-xs font-bold text-civic-700">Open service →</Link></div><div className="space-y-2">{appointments.map((appointment) => <div key={appointment.id} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between gap-3"><div><div className="font-mono text-xs font-bold text-civic-800">{appointment.reference}</div><div className="text-[11px] text-slate-500 mt-1">{appointment.service} · {formatNagpurDate(appointment.date, false)}</div></div><span className="text-[10px] font-bold text-slate-600">{appointment.status}</span></div>)}</div></section><section className="lg:col-span-2 card p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"><div><h2 className="text-lg font-extrabold text-civic-900">Reset demonstration workspace</h2><p className="text-xs text-slate-500 mt-1">Restore the original sample complaints, tanker requests and appointments. This cannot be undone.</p></div><button type="button" onClick={() => { if (window.confirm('Reset all Nagpur demonstration records?')) { resetDemoData(); toast('Nagpur demo data restored.', 'info'); } }} className="btn-secondary !text-xs shrink-0"><RotateCcw className="w-3.5 h-3.5" />Reset Demo Data</button></section></div>}
    </div>
  );
}

function ComplaintEditor({ selected, draftStatus, setDraftStatus, draftAssigned, setDraftAssigned, onSave, onClose }: { selected: NagpurComplaint; draftStatus: NagpurStatus; setDraftStatus: (status: NagpurStatus) => void; draftAssigned: string; setDraftAssigned: (value: string) => void; onSave: () => void; onClose: () => void }) {
  return <section className="card p-5 sm:p-6 border-civic-300"><div className="flex items-start justify-between gap-3 mb-4"><div><div className="text-[10px] font-bold uppercase tracking-wide text-civic-700">Selected demonstration ticket</div><h2 className="text-lg font-extrabold text-civic-900 mt-1">{selected.ticketNo} · {selected.title}</h2><p className="text-xs text-slate-500 mt-1">{selected.address}</p></div><button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 text-xl leading-none" aria-label="Close editor">×</button></div><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><label><span className="label-field">Status</span><select value={draftStatus} onChange={(event) => setDraftStatus(event.target.value as NagpurStatus)} className="input-field">{['SUBMITTED', 'ASSIGNED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED', 'REJECTED'].map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label><label><span className="label-field">Assigned team</span><input value={draftAssigned} onChange={(event) => setDraftAssigned(event.target.value)} className="input-field" placeholder="Department or team name" /></label></div><div className="flex flex-wrap gap-2 mt-4"><button type="button" onClick={onSave} className="btn-primary !text-xs"><CheckCircle2 className="w-3.5 h-3.5" />Save Demo Updates</button><Link to={`/nagpur/track/${selected.ticketNo}`} className="btn-secondary !text-xs">Open citizen view<ArrowRight className="w-3.5 h-3.5" /></Link></div></section>;
}
