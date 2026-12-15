import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  LocateFixed,
  MapPin,
  QrCode,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { THANE_CENTER, type Category, type Complaint, type Ward } from '@ts360/shared';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslator } from '../../contexts/TranslatorContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../lib/api';
import { CategoryIcon } from '../../components/Badges';
import { ThaneMap } from '../../components/ThaneMap';
import { QrCodeCard } from '../../components/QrCodeCard';
import { QrScannerModal } from '../../components/QrScannerModal';

interface TriageResult {
  suggested_category: string;
  confidence: number;
  suggested_priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  summary: string;
  nearby_duplicates: Array<{ ticket_no: string; title: string; distance_m: number; status: string }>;
}

export function ReportPage() {
  const { activeLang } = useTranslator();
  const { user } = useAuth();
  const { toast } = useToast();
  const [params] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [qrOpen, setQrOpen] = useState(false);

  const [categoryCode, setCategoryCode] = useState(params.get('category') || 'POTHOLE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: THANE_CENTER.lat,
    lng: THANE_CENTER.lng,
  });
  const [detectedWard, setDetectedWard] = useState<{ ward_id: number; code: string; name_en: string; name_mr?: string; name_hi?: string } | null>(null);
  const [qrAssetCode, setQrAssetCode] = useState<string | null>(null);
  const [citizenName, setCitizenName] = useState(user?.full_name || '');
  const [citizenPhone, setCitizenPhone] = useState(user?.phone || '');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [triage, setTriage] = useState<TriageResult | null>(null);
  const [triaging, setTriaging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<Complaint | null>(null);

  useEffect(() => {
    api<{ categories: Category[] }>('/public/categories').then((r) => setCategories(r.categories)).catch(() => {});
    api<{ wards: Ward[] }>('/public/wards').then((r) => setWards(r.wards)).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      if (!citizenName) setCitizenName(user.full_name);
      if (!citizenPhone) setCitizenPhone(user.phone);
    }
  }, [user]);

  const resolveWardFor = async (lat: number, lng: number) => {
    try {
      const r = await api<{ ward: any }>(`/public/wards/resolve?lat=${lat}&lng=${lng}`);
      setDetectedWard(r.ward);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const qrParam = params.get('qr');
    if (qrParam) {
      applyQrCode(qrParam);
    } else {
      resolveWardFor(coords.lat, coords.lng);
    }
  }, []);

  const applyQrCode = async (raw: string) => {
    try {
      const res = await api<{ kind: string; asset?: any }>(`/qr/resolve?code=${encodeURIComponent(raw)}`);
      if (res.kind === 'ASSET' && res.asset) {
        setQrAssetCode(res.asset.qr_code);
        setCategoryCode(res.asset.default_category_code || 'OTHER');
        setAddress(res.asset.address);
        setLandmark(res.asset.label);
        setCoords({ lat: Number(res.asset.lat), lng: Number(res.asset.lng) });
        resolveWardFor(Number(res.asset.lat), Number(res.asset.lng));
        if (!title) setTitle(`Issue at ${res.asset.label}`);
        toast(`Prefilled from QR: ${res.asset.label}`);
      } else {
        toast('This QR code is not a municipal asset sticker.', 'info');
      }
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast('Geolocation is not supported by this browser.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        // Clamp notice if outside Thane demo bbox
        if (lat < 18.9 || lat > 19.6 || lng < 72.7 || lng > 73.4) {
          toast('GPS is outside Thane limits; pin kept in Thane. Click map to adjust.', 'info');
          return;
        }
        setCoords({ lat, lng });
        resolveWardFor(lat, lng);
        toast('GPS coordinates captured.');
      },
      () => toast('Unable to access GPS location. Click directly on the map.', 'error'),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []).slice(0, 4 - files.length);
    const nextFiles = [...files, ...selected].slice(0, 4);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  };

  const removeFile = (idx: number) => {
    const next = files.filter((_, i) => i !== idx);
    setFiles(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const runSmartTriage = async () => {
    if ((title + description).trim().length < 6) {
      toast('Enter a short title or description first.', 'info');
      return;
    }
    setTriaging(true);
    try {
      const res = await api<TriageResult>('/analytics/triage', {
        method: 'POST',
        body: JSON.stringify({ text: `${title} ${description}`, category_code: categoryCode, lat: coords.lat, lng: coords.lng }),
      });
      setTriage(res);
      if (res.suggested_category) setCategoryCode(res.suggested_category);
      if (res.suggested_priority) setPriority(res.suggested_priority);
      toast(`Smart Triage applied: ${res.suggested_category} (${res.suggested_priority})`, 'info');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setTriaging(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('category_code', categoryCode);
      fd.append('title', title);
      fd.append('description', description);
      fd.append('priority', priority);
      fd.append('address', address);
      if (landmark) fd.append('landmark', landmark);
      fd.append('lat', String(coords.lat));
      fd.append('lng', String(coords.lng));
      if (detectedWard?.ward_id) fd.append('ward_id', String(detectedWard.ward_id));
      fd.append('citizen_name', citizenName);
      fd.append('citizen_phone', citizenPhone);
      fd.append('channel', qrAssetCode ? 'QR' : 'WEB');
      if (qrAssetCode) fd.append('qr_asset_code', qrAssetCode);
      fd.append('language', activeLang);
      files.forEach((f) => fd.append('photos', f));

      const res = await api<{ complaint: Complaint }>('/complaints', { method: 'POST', body: fd });
      setReceipt(res.complaint);
      toast(`Registered! Ticket ${res.complaint.ticket_no}`);
    } catch (err: any) {
      toast(err.message || 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="card overflow-hidden">
          <div className="bg-emerald-700 text-white px-6 py-6 text-center">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-emerald-200" />
            <h1 className="text-2xl font-extrabold">Complaint Registered Successfully</h1>
            <p className="text-xs text-emerald-100 mt-1">
              Auto-routed via GIS & WhatsApp confirmation queued to +91 {receipt.citizen_phone}
            </p>
          </div>
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
            <QrCodeCard
              payload={`TS360:COMPLAINT:${receipt.ticket_no}`}
              title={receipt.ticket_no}
              subtitle="Show to field staff for QR verification"
              size={156}
            />
            <div className="flex-1 space-y-2.5 text-sm w-full">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500">Ticket Number</div>
                <div className="font-mono text-xl font-extrabold text-civic-900">{receipt.ticket_no}</div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                  <div className="text-slate-500 text-[10px] font-bold uppercase">Ward</div>
                  <div className="font-semibold text-slate-900">{receipt.ward_name_en}</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                  <div className="text-slate-500 text-[10px] font-bold uppercase">SLA Deadline</div>
                  <div className="font-semibold text-slate-900">{receipt.sla_hours} hours</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                  <div className="text-slate-500 text-[10px] font-bold uppercase">Assigned To</div>
                  <div className="font-semibold text-slate-900">{receipt.assigned_field_name || 'Ward Officer'}</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                  <div className="text-slate-500 text-[10px] font-bold uppercase">Priority</div>
                  <div className="font-semibold text-slate-900">{receipt.priority}</div>
                </div>
              </div>
              <div className="pt-3 flex flex-wrap gap-2">
                <Link to={`/track/${receipt.ticket_no}`} className="btn-primary !text-xs">
                  Track Live Status
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setReceipt(null);
                    setTitle('');
                    setDescription('');
                    setFiles([]);
                    setPreviews([]);
                    setQrAssetCode(null);
                  }}
                  className="btn-secondary !text-xs"
                >
                  File Another Issue
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-900 tracking-tight">Report a Civic Issue</h1>
          <p className="text-sm text-slate-600 mt-1">Pin location or scan a municipal QR asset. Our GIS engine auto-assigns the responsible Thane ward and field staff.</p>
        </div>
        <button type="button" onClick={() => setQrOpen(true)} className="btn-secondary !text-xs self-start">
          <QrCode className="w-4 h-4 text-civic-800" />
          Scan QR to Auto-Fill
        </button>
      </div>

      {qrAssetCode && (
        <div className="mb-5 rounded-xl bg-civic-50 border border-civic-200 px-4 py-3 flex items-center justify-between text-xs text-civic-900">
          <span className="inline-flex items-center gap-2 font-semibold">
            <QrCode className="w-4 h-4 text-saffron-600" />
            Linked to Municipal QR Asset: <code className="font-mono bg-white px-2 py-0.5 rounded border border-civic-200">{qrAssetCode}</code>
          </span>
          <button type="button" onClick={() => setQrAssetCode(null)} className="text-slate-500 hover:text-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Issue Details */}
        <div className="lg:col-span-7 space-y-5">
          <div className="card p-5 space-y-4">
            <label className="label-field">Issue Category</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {categories.map((cat) => {
                const active = categoryCode === cat.code;
                return (
                  <button
                    key={cat.code}
                    type="button"
                    onClick={() => {
                      setCategoryCode(cat.code);
                      setPriority(cat.default_priority);
                    }}
                    className={`rounded-xl border p-3 text-left transition flex items-center gap-2.5 ${
                      active
                        ? 'border-civic-800 bg-civic-50 ring-2 ring-civic-800/15'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0" style={{ backgroundColor: cat.color }}>
                      <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{cat.name_en}</div>
                      <div className="text-[10px] text-slate-500">SLA {cat.sla_hours}h</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card p-5 space-y-4">
            <div>
              <label className="label-field">Issue Title *</label>
              <input
                type="text"
                required
                minLength={4}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deep pothole near Manpada flyover exit"
                className="input-field"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label-field !mb-0">Detailed Description *</label>
                <button
                  type="button"
                  disabled={triaging}
                  onClick={runSmartTriage}
                  className="inline-flex items-center gap-1 rounded-md bg-civic-50 border border-civic-200 px-2.5 py-1 text-[11px] font-bold text-civic-800 hover:bg-civic-100"
                >
                  <Sparkles className="w-3 h-3 text-saffron-600" />
                  {triaging ? 'Analyzing...' : 'Smart AI Triage & Duplicate Check'}
                </button>
              </div>
              <textarea
                rows={4}
                required
                minLength={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue clearly (English, मराठी, or हिंदी supported)..."
                className="input-field"
              />
            </div>

            {triage && (
              <div className="rounded-xl bg-civic-50/80 border border-civic-200 p-3.5 text-xs space-y-2">
                <div className="font-bold text-civic-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-saffron-600" />
                  FastAPI Triage: {triage.summary} ({Math.round(triage.confidence * 100)}% confidence)
                </div>
                {triage.nearby_duplicates.length > 0 && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-amber-900">
                    <div className="font-bold flex items-center gap-1 mb-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Possible similar open complaint nearby:
                    </div>
                    {triage.nearby_duplicates.map((d) => (
                      <Link key={d.ticket_no} to={`/track/${d.ticket_no}`} className="block underline hover:text-amber-700">
                        {d.ticket_no}: {d.title} ({d.distance_m}m away · {d.status})
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-field">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className="input-field">
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical (Safety Hazard)</option>
                </select>
              </div>
              <div>
                <label className="label-field">Nearby Landmark (Optional)</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Opp. R-Mall Gate 2"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="label-field">Photo Evidence (Up to 4 images)</label>
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 cursor-pointer hover:border-civic-500 hover:bg-civic-50/30 transition">
                <Upload className="w-6 h-6 text-civic-700 mb-1.5" />
                <span className="text-xs font-semibold text-slate-700">Click to attach JPEG, PNG, or WebP photos</span>
                <span className="text-[11px] text-slate-400 mt-0.5">Up to 4 images, max 10 MB each</span>
                <input type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
              </label>
              {previews.length > 0 && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {previews.map((src, i) => (
                    <div key={src} className="relative rounded-lg overflow-hidden border border-slate-200 aspect-square">
                      <img src={src} alt="preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="absolute top-1 right-1 rounded-full bg-black/70 text-white p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: GIS Map + Contact */}
        <div className="lg:col-span-5 space-y-5">
          <div className="card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <label className="label-field !mb-0">Location & Auto-Ward Mapping *</label>
              <button type="button" onClick={handleUseGps} className="inline-flex items-center gap-1 rounded-md bg-saffron-50 border border-saffron-200 px-2.5 py-1 text-[11px] font-bold text-saffron-700 hover:bg-saffron-100">
                <LocateFixed className="w-3.5 h-3.5" />
                Use My GPS
              </button>
            </div>

            <ThaneMap
              height="270px"
              wards={wards}
              pickLocation={coords}
              onPickLocation={(lat, lng) => {
                setCoords({ lat, lng });
                resolveWardFor(lat, lng);
              }}
              selectedWardId={detectedWard?.ward_id || null}
            />

            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <MapPin className="w-4 h-4 text-saffron-600 shrink-0" />
                <span className="text-slate-500">Detected Ward:</span>
                <strong className="text-civic-900 truncate">
                  {detectedWard ? detectedWard.name_en : 'Locating...'}
                </strong>
              </div>
              <span className="font-mono text-[10px] text-slate-500 shrink-0 tabular-nums">
                {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </span>
            </div>

            <div>
              <label className="label-field">Street Address / Locality *</label>
              <input
                type="text"
                required
                minLength={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street name, society, or locality in Thane"
                className="input-field"
              />
            </div>
          </div>

          <div className="card p-5 space-y-4">
            <h2 className="label-field !mb-0">Citizen Contact Details</h2>
            <div>
              <label className="text-xs font-semibold text-slate-600">Full Name *</label>
              <input
                type="text"
                required
                minLength={2}
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
                placeholder="Your full name"
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Mobile Number (for OTP/WhatsApp alerts) *</label>
              <input
                type="tel"
                required
                maxLength={10}
                value={citizenPhone}
                onChange={(e) => setCitizenPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile for WhatsApp updates"
                className="input-field mt-1 tabular-nums"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-accent w-full !py-3 !text-sm">
              {submitting ? 'Submitting Complaint...' : 'Submit Complaint'}
            </button>
            <p className="text-[11px] text-slate-500 text-center">
              Your complaint is automatically routed to the responsible Prabhaag Samiti with instant WhatsApp receipt.
            </p>
          </div>
        </div>
      </form>

      <QrScannerModal open={qrOpen} onClose={() => setQrOpen(false)} onScan={applyQrCode} />
    </div>
  );
}
