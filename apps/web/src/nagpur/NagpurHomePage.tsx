import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Droplets,
  FilePlus2,
  HeartHandshake,
  MapPin,
  MessageCircle,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { NAGPUR_CATEGORIES, NAGPUR_DISTRICTS, NAGPUR_OFFICE } from './config';
import { useNagpurData } from './NagpurDataContext';
import { NagpurCategoryIcon, NagpurDemoNotice, NagpurEmblem } from './NagpurUI';
import { districtByCode } from './utils';

export function NagpurHomePage() {
  const navigate = useNavigate();
  const { complaints } = useNagpurData();
  const resolved = complaints.filter((complaint) => ['RESOLVED', 'CLOSED'].includes(complaint.status)).length;
  const open = complaints.length - resolved;
  const resolutionRate = complaints.length ? Math.round((resolved / complaints.length) * 100) : 0;
  const services = [
    { to: '/nagpur/report', icon: FilePlus2, color: 'bg-saffron-50 text-saffron-600', title: 'Report Civic Issue', desc: 'Register a division-wide grievance with district, location and photo evidence.' },
    { to: '/nagpur/track', icon: Search, color: 'bg-blue-50 text-blue-700', title: 'Track Complaint', desc: 'Follow assignment, field verification, SLA status and resolution feedback.' },
    { to: '/nagpur/qr', icon: QrCode, color: 'bg-civic-50 text-civic-800', title: 'QR-Based Reporting', desc: 'Scan a demonstration asset tag or generate a QR receipt for a ticket.' },
    { to: '/nagpur/tankers', icon: Droplets, color: 'bg-cyan-50 text-cyan-700', title: 'Water Tanker Requests', desc: 'Request and follow demonstration tanker dispatches with delivery OTP.' },
    { to: '/nagpur/setu', icon: CalendarCheck, color: 'bg-emerald-50 text-emerald-700', title: 'Setu Appointments', desc: 'Book a demonstration certificate appointment slot in any district.' },
    { to: '/nagpur/schemes', icon: HeartHandshake, color: 'bg-violet-50 text-violet-700', title: 'Welfare Schemes', desc: 'Explore an illustrative scheme directory and register interest.' },
  ];

  return (
    <div>
      <section className="relative overflow-hidden bg-civic-950">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, #2A5C92 0, transparent 38%), radial-gradient(circle at 15% 90%, #0E7490 0, transparent 35%)' }} />
        <div className="absolute right-0 top-0 h-full w-1/2 opacity-10" style={{ backgroundImage: 'linear-gradient(30deg, #fff 12%, transparent 12.5%, transparent 87%, #fff 87.5%, #fff), linear-gradient(150deg, #fff 12%, transparent 12.5%, transparent 87%, #fff 87.5%, #fff)', backgroundSize: '80px 140px' }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 px-3.5 py-1 text-xs font-semibold text-amber-200">
              <MapPin className="w-3.5 h-3.5 text-saffron-500" />Government of Maharashtra · Nagpur Division
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.12] max-w-2xl">Your civic voice.<br /><span className="text-amber-300">One division.</span> Accountable resolution.</h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">A unified demonstration portal connecting citizens, district teams and the Divisional Commissioner across Nagpur, Wardha, Bhandara, Gondia, Chandrapur and Gadchiroli.</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/nagpur/report" className="btn-accent !px-5 !py-3 !text-sm shadow-lg"><FilePlus2 className="w-4 h-4" />Report a Civic Issue</Link>
              <Link to="/nagpur/track" className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 backdrop-blur border border-white/25 px-4 py-3 text-sm font-semibold text-white transition"><Search className="w-4 h-4" />Track a Ticket</Link>
              <Link to="/nagpur/admin" className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10 transition"><ShieldCheck className="w-4 h-4" />Command Center</Link>
            </div>
            <div className="pt-3 max-w-lg">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Quick ticket lookup</div>
              <form onSubmit={(event) => { event.preventDefault(); const input = new FormData(event.currentTarget); const ticket = String(input.get('ticket') || '').trim().toUpperCase(); navigate(ticket ? `/nagpur/track/${encodeURIComponent(ticket)}` : '/nagpur/track'); }} className="flex rounded-xl bg-white p-1.5 shadow-xl">
                <div className="flex-1 flex items-center pl-3"><Search className="w-4 h-4 text-slate-400 shrink-0" /><input name="ticket" placeholder="NAG-2026-00101" className="w-full px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none font-mono" /></div>
                <button type="submit" className="btn-primary !rounded-lg !px-4 !py-2 !text-xs sm:!text-sm shrink-0">Track Status</button>
              </form>
              <div className="mt-2 text-[11px] text-slate-300 flex flex-wrap gap-2"><span>Try a demo ticket:</span>{['NAG-2026-00101', 'NAG-2026-00102', 'NAG-2026-00103'].map((ticket) => <Link key={ticket} to={`/nagpur/track/${ticket}`} className="font-mono underline decoration-white/40 hover:text-amber-300">{ticket}</Link>)}</div>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md">
              <div className="absolute -inset-3 rounded-3xl bg-gradient-to-br from-saffron-500/30 to-cyan-400/20 blur-xl" />
              <div className="relative rounded-2xl border border-white/20 bg-white/95 shadow-elevated overflow-hidden">
                <div className="h-1.5 bg-gradient-to-r from-saffron-500 via-white to-emerald-600" />
                <div className="p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    <NagpurEmblem className="w-24 h-28 sm:w-28 sm:h-32 shrink-0 rounded-xl border-2 border-white shadow-md bg-civic-50" />
                    <div className="min-w-0 pt-1">
                      <div className="inline-flex items-center gap-1 rounded-full bg-civic-50 text-civic-800 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide"><ShieldCheck className="w-3 h-3" />IAS · Divisional Commissioner</div>
                      <h2 className="text-lg font-extrabold text-civic-900 leading-tight mt-2">Smt. Vijayalakshmi<br />Prasanna Bidari, IAS</h2>
                      <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">Divisional Commissioner<br />Nagpur Division</p>
                    </div>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                    <div className="text-[11px] text-slate-500 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-saffron-500" />Civil Lines, Nagpur</div>
                    <Link to="/nagpur/profile" className="inline-flex items-center gap-1 text-xs font-bold text-civic-700 hover:text-saffron-600">Official profile<ArrowRight className="w-3.5 h-3.5" /></Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-7 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Demo Tickets', value: complaints.length, sub: `${open} currently active`, icon: FilePlus2, accent: 'text-civic-700 bg-civic-50' },
            { label: 'Resolved', value: resolved, sub: `${resolutionRate}% resolution rate`, icon: CheckCircle2, accent: 'text-emerald-600 bg-emerald-50' },
            { label: 'Districts Covered', value: '6', sub: 'Division-wide coordination', icon: MapPin, accent: 'text-saffron-600 bg-saffron-50' },
            { label: 'SLA Monitor', value: `${complaints.filter((c) => c.slaBreached).length}`, sub: 'Demo breaches needing review', icon: Clock, accent: 'text-rose-600 bg-rose-50' },
          ].map((item) => { const Icon = item.icon; return <div key={item.label} className="card p-4 sm:p-5 flex items-start justify-between gap-3"><div><div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{item.label}</div><div className="text-2xl sm:text-3xl font-extrabold text-civic-900 tabular-nums mt-1">{item.value}</div><div className="text-[11px] text-slate-500 mt-0.5">{item.sub}</div></div><div className={`p-2 rounded-lg ${item.accent}`}><Icon className="w-5 h-5" /></div></div>; })}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6"><NagpurDemoNotice compact /></div>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
        <div className="flex items-end justify-between gap-4 mb-6"><div><h2 className="text-2xl font-extrabold text-civic-900 tracking-tight">Essential Civic Services</h2><p className="text-sm text-slate-600 mt-1">Unified digital access across all six Nagpur division districts.</p></div><Link to="/nagpur/whatsapp" className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-civic-700 hover:text-saffron-600">Open WhatsApp simulator<MessageCircle className="w-3.5 h-3.5" /></Link></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((service) => { const Icon = service.icon; return <Link key={service.to} to={service.to} className="card p-5 group hover:border-civic-300 hover:shadow-elevated transition flex flex-col justify-between"><div><div className={`w-11 h-11 rounded-xl ${service.color} flex items-center justify-center mb-3.5`}><Icon className="w-5 h-5" /></div><h3 className="text-base font-bold text-civic-900 group-hover:text-saffron-600 transition">{service.title}</h3><p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">{service.desc}</p></div><div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-civic-700 group-hover:translate-x-0.5 transition">Open service<ArrowRight className="w-3.5 h-3.5" /></div></Link>; })}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-14">
        <div className="mb-5 flex items-end justify-between gap-4"><div><h2 className="text-xl font-extrabold text-civic-900 tracking-tight">Quick Report by Category</h2><p className="text-sm text-slate-600 mt-0.5">Choose an issue type to open a pre-filled demonstration report.</p></div><span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500"><Smartphone className="w-3.5 h-3.5" />Mobile-ready workflow</span></div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {NAGPUR_CATEGORIES.map((category) => <Link key={category.code} to={`/nagpur/report?category=${category.code}`} className="card p-3.5 hover:border-saffron-500 hover:bg-saffron-50/30 transition flex items-center gap-3"><div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-white" style={{ backgroundColor: category.color }}><NagpurCategoryIcon category={category} className="w-4 h-4" /></div><div className="min-w-0"><div className="text-xs font-bold text-slate-900 truncate">{category.name}</div><div className="text-[10px] font-semibold text-slate-500 tabular-nums">SLA: {category.slaHours}h</div></div></Link>)}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-14">
        <div className="card p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6"><div><h2 className="text-xl font-extrabold text-civic-900">Nagpur Division at a Glance</h2><p className="text-sm text-slate-600 mt-1">Administrative setup published by the Divisional Commissioner Office.</p></div><Link to="/nagpur/profile" className="inline-flex items-center gap-1 text-xs font-bold text-civic-700 hover:text-saffron-600">View administrative setup<ArrowRight className="w-3.5 h-3.5" /></Link></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {NAGPUR_DISTRICTS.map((district) => { const count = complaints.filter((complaint) => complaint.districtCode === district.code).length; return <Link key={district.code} to={`/nagpur/admin?district=${district.code}`} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 hover:border-civic-300 hover:bg-civic-50/50 transition"><div className="flex items-start justify-between gap-2"><div><div className="font-bold text-civic-900">{district.name}<span className="text-slate-400 font-normal text-xs ml-2 notranslate">{district.nameMr}</span></div><div className="text-[11px] text-slate-500 mt-1">{district.talukas} talukas · {district.villages.toLocaleString('en-IN')} revenue villages</div></div><span className="rounded-full bg-white border border-slate-200 px-2 py-1 text-[10px] font-bold text-civic-700">{count} demo</span></div><div className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-civic-700">Open district view<ArrowRight className="w-3 h-3" /></div></Link>; })}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-14">
        <div className="card p-6 sm:p-8"><h2 className="text-xl font-extrabold text-civic-900 mb-6">How Nagpur Samadhan 360 Works</h2><div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">{[
          { title: '1. Report Anywhere', desc: 'Use the web portal, QR asset tag, WhatsApp simulator or demonstration field workflow.' },
          { title: '2. District Routing', desc: 'Select the district and category to route the demonstration ticket to the right team.' },
          { title: '3. Verified Field Action', desc: 'Record GPS or QR verification and update the resolution timeline.' },
          { title: '4. SLA & Feedback', desc: 'Monitor deadlines, escalate overdue items and rate the resolution.' },
        ].map((step) => <div key={step.title}><div className="w-8 h-8 rounded-lg bg-civic-800 text-white font-extrabold text-sm flex items-center justify-center mb-3">{step.title.charAt(0)}</div><h3 className="text-sm font-bold text-civic-900">{step.title}</h3><p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{step.desc}</p></div>)}</div></div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
        <div className="rounded-2xl bg-gradient-to-r from-civic-900 to-civic-800 text-white p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl"><div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300"><Users className="w-4 h-4" />Division-wide leadership view</div><h2 className="text-xl sm:text-2xl font-extrabold">One command center for six districts</h2><p className="text-xs sm:text-sm text-slate-300 leading-relaxed">Review complaint volume, SLA exposure, district workload and field verification from a single executive workspace.</p></div>
          <div className="flex flex-wrap gap-2.5 shrink-0"><Link to="/nagpur/admin" className="btn-accent !text-xs">Open Command Center</Link><Link to="/nagpur/officer" className="inline-flex items-center gap-1.5 rounded-lg bg-white text-civic-900 px-4 py-2.5 text-xs font-bold hover:bg-slate-100">Officer Workbench</Link><Link to="/nagpur/field" className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10">Field Workbench</Link></div>
        </div>
      </section>
    </div>
  );
}
