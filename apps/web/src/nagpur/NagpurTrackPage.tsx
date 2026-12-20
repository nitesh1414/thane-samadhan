import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  MapPin,
  QrCode,
  RotateCcw,
  Search,
  Star,
  UserCheck,
} from 'lucide-react';
import { QrCodeCard } from '../components/QrCodeCard';
import { useToast } from '../contexts/ToastContext';
import { useNagpurData } from './NagpurDataContext';
import { NagpurDemoNotice, NagpurEmptyState, NagpurErrorState, NagpurPageHeader, NagpurPriorityBadge, NagpurStatusBadge } from './NagpurUI';
import { categoryByCode, districtByCode, formatNagpurDate, formatSlaRemaining, slaInfo } from './utils';

export function NagpurTrackPage() {
  const { ticketNo } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { complaints, rateComplaint, reopenComplaint } = useNagpurData();
  const [query, setQuery] = useState(ticketNo || '');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const complaint = complaints.find((item) => item.ticketNo.toLowerCase() === (ticketNo || '').toLowerCase()) || null;

  useEffect(() => {
    setQuery(ticketNo || '');
    if (complaint) {
      setRating(complaint.rating || 5);
      setFeedback(complaint.feedback || '');
    }
  }, [ticketNo, complaint?.id]);

  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const clean = query.trim().toUpperCase();
    if (clean) navigate(`/nagpur/track/${encodeURIComponent(clean)}`);
  };

  if (!ticketNo) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <NagpurPageHeader eyebrow="Citizen tracking" title="Track Complaint Status" description="Look up a Nagpur demonstration ticket to see its assignment, verification, SLA and resolution timeline." />
        <form onSubmit={search} className="card p-4 flex flex-col sm:flex-row gap-3"><div className="relative flex-1"><Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="NAG-2026-00101" className="input-field pl-10 font-mono uppercase" /></div><button type="submit" className="btn-primary sm:px-6">Track Status</button></form>
        <NagpurDemoNotice />
        <section><div className="flex items-center justify-between mb-3"><h2 className="text-sm font-extrabold text-civic-900">Demo tickets</h2><span className="text-[11px] text-slate-400">Select one to explore the full lifecycle</span></div><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">{complaints.slice(0, 6).map((item) => <Link key={item.id} to={`/nagpur/track/${item.ticketNo}`} className="card p-4 hover:border-civic-300 hover:shadow-elevated transition"><div className="flex items-center justify-between gap-2"><span className="font-mono text-xs font-bold text-civic-800">{item.ticketNo}</span><NagpurStatusBadge status={item.status} /></div><div className="text-sm font-semibold text-slate-900 mt-3 line-clamp-2">{item.title}</div><div className="text-[11px] text-slate-500 mt-2">{districtByCode(item.districtCode).name} · {categoryByCode(item.categoryCode).name}</div></Link>)}</div></section>
        {complaints.length === 0 && <NagpurEmptyState title="No demonstration tickets" description="Register a report first to create a trackable ticket." />}
      </div>
    );
  }

  if (!complaint) {
    return <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5"><NagpurPageHeader eyebrow="Citizen tracking" title="Ticket not found" description={`We could not find ${ticketNo} in the Nagpur demonstration workspace.`} /><NagpurErrorState message="Check the ticket number or choose one of the demo tickets below." /><div className="flex flex-wrap gap-2">{complaints.slice(0, 5).map((item) => <Link key={item.id} to={`/nagpur/track/${item.ticketNo}`} className="rounded-md bg-white border border-slate-200 px-3 py-2 font-mono text-xs font-semibold text-civic-800 hover:bg-civic-50">{item.ticketNo}</Link>)}</div><Link to="/nagpur/track" className="btn-secondary !text-xs">Back to ticket search</Link></div>;
  }

  const category = categoryByCode(complaint.categoryCode);
  const district = districtByCode(complaint.districtCode);
  const sla = slaInfo(complaint);
  const canFeedback = ['RESOLVED', 'CLOSED'].includes(complaint.status);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3"><div><Link to="/nagpur/track" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-civic-800 mb-2"><Search className="w-3.5 h-3.5" />Ticket search</Link><NagpurPageHeader eyebrow="Citizen tracking" title={complaint.ticketNo} description={complaint.title} /></div><NagpurStatusBadge status={complaint.status} /></div>
      <NagpurDemoNotice compact />

      <form onSubmit={search} className="card p-4 flex flex-col sm:flex-row gap-3"><div className="relative flex-1"><Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="NAG-2026-00101" className="input-field pl-10 font-mono uppercase" /></div><button type="submit" className="btn-primary sm:px-6">Update Lookup</button></form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          <section className="card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><NagpurPriorityBadge priority={complaint.priority} /><span className="text-[11px] text-slate-500">{complaint.channel} intake</span></div><h2 className="text-lg font-extrabold text-civic-900 mt-2">{complaint.title}</h2><p className="text-sm text-slate-600 mt-2 leading-relaxed">{complaint.description}</p></div><div className={`rounded-lg border px-3 py-2 text-xs font-semibold ${sla.tone === 'rose' ? 'bg-rose-50 text-rose-700 border-rose-200' : sla.tone === 'amber' ? 'bg-amber-50 text-amber-700 border-amber-200' : sla.tone === 'emerald' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-sky-50 text-sky-700 border-sky-200'}`}><Clock className="w-3.5 h-3.5 inline mr-1" />{formatSlaRemaining(complaint)}</div></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"><div className="rounded-lg bg-slate-50 p-3"><div className="text-slate-500">District & category</div><div className="font-semibold text-slate-800 mt-1">{district.name} · {category.name}</div></div><div className="rounded-lg bg-slate-50 p-3"><div className="text-slate-500">Assigned team</div><div className="font-semibold text-slate-800 mt-1 flex items-center gap-1.5"><UserCheck className="w-3.5 h-3.5 text-civic-700" />{complaint.assignedTo}</div></div><div className="rounded-lg bg-slate-50 p-3"><div className="text-slate-500">Address</div><div className="font-semibold text-slate-800 mt-1 flex items-start gap-1.5"><MapPin className="w-3.5 h-3.5 text-saffron-500 shrink-0 mt-0.5" />{complaint.address}</div></div><div className="rounded-lg bg-slate-50 p-3"><div className="text-slate-500">Registered</div><div className="font-semibold text-slate-800 mt-1">{formatNagpurDate(complaint.createdAt)}</div></div></div>
            <div className="flex flex-wrap gap-2">{complaint.qrVerified && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"><QrCode className="w-3 h-3" />QR verified</span>}{complaint.gpsVerified && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"><MapPin className="w-3 h-3" />GPS verified</span>}{complaint.escalationLevel > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2.5 py-1 text-[11px] font-semibold text-orange-700">Escalation L{complaint.escalationLevel}</span>}</div>
          </section>

          {complaint.photos.length > 0 && <section className="card p-5 sm:p-6"><h2 className="text-sm font-extrabold text-civic-900 mb-3">Photo evidence</h2><div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{complaint.photos.map((photo, index) => <figure key={`${photo.name}-${index}`}><img src={photo.dataUrl} alt={photo.name} className="w-full h-32 object-cover rounded-lg border border-slate-200" /><figcaption className="text-[10px] text-slate-500 mt-1 truncate">{photo.stage} · {photo.name}</figcaption></figure>)}</div></section>}

          <section className="card p-5 sm:p-6"><div className="flex items-center justify-between mb-5"><h2 className="text-sm font-extrabold text-civic-900">Resolution timeline</h2><span className="text-[11px] text-slate-400">{complaint.timeline.length} events</span></div><div className="relative space-y-5 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">{[...complaint.timeline].reverse().map((event) => <div key={event.id} className="relative flex gap-3"><div className={`relative z-10 w-8 h-8 rounded-full border-4 border-white flex items-center justify-center shrink-0 ${event.kind === 'FEEDBACK' ? 'bg-amber-100 text-amber-700' : event.kind === 'ESCALATED' ? 'bg-rose-100 text-rose-700' : event.kind === 'VERIFIED' ? 'bg-emerald-100 text-emerald-700' : 'bg-civic-100 text-civic-700'}`}>{event.kind === 'FEEDBACK' ? <Star className="w-3.5 h-3.5" /> : event.kind === 'VERIFIED' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="w-2 h-2 rounded-full bg-current" />}</div><div className="min-w-0 pb-1"><div className="text-xs font-bold text-slate-900">{event.label}</div><div className="text-xs text-slate-600 mt-1 leading-relaxed">{event.detail}</div><div className="text-[10px] text-slate-400 mt-1">{formatNagpurDate(event.at)}</div></div></div>)}</div></section>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <section className="card p-5 text-center"><QrCodeCard payload={`NAG360:COMPLAINT:${complaint.ticketNo}`} title="Demo ticket QR" subtitle="Scan for field verification" size={144} compact /></section>
          {complaint.resolutionNote && <section className="card p-5"><h2 className="text-sm font-extrabold text-civic-900 mb-2">Latest resolution note</h2><p className="text-xs text-slate-600 leading-relaxed">{complaint.resolutionNote}</p></section>}
          {canFeedback ? <section className="card p-5 space-y-4"><div><h2 className="text-sm font-extrabold text-civic-900">Rate this resolution</h2><p className="text-[11px] text-slate-500 mt-1">Your demonstration feedback is saved locally.</p></div><div className="flex items-center gap-1">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" onClick={() => setRating(value)} aria-label={`${value} star rating`} className={value <= rating ? 'text-amber-500' : 'text-slate-300'}><Star className="w-6 h-6 fill-current" /></button>)}</div><textarea value={feedback} onChange={(event) => setFeedback(event.target.value)} className="input-field min-h-20" placeholder="Share a short feedback note" /><button type="button" onClick={() => { rateComplaint(complaint.id, rating, feedback); toast('Thank you for the demonstration feedback.'); }} className="btn-primary w-full !text-xs">Submit Feedback</button>{complaint.rating && <p className="text-[11px] text-emerald-700 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Current demo rating: {complaint.rating}/5</p>}</section> : <section className="card p-5"><h2 className="text-sm font-extrabold text-civic-900 mb-2">Need further action?</h2><p className="text-xs text-slate-500 leading-relaxed mb-3">If the issue is not resolved, reopen this demonstration ticket for supervisory review.</p><textarea value={reopenReason} onChange={(event) => setReopenReason(event.target.value)} className="input-field min-h-20" placeholder="Reason for reopening (optional)" /><button type="button" onClick={() => { reopenComplaint(complaint.id, reopenReason); setReopenReason(''); toast('Demonstration ticket reopened.', 'info'); }} className="btn-secondary w-full mt-3 !text-xs"><RotateCcw className="w-3.5 h-3.5" />Reopen Ticket</button></section>}
        </div>
      </div>
    </div>
  );
}
