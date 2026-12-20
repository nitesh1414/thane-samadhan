import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  Droplets,
  HeartHandshake,
  MessageCircle,
  Send,
  Truck,
  UserCheck,
} from 'lucide-react';
import { QrCodeCard } from '../components/QrCodeCard';
import { useToast } from '../contexts/ToastContext';
import { NAGPUR_DISTRICTS, NAGPUR_OFFICE, NAGPUR_SCHEMES, NAGPUR_SETU_SERVICES, NAGPUR_TIME_SLOTS } from './config';
import { useNagpurData } from './NagpurDataContext';
import { NagpurDemoNotice, NagpurEmptyState, NagpurPageHeader } from './NagpurUI';
import type { NagpurDistrictCode } from './types';
import { districtByCode, formatNagpurDate } from './utils';
import { todayIsoDate } from '../lib/format';

const inputCls = 'input-field';
const labelCls = 'label-field';

function DistrictSelect({ value, onChange }: { value: NagpurDistrictCode; onChange: (value: NagpurDistrictCode) => void }) {
  return <select value={value} onChange={(event) => onChange(event.target.value as NagpurDistrictCode)} className={inputCls}>{NAGPUR_DISTRICTS.map((district) => <option key={district.code} value={district.code}>{district.name}</option>)}</select>;
}

export function NagpurTankersPage() {
  const { toast } = useToast();
  const { tankerRequests, addTankerRequest, updateTankerStatus } = useNagpurData();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [districtCode, setDistrictCode] = useState<NagpurDistrictCode>('NAG');
  const [quantity, setQuantity] = useState(10000);
  const [neededOn, setNeededOn] = useState(todayIsoDate(1));
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const fleet = [
    { id: 'TNK-NAG-01', district: 'NAG', capacity: '10,000 L', status: 'Available' },
    { id: 'TNK-NAG-02', district: 'WRD', capacity: '6,000 L', status: 'On route' },
    { id: 'TNK-NAG-03', district: 'CHD', capacity: '10,000 L', status: 'Available' },
    { id: 'TNK-NAG-04', district: 'GON', capacity: '5,000 L', status: 'Maintenance' },
  ];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !/^\d{10}$/.test(phone.replace(/\s/g, ''))) {
      toast('Enter a name and a valid 10-digit mobile number.', 'error');
      return;
    }
    const request = addTankerRequest({ name, phone, districtCode, quantity, neededOn });
    toast(`Demonstration tanker request ${request.reference} created.`, 'info');
    setName(''); setPhone('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NagpurPageHeader eyebrow="Civic services" title="Water Tanker Requests" description="Request and follow demonstration water-tanker dispatches across Nagpur Division, including delivery OTP verification." actions={<Link to="/nagpur/report?category=WATER_SUPPLY" className="btn-secondary !text-xs">Report a supply issue</Link>} />
      <NagpurDemoNotice />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 card p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4"><Truck className="w-5 h-5 text-civic-700" /><h2 className="text-lg font-extrabold text-civic-900">Request a tanker</h2></div>
          <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label><span className={labelCls}>Name / society *</span><input value={name} onChange={(event) => setName(event.target.value)} className={inputCls} placeholder="Your name or society" required /></label>
            <label><span className={labelCls}>Mobile number *</span><input value={phone} onChange={(event) => setPhone(event.target.value)} className={`${inputCls} font-mono`} placeholder="10-digit number" required /></label>
            <label><span className={labelCls}>District</span><DistrictSelect value={districtCode} onChange={setDistrictCode} /></label>
            <label><span className={labelCls}>Quantity (litres)</span><input type="number" min={1000} step={1000} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} className={inputCls} /></label>
            <label><span className={labelCls}>Needed on</span><input type="date" min={todayIsoDate()} value={neededOn} onChange={(event) => setNeededOn(event.target.value)} className={inputCls} /></label>
            <div className="flex items-end"><button type="submit" className="btn-accent w-full !py-2.5"><Droplets className="w-4 h-4" />Create Demo Request</button></div>
          </form>
        </section>
        <section className="lg:col-span-5 card p-5 sm:p-6"><div className="flex items-center gap-2 mb-4"><Truck className="w-5 h-5 text-civic-700" /><h2 className="text-lg font-extrabold text-civic-900">Demo fleet</h2></div><div className="space-y-2">{fleet.map((tanker) => <div key={tanker.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3"><div><div className="text-xs font-bold text-civic-900">{tanker.id} · {tanker.district}</div><div className="text-[11px] text-slate-500 mt-0.5">{tanker.capacity}</div></div><span className={`text-[10px] font-bold px-2 py-1 rounded-full ${tanker.status === 'Available' ? 'bg-emerald-50 text-emerald-700' : tanker.status === 'On route' ? 'bg-cyan-50 text-cyan-700' : 'bg-slate-100 text-slate-600'}`}>{tanker.status}</span></div>)}</div><p className="text-[11px] text-slate-400 mt-4">Fleet entries are illustrative and do not represent live vehicle telemetry.</p></section>
      </div>

      <section><div className="flex items-center justify-between mb-4"><h2 className="text-xl font-extrabold text-civic-900">Requests & delivery verification</h2><span className="text-[11px] text-slate-400">{tankerRequests.length} demo records</span></div>{tankerRequests.length === 0 ? <NagpurEmptyState title="No tanker requests" /> : <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">{tankerRequests.map((request) => <div key={request.id} className="card p-5"><div className="flex items-start justify-between gap-3"><div><div className="font-mono text-xs font-bold text-civic-800">{request.reference}</div><div className="text-sm font-semibold text-slate-900 mt-1">{request.name} · {districtByCode(request.districtCode).name}</div><div className="text-[11px] text-slate-500 mt-1">{request.quantity.toLocaleString('en-IN')} L · needed {formatNagpurDate(request.neededOn, false)}</div></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${request.status === 'DELIVERED' ? 'bg-emerald-50 text-emerald-700' : request.status === 'DISPATCHED' ? 'bg-cyan-50 text-cyan-700' : 'bg-amber-50 text-amber-700'}`}>{request.status}</span></div>{request.status === 'REQUESTED' && <button type="button" onClick={() => { updateTankerStatus(request.id, 'DISPATCHED'); toast('Demo tanker marked as dispatched; OTP issued.', 'info'); }} className="btn-secondary !text-xs mt-4">Dispatch Demo Tanker</button>}{(request.status === 'DISPATCHED' || request.status === 'DELIVERED') && <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200 p-3"><div className="text-[11px] font-semibold text-slate-700">Delivery OTP: <span className="font-mono text-base text-civic-900">{request.otp || '—'}</span></div>{request.status === 'DISPATCHED' ? <div className="flex gap-2 mt-2"><input value={otpInputs[request.id] || ''} onChange={(event) => setOtpInputs((current) => ({ ...current, [request.id]: event.target.value }))} className="input-field !py-2 font-mono" placeholder="Enter 4-digit OTP" inputMode="numeric" /><button type="button" onClick={() => { if ((otpInputs[request.id] || '') === request.otp) { updateTankerStatus(request.id, 'DELIVERED'); toast('OTP verified. Delivery marked complete.'); } else toast('OTP does not match the demo delivery code.', 'error'); }} className="btn-primary !py-2 !text-xs shrink-0"><UserCheck className="w-3.5 h-3.5" />Verify</button></div> : <div className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Delivery verified</div>}</div>}</div>)}</div>}</section>
    </div>
  );
}

export function NagpurSetuPage() {
  const { toast } = useToast();
  const { appointments, addAppointment, updateAppointmentStatus } = useNagpurData();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [districtCode, setDistrictCode] = useState<NagpurDistrictCode>('NAG');
  const [service, setService] = useState(NAGPUR_SETU_SERVICES[0]);
  const [date, setDate] = useState(todayIsoDate(1));
  const [slot, setSlot] = useState(NAGPUR_TIME_SLOTS[1]);
  const [receipt, setReceipt] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !/^\d{10}$/.test(phone.replace(/\s/g, ''))) { toast('Enter a name and valid 10-digit mobile number.', 'error'); return; }
    const capacity = appointments.filter((item) => item.districtCode === districtCode && item.date === date && item.slot === slot && item.status !== 'CANCELLED').length;
    if (capacity >= 3) { toast('This demonstration slot is full. Please choose another slot.', 'error'); return; }
    const appointment = addAppointment({ name, phone, districtCode, service, date, slot });
    setReceipt(appointment.reference);
    toast(`Demonstration appointment ${appointment.reference} booked.`, 'info');
    setName(''); setPhone('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NagpurPageHeader eyebrow="Civic services" title="Setu Appointments" description="Book a demonstration certificate appointment in any of the six districts. Slot capacity is enforced locally for up to three bookings." />
      <NagpurDemoNotice />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 card p-5 sm:p-6"><div className="flex items-center gap-2 mb-4"><CalendarCheck className="w-5 h-5 text-civic-700" /><h2 className="text-lg font-extrabold text-civic-900">Book a demonstration slot</h2></div><form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4"><label><span className={labelCls}>Name *</span><input value={name} onChange={(event) => setName(event.target.value)} className={inputCls} required /></label><label><span className={labelCls}>Mobile number *</span><input value={phone} onChange={(event) => setPhone(event.target.value)} className={`${inputCls} font-mono`} required /></label><label><span className={labelCls}>District</span><DistrictSelect value={districtCode} onChange={setDistrictCode} /></label><label><span className={labelCls}>Certificate service</span><select value={service} onChange={(event) => setService(event.target.value)} className={inputCls}>{NAGPUR_SETU_SERVICES.map((item) => <option key={item}>{item}</option>)}</select></label><label><span className={labelCls}>Appointment date</span><input type="date" min={todayIsoDate()} value={date} onChange={(event) => setDate(event.target.value)} className={inputCls} /></label><label><span className={labelCls}>Time slot</span><select value={slot} onChange={(event) => setSlot(event.target.value)} className={inputCls}>{NAGPUR_TIME_SLOTS.map((item) => <option key={item}>{item}</option>)}</select></label><div className="sm:col-span-2"><button type="submit" className="btn-accent w-full !py-2.5"><CalendarCheck className="w-4 h-4" />Book Demo Appointment</button></div></form></section>
        <section className="lg:col-span-5 card p-5 sm:p-6"><h2 className="text-lg font-extrabold text-civic-900 mb-4">Appointment token</h2>{receipt ? <div className="flex justify-center"><QrCodeCard payload={`NAG360:SETU:${receipt}`} title={receipt} subtitle="Demo appointment token" size={170} /></div> : <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-8 text-center"><CalendarCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" /><p className="text-sm font-semibold text-slate-600">Your QR token will appear here</p><p className="text-[11px] text-slate-400 mt-1">Book a slot to generate a demonstration token.</p></div>}<div className="mt-4 text-[11px] text-slate-500 leading-relaxed">Official certificate fees, documents and service availability must be confirmed with the relevant district office.</div></section>
      </div>
      <section><div className="flex items-center justify-between mb-4"><h2 className="text-xl font-extrabold text-civic-900">Demo appointments</h2><span className="text-[11px] text-slate-400">{appointments.length} records</span></div>{appointments.length === 0 ? <NagpurEmptyState title="No appointments" /> : <div className="card overflow-x-auto"><table className="w-full text-left text-xs min-w-[760px]"><thead className="bg-slate-50 text-slate-500 uppercase text-[10px]"><tr><th className="px-5 py-3">Token</th><th className="px-4 py-3">Citizen</th><th className="px-4 py-3">Service</th><th className="px-4 py-3">District</th><th className="px-4 py-3">Date & slot</th><th className="px-5 py-3">Status / actions</th></tr></thead><tbody className="divide-y divide-slate-100">{appointments.map((appointment) => <tr key={appointment.id}><td className="px-5 py-3 font-mono font-bold text-civic-800">{appointment.reference}</td><td className="px-4 py-3">{appointment.name}<div className="text-[10px] text-slate-400 mt-0.5">{appointment.phone}</div></td><td className="px-4 py-3">{appointment.service}</td><td className="px-4 py-3">{districtByCode(appointment.districtCode).name}</td><td className="px-4 py-3">{formatNagpurDate(appointment.date, false)}<div className="text-[10px] text-slate-400">{appointment.slot}</div></td><td className="px-5 py-3"><span className="font-semibold text-slate-700">{appointment.status}</span><div className="flex flex-wrap gap-1 mt-2">{appointment.status === 'BOOKED' && <button type="button" onClick={() => updateAppointmentStatus(appointment.id, 'CHECKED_IN')} className="text-[10px] font-bold text-civic-700 hover:underline">Check in</button>}{appointment.status === 'CHECKED_IN' && <button type="button" onClick={() => updateAppointmentStatus(appointment.id, 'COMPLETED')} className="text-[10px] font-bold text-emerald-700 hover:underline">Complete</button>}{!['CANCELLED', 'COMPLETED'].includes(appointment.status) && <button type="button" onClick={() => updateAppointmentStatus(appointment.id, 'CANCELLED')} className="text-[10px] font-bold text-rose-600 hover:underline">Cancel</button>}</div></td></tr>)}</tbody></table></div>}</section>
    </div>
  );
}

export function NagpurSchemesPage() {
  const { toast } = useToast();
  const { schemeInterests, addSchemeInterest } = useNagpurData();
  const [age, setAge] = useState(30);
  const [gender, setGender] = useState('any');
  const [districtCode, setDistrictCode] = useState<NagpurDistrictCode>('NAG');
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [interestScheme, setInterestScheme] = useState(NAGPUR_SCHEMES[0].code);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const checkEligibility = (scheme: typeof NAGPUR_SCHEMES[number]) => {
    const matches = age >= scheme.ageMin && (scheme.gender === 'any' || gender === scheme.gender);
    setChecked((current) => ({ ...current, [scheme.code]: matches }));
  };
  const registerInterest = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !/^\d{10}$/.test(phone.replace(/\s/g, ''))) { toast('Enter a name and valid 10-digit mobile number.', 'error'); return; }
    addSchemeInterest({ schemeCode: interestScheme, name, phone, districtCode });
    toast('Demonstration scheme interest registered locally.', 'info');
    setName(''); setPhone('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NagpurPageHeader eyebrow="Citizen facilitation" title="Welfare Schemes Directory" description="Explore an illustrative scheme directory, check basic demonstration eligibility, and register interest for district assistance." />
      <NagpurDemoNotice />
      <section className="card p-5 sm:p-6"><div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5"><div><h2 className="text-lg font-extrabold text-civic-900">Eligibility checker</h2><p className="text-xs text-slate-500 mt-1">Illustrative rules only — always verify on the official scheme portal.</p></div><div className="flex flex-wrap gap-2"><label className="text-[11px] font-semibold text-slate-600">Age<input type="number" min={0} max={120} value={age} onChange={(event) => setAge(Number(event.target.value))} className="input-field !py-2 ml-2 w-24" /></label><label className="text-[11px] font-semibold text-slate-600">Gender<select value={gender} onChange={(event) => setGender(event.target.value)} className="input-field !py-2 ml-2"><option value="any">Any</option><option value="female">Female</option><option value="male">Male</option></select></label></div></div><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{NAGPUR_SCHEMES.map((scheme) => <div key={scheme.code} className="rounded-xl border border-slate-200 p-4 flex flex-col"><div className="flex items-start gap-2"><HeartHandshake className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" /><div><h3 className="text-sm font-bold text-civic-900">{scheme.name}</h3><div className="text-[10px] font-bold uppercase tracking-wide text-violet-600 mt-1">{scheme.category}</div></div></div><p className="text-xs text-slate-600 leading-relaxed mt-3 flex-1">{scheme.description}</p>{checked[scheme.code] !== undefined && <div className={`mt-3 rounded-lg px-3 py-2 text-[11px] font-semibold ${checked[scheme.code] ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{checked[scheme.code] ? 'Illustrative match — verify official criteria' : 'Does not match the demo rule'}</div>}<div className="flex flex-wrap gap-2 mt-4"><button type="button" onClick={() => checkEligibility(scheme)} className="btn-secondary !py-1.5 !text-[11px]">Check demo eligibility</button><button type="button" onClick={() => setInterestScheme(scheme.code)} className="text-[11px] font-bold text-civic-700 hover:underline py-1.5">Register interest</button></div></div>)}</div></section>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start"><section className="card p-5 sm:p-6"><h2 className="text-lg font-extrabold text-civic-900 mb-4">Register demonstration interest</h2><form onSubmit={registerInterest} className="space-y-4"><label className="block"><span className={labelCls}>Scheme</span><select value={interestScheme} onChange={(event) => setInterestScheme(event.target.value)} className={inputCls}>{NAGPUR_SCHEMES.map((scheme) => <option key={scheme.code} value={scheme.code}>{scheme.name}</option>)}</select></label><div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><label><span className={labelCls}>Name *</span><input value={name} onChange={(event) => setName(event.target.value)} className={inputCls} required /></label><label><span className={labelCls}>Mobile number *</span><input value={phone} onChange={(event) => setPhone(event.target.value)} className={`${inputCls} font-mono`} required /></label></div><label><span className={labelCls}>District</span><DistrictSelect value={districtCode} onChange={setDistrictCode} /></label><button type="submit" className="btn-accent w-full">Register Interest</button></form></section><section className="card p-5 sm:p-6"><h2 className="text-lg font-extrabold text-civic-900 mb-4">Registered interests</h2>{schemeInterests.length === 0 ? <NagpurEmptyState title="No interests registered" description="Use the form to create a local demonstration record." /> : <div className="space-y-2">{schemeInterests.map((interest) => <div key={interest.id} className="rounded-lg border border-slate-200 p-3"><div className="text-xs font-bold text-civic-900">{NAGPUR_SCHEMES.find((scheme) => scheme.code === interest.schemeCode)?.name}</div><div className="text-[11px] text-slate-500 mt-1">{interest.name} · {districtByCode(interest.districtCode).name} · {formatNagpurDate(interest.createdAt)}</div></div>)}</div>}</section></div>
    </div>
  );
}

interface ChatMessage { id: string; from: 'bot' | 'user'; text: string; at: string; }

export function NagpurWhatsAppPage() {
  const navigate = useNavigate();
  const { complaints } = useNagpurData();
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 'welcome', from: 'bot', text: 'Namaste! This is the Nagpur Samadhan demonstration bot. Send REPORT, STATUS <ticket>, or HELP.', at: new Date().toISOString() }]);
  const [message, setMessage] = useState('');

  const send = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const userMessage: ChatMessage = { id: `user-${Date.now()}`, from: 'user', text: clean, at: new Date().toISOString() };
    let reply = 'I can help with REPORT, STATUS <ticket>, or HELP in this demonstration.';
    if (/^report$/i.test(clean)) reply = 'Opening the Nagpur report form now. You can also use the Report Issue button below.';
    else if (/^status/i.test(clean)) {
      const ticket = clean.replace(/^status\s*/i, '').trim().toUpperCase();
      const complaint = complaints.find((item) => item.ticketNo.toLowerCase() === ticket.toLowerCase());
      reply = complaint ? `${complaint.ticketNo}: ${complaint.status.replaceAll('_', ' ')}. Assigned to ${complaint.assignedTo}.` : `I could not find ${ticket || 'that ticket'} in the demo workspace.`;
    } else if (/^help$/i.test(clean)) reply = 'Commands: REPORT opens a grievance form. STATUS NAG-2026-00101 checks a demo ticket. HELP shows these commands.';
    setMessages((current) => [...current, userMessage, { id: `bot-${Date.now()}-reply`, from: 'bot', text: reply, at: new Date().toISOString() }]);
    setMessage('');
    if (/^report$/i.test(clean)) setTimeout(() => navigate('/nagpur/report'), 500);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NagpurPageHeader eyebrow="Zero-app channel" title="WhatsApp Samadhan Bot" description="A browser-based conversation simulator for the Nagpur demonstration workflow. No message is sent to Meta or a real phone number." actions={<a href={NAGPUR_OFFICE.website} target="_blank" rel="noreferrer" className="btn-secondary !text-xs">Official office website</a>} />
      <NagpurDemoNotice />
      <section className="card overflow-hidden"><div className="bg-emerald-700 text-white px-5 py-4 flex items-center gap-3"><span className="p-2 rounded-full bg-white/15"><MessageCircle className="w-5 h-5" /></span><div><div className="text-sm font-bold">Nagpur Samadhan Bot</div><div className="text-[11px] text-emerald-100">Demo simulator · not connected to WhatsApp Cloud API</div></div></div><div className="h-[420px] overflow-y-auto bg-slate-50 p-4 space-y-3">{messages.map((item) => <div key={item.id} className={`flex ${item.from === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${item.from === 'user' ? 'bg-emerald-600 text-white rounded-br-sm' : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'}`}>{item.text}<div className={`text-[10px] mt-1 ${item.from === 'user' ? 'text-emerald-100' : 'text-slate-400'}`}>{formatNagpurDate(item.at)}</div></div></div>)}</div><div className="p-4 border-t border-slate-200 bg-white"><div className="flex flex-wrap gap-2 mb-3">{['REPORT', 'STATUS NAG-2026-00101', 'HELP'].map((command) => <button key={command} type="button" onClick={() => send(command)} className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100">{command}</button>)}</div><form onSubmit={(event) => { event.preventDefault(); send(message); }} className="flex gap-2"><input value={message} onChange={(event) => setMessage(event.target.value)} className="input-field flex-1" placeholder="Type REPORT, STATUS <ticket>, or HELP" /><button type="submit" className="btn-primary !px-4"><Send className="w-4 h-4" /><span className="hidden sm:inline">Send</span></button></form></div></section>
      <div className="flex flex-wrap gap-2"><Link to="/nagpur/report" className="btn-accent !text-xs">Open Report Form</Link><Link to="/nagpur/track" className="btn-secondary !text-xs">Open Ticket Tracker</Link></div>
    </div>
  );
}
