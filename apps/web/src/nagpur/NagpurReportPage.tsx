import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Camera,
  FilePlus2,
  LocateFixed,
  MapPin,
  QrCode,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { QrCodeCard } from '../components/QrCodeCard';
import { useToast } from '../contexts/ToastContext';
import { NAGPUR_ASSETS, NAGPUR_CATEGORIES, NAGPUR_DISTRICTS } from './config';
import { useNagpurData, type NewNagpurComplaint } from './NagpurDataContext';
import { NagpurCategoryIcon, NagpurDemoNotice, NagpurPageHeader } from './NagpurUI';
import type { NagpurComplaint, NagpurDistrictCode, NagpurPhoto, NagpurPriority } from './types';
import { categoryByCode, nearestDistrict } from './utils';

function preparePhoto(file: File): Promise<NagpurPhoto> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('The selected file is not a readable image.'));
      image.onload = () => {
        const maxDimension = 900;
        const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Photo processing is not supported by this browser.'));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve({ name: file.name, dataUrl: canvas.toDataURL('image/jpeg', 0.72), stage: 'CITIZEN' });
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function NagpurReportPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { toast } = useToast();
  const { addComplaint } = useNagpurData();
  const [categoryCode, setCategoryCode] = useState(params.get('category') || 'POTHOLE');
  const [districtCode, setDistrictCode] = useState<NagpurDistrictCode>('NAG');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<NagpurPriority>('MEDIUM');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [citizenName, setCitizenName] = useState('');
  const [citizenPhone, setCitizenPhone] = useState('');
  const [coords, setCoords] = useState({ lat: 21.1458, lng: 79.0882 });
  const [qrAssetCode, setQrAssetCode] = useState<string | null>(null);
  const [photos, setPhotos] = useState<NagpurPhoto[]>([]);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<NagpurComplaint | null>(null);
  const [triageMessage, setTriageMessage] = useState('');

  useEffect(() => {
    const qr = params.get('qr');
    if (!qr) return;
    const asset = NAGPUR_ASSETS.find((item) => item.code.toLowerCase() === qr.toLowerCase());
    if (asset) {
      setQrAssetCode(asset.code);
      setCategoryCode(asset.categoryCode);
      setDistrictCode(asset.districtCode);
      setAddress(asset.address);
      setLandmark(asset.label);
      setCoords({ lat: asset.lat, lng: asset.lng });
      setTitle((current) => current || `Issue at ${asset.label}`);
      toast(`Report pre-filled from ${asset.label}.`, 'info');
      return;
    }
    const ticket = qr.replace(/^NAG360:COMPLAINT:/i, '');
    if (/^NAG-\d{4}-\d+$/i.test(ticket)) {
      navigate(`/nagpur/track/${ticket.toUpperCase()}`);
    } else {
      toast('This QR code is not a recognized Nagpur demonstration asset.', 'error');
    }
  }, []);

  const category = categoryByCode(categoryCode);

  const handleFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files || []).slice(0, 4 - photos.length);
    if (!selected.length) return;
    if (selected.some((file) => file.size > 2 * 1024 * 1024 || !file.type.startsWith('image/'))) {
      toast('Choose up to four image files, each smaller than 2 MB.', 'error');
      event.target.value = '';
      return;
    }
    setProcessingPhotos(true);
    try {
      const prepared = await Promise.all(selected.map(preparePhoto));
      setPhotos((current) => [...current, ...prepared].slice(0, 4));
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not process the photo.', 'error');
    } finally {
      setProcessingPhotos(false);
      event.target.value = '';
    }
  };

  const useGps = () => {
    if (!navigator.geolocation) {
      toast('Geolocation is not supported by this browser.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        setCoords({ lat, lng });
        setDistrictCode(nearestDistrict(lat, lng));
        toast('GPS coordinates captured and nearest demonstration district selected.', 'info');
      },
      () => toast('Unable to access GPS. You can enter the district and address manually.', 'error'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const runSmartTriage = () => {
    const text = `${title} ${description}`.toLowerCase();
    let nextCategory = categoryCode;
    let nextPriority: NagpurPriority = priority;
    if (/waterlog|rain|flood|drain/.test(text)) { nextCategory = /drain|manhole/.test(text) ? 'DRAINAGE' : 'WATERLOGGING'; nextPriority = 'HIGH'; }
    else if (/pothole|road|asphalt/.test(text)) { nextCategory = 'POTHOLE'; nextPriority = 'MEDIUM'; }
    else if (/garbage|sanitation|waste|bin/.test(text)) { nextCategory = 'SANITATION'; nextPriority = 'MEDIUM'; }
    else if (/tree|fallen/.test(text)) { nextCategory = 'TREE_FALL'; nextPriority = 'CRITICAL'; }
    else if (/light|electric/.test(text)) { nextCategory = 'STREETLIGHT'; nextPriority = 'MEDIUM'; }
    else if (/water|leak|supply/.test(text)) { nextCategory = 'WATER_SUPPLY'; nextPriority = 'HIGH'; }
    else if (/traffic|signal/.test(text)) { nextCategory = 'TRAFFIC'; nextPriority = 'HIGH'; }
    setCategoryCode(nextCategory);
    setPriority(nextPriority);
    setTriageMessage(`Demonstration triage suggests ${categoryByCode(nextCategory).name} with ${nextPriority.toLowerCase()} priority.`);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !description.trim() || !address.trim() || !citizenName.trim() || !citizenPhone.trim()) {
      toast('Please complete all required fields.', 'error');
      return;
    }
    if (!/^\d{10}$/.test(citizenPhone.replace(/\s/g, ''))) {
      toast('Enter a 10-digit mobile number for the demonstration receipt.', 'error');
      return;
    }
    setSubmitting(true);
    const input: NewNagpurComplaint = {
      categoryCode,
      districtCode,
      title,
      description,
      address,
      landmark,
      lat: coords.lat,
      lng: coords.lng,
      citizenName,
      citizenPhone,
      priority,
      photos,
      channel: qrAssetCode ? 'QR' : 'WEB',
      qrAssetCode: qrAssetCode || undefined,
    };
    const complaint = addComplaint(input);
    setReceipt(complaint);
    toast(`Demonstration ticket ${complaint.ticketNo} registered.`);
    setSubmitting(false);
  };

  if (receipt) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="card overflow-hidden">
          <div className="bg-emerald-700 text-white px-6 py-7 text-center"><CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-emerald-200" /><h1 className="text-2xl font-extrabold">Demonstration Complaint Registered</h1><p className="text-xs text-emerald-100 mt-1">Your ticket is saved in this browser’s Nagpur demo workspace.</p></div>
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
            <QrCodeCard payload={`NAG360:COMPLAINT:${receipt.ticketNo}`} title={receipt.ticketNo} subtitle="Demo receipt · show to field staff" size={156} />
            <div className="flex-1 space-y-3 text-sm w-full"><div><div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Ticket number</div><div className="font-mono text-lg font-extrabold text-civic-900 mt-1">{receipt.ticketNo}</div></div><div className="grid grid-cols-2 gap-3 text-xs"><div><span className="text-slate-500">District</span><div className="font-semibold text-slate-800 mt-0.5">{receipt.districtCode}</div></div><div><span className="text-slate-500">SLA target</span><div className="font-semibold text-slate-800 mt-0.5">{receipt.slaHours} hours</div></div></div><div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">Keep this ticket number to track assignment, verification and resolution.</div><div className="flex flex-wrap gap-2"><Link to={`/nagpur/track/${receipt.ticketNo}`} className="btn-primary !text-xs">Track this ticket</Link><Link to="/nagpur/report" className="btn-secondary !text-xs">Report another</Link></div></div>
          </div>
        </div>
        <div className="mt-5"><NagpurDemoNotice compact /></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <NagpurPageHeader eyebrow="Citizen intake" title="Report a Civic Issue" description="Register a demonstration grievance for one of Nagpur Division’s six districts. Required fields are marked with *." actions={<Link to="/nagpur/qr" className="btn-secondary !text-xs"><QrCode className="w-4 h-4" />Scan an asset QR</Link>} />
      <NagpurDemoNotice />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 card p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label><span className="label-field">Issue category *</span><select value={categoryCode} onChange={(event) => setCategoryCode(event.target.value)} className="input-field">{NAGPUR_CATEGORIES.map((item) => <option key={item.code} value={item.code}>{item.name} · {item.slaHours}h SLA</option>)}</select></label>
            <label><span className="label-field">District *</span><select value={districtCode} onChange={(event) => setDistrictCode(event.target.value as NagpurDistrictCode)} className="input-field">{NAGPUR_DISTRICTS.map((district) => <option key={district.code} value={district.code}>{district.name}</option>)}</select></label>
          </div>
          <label className="block"><span className="label-field">Issue title *</span><input value={title} onChange={(event) => setTitle(event.target.value)} className="input-field" placeholder="e.g. Deep pothole near the main junction" required /></label>
          <label className="block"><span className="label-field">Description *</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} className="input-field min-h-28" placeholder="Describe the issue, its impact and any safety risk" required /></label>
          <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={runSmartTriage} className="btn-secondary !py-2 !text-xs"><Sparkles className="w-3.5 h-3.5" />Smart triage (demo)</button>{triageMessage && <span className="text-[11px] text-civic-700">{triageMessage}</span>}</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label><span className="label-field">Priority</span><select value={priority} onChange={(event) => setPriority(event.target.value as NagpurPriority)} className="input-field"><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option></select></label>
            <label><span className="label-field">Landmark (optional)</span><input value={landmark} onChange={(event) => setLandmark(event.target.value)} className="input-field" placeholder="Near a school, market or landmark" /></label>
          </div>
          <label className="block"><span className="label-field">Address / location *</span><input value={address} onChange={(event) => setAddress(event.target.value)} className="input-field" placeholder="Street, area and district" required /></label>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><div className="text-xs font-bold text-civic-900 flex items-center gap-1.5"><MapPin className="w-4 h-4 text-saffron-500" />Location coordinates</div><div className="font-mono text-[11px] text-slate-500 mt-1">{coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}</div></div><button type="button" onClick={useGps} className="btn-secondary !py-2 !text-xs shrink-0"><LocateFixed className="w-3.5 h-3.5" />Use my GPS</button></div>
            <p className="text-[11px] text-slate-400 mt-2">GPS is optional. The nearest district is selected as a demonstration aid; confirm the address before submitting.</p>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3 mb-2"><span className="label-field !mb-0">Photo evidence (optional)</span><span className="text-[11px] text-slate-400">{photos.length}/4 · max 2 MB each</span></div>
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center cursor-pointer hover:border-civic-400 hover:bg-civic-50/40 transition"><Upload className="w-7 h-7 text-civic-700 mb-2" /><span className="text-xs font-semibold text-civic-800">{processingPhotos ? 'Processing photos…' : 'Choose photos'}</span><span className="text-[11px] text-slate-500 mt-1">JPG, PNG or WebP · resized for demo storage</span><input type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} disabled={processingPhotos || photos.length >= 4} /></label>
            {photos.length > 0 && <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">{photos.map((photo, index) => <div key={`${photo.name}-${index}`} className="relative group"><img src={photo.dataUrl} alt={photo.name} className="w-full h-24 object-cover rounded-lg border border-slate-200" /><button type="button" onClick={() => setPhotos((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="absolute top-1 right-1 rounded-full bg-civic-950/70 text-white p-1 opacity-0 group-hover:opacity-100 transition" aria-label={`Remove ${photo.name}`}><X className="w-3 h-3" /></button></div>)}</div>}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="card p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-4"><FilePlus2 className="w-5 h-5 text-civic-700" /><h2 className="text-sm font-extrabold text-civic-900">Citizen details</h2></div>
            <div className="space-y-4"><label className="block"><span className="label-field">Full name *</span><input value={citizenName} onChange={(event) => setCitizenName(event.target.value)} className="input-field" placeholder="Your name" required /></label><label className="block"><span className="label-field">Mobile number *</span><input value={citizenPhone} onChange={(event) => setCitizenPhone(event.target.value)} className="input-field font-mono" placeholder="10-digit mobile number" inputMode="numeric" required /></label></div>
            <div className="mt-5 rounded-lg bg-civic-50 border border-civic-100 p-3 text-[11px] text-civic-800 leading-relaxed">This prototype stores the report locally. Do not enter sensitive personal information; use dummy details for demonstration.</div>
          </div>
          <div className="card p-5 sm:p-6"><div className="flex items-center gap-2 mb-3"><NagpurCategoryIcon category={category} className="w-5 h-5 text-civic-700" /><h2 className="text-sm font-extrabold text-civic-900">Routing summary</h2></div><dl className="space-y-2.5 text-xs"><div className="flex justify-between gap-3"><dt className="text-slate-500">Category</dt><dd className="font-semibold text-slate-800 text-right">{category.name}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">District</dt><dd className="font-semibold text-slate-800">{NAGPUR_DISTRICTS.find((district) => district.code === districtCode)?.name}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">SLA target</dt><dd className="font-semibold text-slate-800">{category.slaHours} hours</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">Channel</dt><dd className="font-semibold text-slate-800">{qrAssetCode ? 'QR asset' : 'Web portal'}</dd></div></dl><button type="submit" disabled={submitting || processingPhotos} className="btn-accent w-full mt-5 !py-3">{submitting ? 'Registering…' : 'Register Demonstration Ticket'}<FilePlus2 className="w-4 h-4" /></button></div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-[11px] text-amber-900 leading-relaxed"><Camera className="w-4 h-4 mb-2 text-amber-600" />Photo metadata is resized and stored only in this browser. Connect an approved government upload service before production use.</div>
        </div>
      </form>
    </div>
  );
}
