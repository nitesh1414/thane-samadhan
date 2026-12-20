import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Download, QrCode, ScanLine } from 'lucide-react';
import { QrCodeCard } from '../components/QrCodeCard';
import { QrScannerModal } from '../components/QrScannerModal';
import { useToast } from '../contexts/ToastContext';
import { NAGPUR_ASSETS, NAGPUR_OFFICE } from './config';
import { useNagpurData } from './NagpurDataContext';
import { NagpurDemoNotice, NagpurPageHeader } from './NagpurUI';
import { districtByCode } from './utils';

export function NagpurQrPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { complaints } = useNagpurData();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manual, setManual] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(complaints[0]?.ticketNo || 'NAG-2026-00101');
  const samples = NAGPUR_ASSETS.slice(0, 4).map((asset) => ({ label: asset.label, code: asset.code }));

  const handleScan = (raw: string) => {
    const code = raw.trim();
    const asset = NAGPUR_ASSETS.find((item) => item.code.toLowerCase() === code.toLowerCase());
    if (asset) {
      navigate(`/nagpur/report?qr=${encodeURIComponent(asset.code)}`);
      return;
    }
    const ticket = code.replace(/^NAG360:COMPLAINT:/i, '').toUpperCase();
    if (/^NAG-\d{4}-\d+$/i.test(ticket)) {
      navigate(`/nagpur/track/${ticket}`);
      return;
    }
    toast('No matching Nagpur asset or ticket was found for this code.', 'error');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NagpurPageHeader eyebrow="Zero-app intake" title="QR-Based Reporting & Verification" description="Scan a Nagpur demonstration asset tag, open a pre-filled report, or generate a QR receipt for a ticket." actions={<button type="button" onClick={() => setScannerOpen(true)} className="btn-accent !text-xs"><Camera className="w-4 h-4" />Open Camera Scanner</button>} />
      <NagpurDemoNotice />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 card p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4"><ScanLine className="w-5 h-5 text-civic-700" /><h2 className="text-lg font-extrabold text-civic-900">Scan or enter a code</h2></div>
          <form onSubmit={(event) => { event.preventDefault(); if (manual.trim()) { handleScan(manual); setManual(''); } }} className="flex flex-col sm:flex-row gap-2"><input value={manual} onChange={(event) => setManual(event.target.value)} className="input-field flex-1 font-mono text-xs" placeholder="NAG360:ASSET:... or NAG-2026-00101" /><button type="submit" className="btn-primary !text-xs shrink-0">Use Code</button></form>
          <div className="mt-5"><div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-2">Demo asset stickers</div><div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{samples.map((sample) => <button key={sample.code} type="button" onClick={() => handleScan(sample.code)} className="rounded-lg border border-slate-200 p-3 text-left hover:bg-civic-50 hover:border-civic-300 transition"><div className="text-xs font-semibold text-slate-800">{sample.label}</div><div className="text-[10px] font-mono text-slate-400 truncate mt-1">{sample.code}</div></button>)}</div></div>
          <div className="mt-5 rounded-xl bg-civic-50 border border-civic-100 p-4 text-xs text-civic-800 leading-relaxed">A scanned asset opens the report with its district, category, address and coordinates pre-filled. Camera access requires browser permission; manual entry always works.</div>
        </section>

        <section className="lg:col-span-5 card p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4"><QrCode className="w-5 h-5 text-civic-700" /><h2 className="text-lg font-extrabold text-civic-900">Ticket QR receipt</h2></div>
          <label className="block"><span className="label-field">Choose a demonstration ticket</span><select value={selectedTicket} onChange={(event) => setSelectedTicket(event.target.value)} className="input-field font-mono text-xs">{complaints.map((complaint) => <option key={complaint.id} value={complaint.ticketNo}>{complaint.ticketNo} · {complaint.title}</option>)}</select></label>
          <div className="mt-4 flex justify-center"><QrCodeCard payload={`NAG360:COMPLAINT:${selectedTicket}`} title={selectedTicket} subtitle="Nagpur Samadhan 360 · demo" size={176} /></div>
          <p className="text-[11px] text-slate-500 text-center mt-3">Download or print this QR for a demonstration field-verification workflow.</p>
        </section>
      </div>

      <section>
        <div className="flex items-end justify-between gap-3 mb-4"><div><h2 className="text-xl font-extrabold text-civic-900">Nagpur asset directory</h2><p className="text-sm text-slate-600 mt-1">Six illustrative asset tags across the division.</p></div><span className="text-[11px] text-slate-400">Demo data</span></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{NAGPUR_ASSETS.map((asset) => <div key={asset.code} className="card p-4 flex flex-col items-center text-center"><QrCodeCard payload={asset.code} size={112} compact /><div className="mt-3"><div className="text-sm font-bold text-civic-900">{asset.label}</div><div className="text-[11px] text-slate-500 mt-1 flex items-center justify-center gap-1"><MapPinIcon />{districtByCode(asset.districtCode).name} · {asset.address}</div></div><button type="button" onClick={() => handleScan(asset.code)} className="btn-secondary !text-[11px] !py-1.5 mt-3">Report this asset</button></div>)}</div>
      </section>

      <QrScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} onScan={handleScan} title="Scan Nagpur QR Code" samples={samples} description="Point your camera at a Nagpur demonstration asset sticker or complaint receipt. Manual entry is available below." manualPlaceholder="Or paste NAG360:ASSET:... / NAG-2026-..." />
    </div>
  );
}

function MapPinIcon() {
  return <span className="inline-block w-3 h-3 rounded-full border-2 border-saffron-500" aria-hidden="true" />;
}
