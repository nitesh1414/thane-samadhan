import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, ExternalLink, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { NAGPUR_DISTRICTS, NAGPUR_OFFICE } from './config';
import { NagpurDemoNotice, NagpurEmblem, NagpurPageHeader } from './NagpurUI';

export function NagpurProfilePage() {
  const totals = NAGPUR_DISTRICTS.reduce((acc, district) => ({
    subdivisions: acc.subdivisions + district.subdivisions,
    talukas: acc.talukas + district.talukas,
    revenueCircles: acc.revenueCircles + district.revenueCircles,
    talathiSazas: acc.talathiSazas + district.talathiSazas,
    villages: acc.villages + district.villages,
  }), { subdivisions: 0, talukas: 0, revenueCircles: 0, talathiSazas: 0, villages: 0 });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link to="/nagpur" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-civic-800"><ArrowLeft className="w-3.5 h-3.5" />Back to Nagpur Samadhan</Link>
      <NagpurPageHeader eyebrow="Official profile" title="Divisional Commissioner, Nagpur Division" description="Verified office details and the administrative structure of Nagpur Division, Maharashtra." actions={<a href={NAGPUR_OFFICE.website} target="_blank" rel="noreferrer" className="btn-secondary !text-xs">Official website<ExternalLink className="w-3.5 h-3.5" /></a>} />

      <section className="overflow-hidden rounded-2xl bg-civic-950 text-white shadow-elevated">
        <div className="h-1.5 bg-gradient-to-r from-saffron-500 via-white to-emerald-600" />
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
          <div className="md:col-span-4 flex justify-center"><div className="relative w-full max-w-sm"><div className="absolute -inset-3 rounded-2xl bg-saffron-500/20 blur-xl" /><div className="relative h-72 sm:h-80 rounded-2xl border-4 border-white/10 bg-gradient-to-br from-slate-700 to-civic-950 flex flex-col items-center justify-center text-center px-6"><ShieldCheck className="w-12 h-12 text-saffron-300 mb-5" /><div className="text-5xl font-black tracking-tight text-white">VPB</div><div className="mt-4 text-xs font-semibold uppercase tracking-widest text-slate-300">Indian Administrative Service</div><div className="mt-3 text-[11px] leading-relaxed text-slate-400">Approved official portrait can be added here in production.</div></div></div></div>
          <div className="md:col-span-8 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200"><ShieldCheck className="w-3.5 h-3.5" />Indian Administrative Service</div>
            <div><h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Smt. Vijayalakshmi Prasanna Bidari, IAS</h2><p className="text-base sm:text-lg text-slate-200 mt-2">Divisional Commissioner, Nagpur Division</p><p className="text-sm text-slate-400 mt-1">Divisional Commissioner Office, Nagpur · Government of Maharashtra</p></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a href={NAGPUR_OFFICE.phoneHref} className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-3.5 hover:bg-white/10 transition"><span className="p-2 rounded-lg bg-saffron-500/20 text-saffron-300"><Phone className="w-4 h-4" /></span><span><span className="block text-[10px] uppercase tracking-wide text-slate-400">Office landline</span><span className="block text-sm font-semibold mt-0.5">{NAGPUR_OFFICE.phone}</span></span></a>
              <a href={`mailto:${NAGPUR_OFFICE.email}`} className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-3.5 hover:bg-white/10 transition"><span className="p-2 rounded-lg bg-cyan-500/20 text-cyan-300"><Mail className="w-4 h-4" /></span><span className="min-w-0"><span className="block text-[10px] uppercase tracking-wide text-slate-400">Office email</span><span className="block text-xs font-semibold mt-0.5 break-all">{NAGPUR_OFFICE.email}</span></span></a>
            </div>
            <div className="flex items-start gap-2 text-xs text-slate-300"><MapPin className="w-4 h-4 text-saffron-500 shrink-0 mt-0.5" /><span>{NAGPUR_OFFICE.address}</span></div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 card p-6 sm:p-7">
          <div className="flex items-center gap-2 mb-4"><BriefcaseBusiness className="w-5 h-5 text-civic-700" /><h2 className="text-lg font-extrabold text-civic-900">Role & mandate</h2></div>
          <p className="text-sm text-slate-600 leading-relaxed">The Divisional Commissioner is the supervisory authority for Nagpur Division, coordinating administration and developmental activities across the division’s six districts and their local governing bodies.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
            <div className="rounded-xl bg-civic-50 border border-civic-100 p-4"><div className="text-2xl font-extrabold text-civic-900">6</div><div className="text-xs font-semibold text-slate-600 mt-1">Districts</div></div>
            <div className="rounded-xl bg-saffron-50 border border-saffron-100 p-4"><div className="text-2xl font-extrabold text-civic-900">64</div><div className="text-xs font-semibold text-slate-600 mt-1">Talukas</div></div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-4"><div className="text-2xl font-extrabold text-civic-900">8,720</div><div className="text-xs font-semibold text-slate-600 mt-1">Revenue villages</div></div>
          </div>
          <p className="text-[11px] text-slate-400 mt-4">Administrative facts sourced from the official Divisional Commissioner Office website. No personal biography or unverified appointment history is inferred.</p>
        </section>
        <section className="card p-6 sm:p-7">
          <div className="flex items-center gap-2 mb-4"><NagpurEmblem className="w-6 h-6" /><h2 className="text-lg font-extrabold text-civic-900">Official resources</h2></div>
          <div className="space-y-2">
            <a href={NAGPUR_OFFICE.directory} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs font-semibold text-civic-800 hover:bg-civic-50">Official directory<ArrowUpRight className="w-3.5 h-3.5" /></a>
            <a href={NAGPUR_OFFICE.administrativeSetup} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs font-semibold text-civic-800 hover:bg-civic-50">Administrative setup<ArrowUpRight className="w-3.5 h-3.5" /></a>
            <a href={NAGPUR_OFFICE.contact} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs font-semibold text-civic-800 hover:bg-civic-50">Contact office<ArrowUpRight className="w-3.5 h-3.5" /></a>
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100"><p className="text-[11px] text-slate-500 leading-relaxed">The requested fuller name is retained for this workspace. The official directory uses the shorter name shown in the profile note; no unapproved portrait or personal biography is included.</p></div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="p-6 sm:p-7 border-b border-slate-200"><h2 className="text-lg font-extrabold text-civic-900">Administrative setup</h2><p className="text-sm text-slate-600 mt-1">Nagpur Division comprises six districts, each governed by a Collector under the divisional supervisory framework.</p></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs min-w-[760px]"><thead className="bg-slate-50 text-slate-500 uppercase tracking-wide text-[10px]"><tr><th className="px-6 py-3">District</th><th className="px-4 py-3">Sub divisions</th><th className="px-4 py-3">Talukas</th><th className="px-4 py-3">Revenue circles</th><th className="px-4 py-3">Talathi sazas</th><th className="px-6 py-3">Revenue villages</th></tr></thead><tbody className="divide-y divide-slate-100">{NAGPUR_DISTRICTS.map((district) => <tr key={district.code} className="hover:bg-slate-50/70"><td className="px-6 py-3.5 font-bold text-civic-900">{district.name}<span className="ml-2 font-normal text-slate-400 notranslate">{district.nameMr}</span></td><td className="px-4 py-3.5 tabular-nums">{district.subdivisions}</td><td className="px-4 py-3.5 tabular-nums">{district.talukas}</td><td className="px-4 py-3.5 tabular-nums">{district.revenueCircles}</td><td className="px-4 py-3.5 tabular-nums">{district.talathiSazas}</td><td className="px-6 py-3.5 tabular-nums font-semibold">{district.villages.toLocaleString('en-IN')}</td></tr>)}<tr className="bg-civic-50 font-bold text-civic-900"><td className="px-6 py-3.5">Total</td><td className="px-4 py-3.5">{totals.subdivisions}</td><td className="px-4 py-3.5">{totals.talukas}</td><td className="px-4 py-3.5">{totals.revenueCircles}</td><td className="px-4 py-3.5">{totals.talathiSazas}</td><td className="px-6 py-3.5">{totals.villages.toLocaleString('en-IN')}</td></tr></tbody></table></div>
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">Source: <a href={NAGPUR_OFFICE.administrativeSetup} target="_blank" rel="noreferrer" className="text-civic-700 underline">Divisional Commissioner Office Nagpur — Administrative Setup</a></div>
      </section>

      <NagpurDemoNotice />
    </div>
  );
}
