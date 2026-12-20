import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  CloudOff,
  HardHat,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Wifi,
} from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { NAGPUR_DISTRICTS, NAGPUR_STAFF } from './config';
import { useNagpurData } from './NagpurDataContext';
import { NagpurDemoNotice, NagpurEmptyState, NagpurPageHeader, NagpurPriorityBadge, NagpurStatusBadge } from './NagpurUI';
import type { NagpurComplaint, NagpurStatus } from './types';
import { categoryByCode, districtByCode, formatNagpurDate, formatSlaRemaining } from './utils';

interface QueuedAction { id: string; ticketId: string; action: 'GPS' | 'QR' | 'STATUS'; status?: NagpurStatus; }

export function NagpurStaffPage({ mode }: { mode: 'field' | 'officer' }) {
  const { toast } = useToast();
  const { complaints, updateComplaint, verifyComplaint } = useNagpurData();
  const [online, setOnline] = useState(true);
  const [queue, setQueue] = useState<QueuedAction[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [resolutionNote, setResolutionNote] = useState('');
  const selected = complaints.find((complaint) => complaint.id === selectedId) || null;
  const staff = NAGPUR_STAFF.find((member) => member.role === (mode === 'field' ? 'Field Staff' : 'District Coordinator')) || NAGPUR_STAFF[0];

  const filtered = useMemo(() => complaints.filter((complaint) => {
    const districtMatch = districtFilter === 'ALL' || complaint.districtCode === districtFilter;
    const statusMatch = statusFilter === 'ALL' || (statusFilter === 'ACTIVE' ? !['RESOLVED', 'CLOSED'].includes(complaint.status) : complaint.status === statusFilter);
    return districtMatch && statusMatch;
  }), [complaints, districtFilter, statusFilter]);

  const enqueueOrApply = (ticket: NagpurComplaint, action: QueuedAction) => {
    if (!online) {
      setQueue((current) => [...current, { ...action, id: `${ticket.id}-${Date.now()}` }]);
      toast(`Saved ${action.action} action to the offline demo queue.`, 'info');
      return;
    }
    if (action.action === 'STATUS') {
      if (action.status) updateComplaint(ticket.id, { status: action.status, resolutionNote: resolutionNote || undefined });
    } else {
      verifyComplaint(ticket.id, action.action);
    }
    toast(`${action.action} action applied to ${ticket.ticketNo}.`, 'info');
  };

  const syncQueue = () => {
    queue.forEach((action) => {
      if (action.action === 'STATUS') {
        if (action.status) updateComplaint(action.ticketId, { status: action.status });
      } else {
        verifyComplaint(action.ticketId, action.action);
      }
    });
    toast(`Synced ${queue.length} demonstration action(s).`, 'info');
    setQueue([]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NagpurPageHeader eyebrow={mode === 'field' ? 'Field operations' : 'Officer supervision'} title={mode === 'field' ? 'Field Staff Workbench' : 'District Officer Workbench'} description={mode === 'field' ? 'Demonstration task queue for on-site verification, GPS/QR proof and resolution updates.' : 'Demonstration supervision queue for assignment, SLA review and resolution sign-off.'} actions={<div className="flex gap-2"><Link to={mode === 'field' ? '/nagpur/officer' : '/nagpur/field'} className="btn-secondary !text-xs">{mode === 'field' ? <UserCheck className="w-3.5 h-3.5" /> : <HardHat className="w-3.5 h-3.5" />}{mode === 'field' ? 'Switch to Officer' : 'Switch to Field'}</Link><Link to="/nagpur/admin" className="btn-primary !text-xs"><ShieldCheck className="w-3.5 h-3.5" />Command Center</Link></div>} />
      <NagpurDemoNotice />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          <section className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div className="flex items-center gap-2"><span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${online ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{online ? <Wifi className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}{online ? 'Online demo mode' : 'Offline simulation'}</span>{queue.length > 0 && <span className="text-[11px] font-semibold text-slate-500">{queue.length} queued action(s)</span>}</div><div className="flex gap-2"><button type="button" onClick={() => setOnline((value) => !value)} className="btn-secondary !py-2 !text-xs">{online ? <CloudOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}{online ? 'Go Offline' : 'Go Online'}</button>{!online && <button type="button" onClick={syncQueue} className="btn-primary !py-2 !text-xs"><RefreshCw className="w-3.5 h-3.5" />Sync Queue</button>}</div></section>

          <section className="card p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"><label><span className="label-field">District</span><select value={districtFilter} onChange={(event) => setDistrictFilter(event.target.value)} className="input-field"><option value="ALL">All districts</option>{NAGPUR_DISTRICTS.map((district) => <option key={district.code} value={district.code}>{district.name}</option>)}</select></label><label><span className="label-field">Queue</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="input-field"><option value="ACTIVE">Active tasks</option><option value="ALL">All statuses</option>{['SUBMITTED', 'ASSIGNED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'].map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label></section>

          <section><div className="flex items-center justify-between mb-3"><h2 className="text-lg font-extrabold text-civic-900">Assigned demonstration tasks</h2><span className="text-[11px] text-slate-400">{filtered.length} tasks</span></div>{filtered.length === 0 ? <NagpurEmptyState title="No tasks in this queue" /> : <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{filtered.map((complaint) => <button key={complaint.id} type="button" onClick={() => { setSelectedId(complaint.id); setResolutionNote(complaint.resolutionNote || ''); }} className={`card p-4 text-left hover:border-civic-300 hover:shadow-elevated transition ${selectedId === complaint.id ? 'border-civic-400 ring-1 ring-civic-200' : ''}`}><div className="flex items-center justify-between gap-2"><span className="font-mono text-[11px] font-bold text-civic-800">{complaint.ticketNo}</span><NagpurStatusBadge status={complaint.status} /></div><div className="text-sm font-semibold text-slate-900 mt-3 line-clamp-2">{complaint.title}</div><div className="text-[11px] text-slate-500 mt-2">{districtByCode(complaint.districtCode).name} · {categoryByCode(complaint.categoryCode).name}</div><div className="flex items-center justify-between gap-2 mt-3"><NagpurPriorityBadge priority={complaint.priority} /><span className={`text-[10px] font-semibold ${formatSlaRemaining(complaint).includes('breached') ? 'text-rose-600' : 'text-slate-500'}`}>{formatSlaRemaining(complaint)}</span></div></button>)}</div>}</section>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <section className="card p-5"><div className="flex items-center gap-3"><span className={`p-2 rounded-lg ${mode === 'field' ? 'bg-saffron-50 text-saffron-600' : 'bg-cyan-50 text-cyan-700'}`}>{mode === 'field' ? <HardHat className="w-5 h-5" /> : <UserCheck className="w-5 h-5" />}</span><div><div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Demo {mode === 'field' ? 'field staff' : 'officer'}</div><div className="text-sm font-extrabold text-civic-900 mt-0.5">{staff.name}</div><div className="text-[11px] text-slate-500 mt-0.5">{staff.department} · {districtByCode(staff.districtCode).name}</div></div></div><div className="mt-4 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-500 leading-relaxed">This is a role-based demonstration, not an authenticated government session.</div></section>

          {selected ? <section className="card p-5 space-y-4"><div><div className="font-mono text-xs font-bold text-civic-800">{selected.ticketNo}</div><h2 className="text-sm font-extrabold text-civic-900 mt-1">{selected.title}</h2><p className="text-[11px] text-slate-500 mt-1 flex items-start gap-1"><MapPin className="w-3 h-3 shrink-0 mt-0.5" />{selected.address}</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => enqueueOrApply(selected, { id: '', ticketId: selected.id, action: 'GPS' })} className="btn-secondary !py-2 !text-[11px]"><MapPin className="w-3.5 h-3.5" />GPS Verify</button><button type="button" onClick={() => enqueueOrApply(selected, { id: '', ticketId: selected.id, action: 'QR' })} className="btn-secondary !py-2 !text-[11px]"><QrCode className="w-3.5 h-3.5" />QR Verify</button></div><label className="block"><span className="label-field">Update status</span><select value={selected.status} onChange={(event) => enqueueOrApply(selected, { id: '', ticketId: selected.id, action: 'STATUS', status: event.target.value as NagpurStatus })} className="input-field">{['SUBMITTED', 'ASSIGNED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED'].map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label><label className="block"><span className="label-field">Resolution note</span><textarea value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)} className="input-field min-h-20" placeholder="Add a demonstration resolution note" /></label><button type="button" onClick={() => enqueueOrApply(selected, { id: '', ticketId: selected.id, action: 'STATUS', status: selected.status })} className="btn-primary w-full !text-xs"><CheckCircle2 className="w-3.5 h-3.5" />Save Note & Status</button><Link to={`/nagpur/track/${selected.ticketNo}`} className="block text-center text-[11px] font-bold text-civic-700 hover:underline">Open citizen timeline</Link></section> : <section className="card p-6 text-center"><UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" /><p className="text-xs text-slate-500">Select a task to record verification or update its status.</p></section>}

          {queue.length > 0 && <section className="card p-5"><div className="flex items-center justify-between mb-3"><h2 className="text-sm font-extrabold text-civic-900">Offline queue</h2><CloudOff className="w-4 h-4 text-amber-600" /></div><div className="space-y-2">{queue.map((action) => { const complaint = complaints.find((item) => item.id === action.ticketId); return <div key={action.id} className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900"><span className="font-bold">{action.action}</span> · {complaint?.ticketNo || action.ticketId}{action.status ? ` → ${action.status.replaceAll('_', ' ')}` : ''}</div>; })}</div></section>}
        </div>
      </div>
    </div>
  );
}
