import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Droplets, MapPin, Navigation, Plus, Truck } from 'lucide-react';
import type { TankerDelivery, Ward, WaterTanker } from '@ts360/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { useRealtime } from '../../contexts/RealtimeContext';
import { useToast } from '../../contexts/ToastContext';
import { ThaneMap } from '../../components/ThaneMap';
import { formatRelative } from '../../lib/format';

export function TankersPage() {
  const { user } = useAuth();
  const { subscribe } = useRealtime();
  const { toast } = useToast();

  const [tankers, setTankers] = useState<WaterTanker[]>([]);
  const [deliveries, setDeliveries] = useState<TankerDelivery[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [showForm, setShowForm] = useState(false);

  const [reqName, setReqName] = useState(user?.full_name || '');
  const [reqPhone, setReqPhone] = useState(user?.phone || '');
  const [society, setSociety] = useState('');
  const [address, setAddress] = useState('');
  const [wardId, setWardId] = useState('9');
  const [liters, setLiters] = useState('10000');
  const [submitting, setSubmitting] = useState(false);
  const [createdDelivery, setCreatedDelivery] = useState<TankerDelivery | null>(null);

  const load = () => {
    api<{ tankers: WaterTanker[]; deliveries: TankerDelivery[] }>('/tankers')
      .then((r) => {
        setTankers(r.tankers);
        setDeliveries(r.deliveries);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
    api<{ wards: Ward[] }>('/public/wards').then((r) => setWards(r.wards)).catch(() => {});
  }, [user]);

  useEffect(() => {
    return subscribe((ev) => {
      if (ev.type === 'TANKER_LOCATION') {
        setTankers((prev) =>
          prev.map((t) =>
            t.id === ev.payload.tanker_id
              ? { ...t, current_lat: ev.payload.lat, current_lng: ev.payload.lng, speed_kmph: ev.payload.speed_kmph, last_gps_at: ev.timestamp }
              : t
          )
        );
        if (ev.payload.request_code) {
          setDeliveries((prev) =>
            prev.map((d) =>
              d.request_code === ev.payload.request_code ? { ...d, eta_minutes: ev.payload.eta_minutes } : d
            )
          );
        }
      } else if (['TANKER_DISPATCHED', 'TANKER_VERIFIED', 'TANKER_REQUESTED'].includes(ev.type)) {
        load();
      }
    });
  }, [subscribe]);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const w = wards.find((x) => String(x.id) === wardId);
      const res = await api<{ delivery: TankerDelivery }>('/tankers/requests', {
        method: 'POST',
        body: JSON.stringify({
          requester_name: reqName,
          requester_phone: reqPhone,
          society_or_area: society,
          address,
          ward_id: Number(wardId),
          dest_lat: w?.center_lat || 19.1875,
          dest_lng: w?.center_lng || 73.0495,
          quantity_liters: Number(liters),
        }),
      });
      setCreatedDelivery(res.delivery);
      setSociety('');
      setAddress('');
      toast(`Tanker request ${res.delivery.request_code} created!`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-900 tracking-tight">Water Tanker Tracking & Verification</h1>
          <p className="text-sm text-slate-600 mt-1">
            Live GPS monitoring of TMC water supply tankers with QR + OTP delivery verification.
          </p>
        </div>
        <button type="button" onClick={() => setShowForm((s) => !s)} className="btn-accent self-start">
          <Plus className="w-4 h-4" />
          Request Water Tanker
        </button>
      </div>

      {createdDelivery && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-emerald-900">
          <div>
            <strong className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Request {createdDelivery.request_code} submitted for {createdDelivery.society_or_area}!
            </strong>
            <div className="text-xs text-emerald-800 mt-0.5">
              Save your 4-digit delivery verification OTP: <span className="font-mono font-extrabold text-sm bg-white px-2 py-0.5 rounded border border-emerald-300">{createdDelivery.delivery_otp}</span> (share only when water is delivered).
            </div>
          </div>
          <button onClick={() => setCreatedDelivery(null)} className="text-xs font-semibold underline">Dismiss</button>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleRequest} className="card p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between border-b border-slate-100 pb-2">
            <h2 className="text-sm font-extrabold text-civic-900">New Municipal Water Tanker Request</h2>
          </div>
          <div>
            <label className="label-field">Requester / Secretary Name *</label>
            <input required value={reqName} onChange={(e) => setReqName(e.target.value)} className="input-field" placeholder="Full name" />
          </div>
          <div>
            <label className="label-field">Mobile Number *</label>
            <input required maxLength={10} value={reqPhone} onChange={(e) => setReqPhone(e.target.value.replace(/\D/g, ''))} className="input-field tabular-nums" placeholder="10-digit mobile" />
          </div>
          <div>
            <label className="label-field">Ward Committee</label>
            <select value={wardId} onChange={(e) => setWardId(e.target.value)} className="input-field">
              {wards.map((w) => (
                <option key={w.id} value={w.id}>{w.name_en}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Society / Locality Name *</label>
            <input required value={society} onChange={(e) => setSociety(e.target.value)} className="input-field" placeholder="e.g. Ganesh Nagar CHS" />
          </div>
          <div>
            <label className="label-field">Delivery Address *</label>
            <input required value={address} onChange={(e) => setAddress(e.target.value)} className="input-field" placeholder="Gate / landmark / street" />
          </div>
          <div>
            <label className="label-field">Quantity</label>
            <select value={liters} onChange={(e) => setLiters(e.target.value)} className="input-field">
              <option value="10000">10,000 Liters</option>
              <option value="12000">12,000 Liters</option>
              <option value="20000">20,000 Liters (2 Trips)</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary !text-xs">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary !text-xs">
              {submitting ? 'Submitting...' : 'Submit Tanker Request'}
            </button>
          </div>
        </form>
      )}

      {/* Live Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 card p-3">
          <ThaneMap height="430px" wards={wards} tankers={tankers} deliveries={deliveries} zoom={12} />
          <div className="mt-2 px-1 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-cyan-700" /> Active Tanker</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-500" /> Idle / Filling</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-cyan-700" /> Live Delivery Route</span>
            <span className="ml-auto text-emerald-700 font-semibold">Live GPS telemetry updates every 12s</span>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-3 max-h-[475px] overflow-y-auto pr-1">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Active & Recent Deliveries</h2>
          {deliveries.map((d) => (
            <div key={d.id} className="card p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-[11px] font-bold text-cyan-800">{d.request_code}</div>
                  <div className="text-sm font-bold text-civic-900">{d.society_or_area}</div>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    d.status === 'VERIFIED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : d.status === 'IN_TRANSIT'
                      ? 'bg-cyan-100 text-cyan-800'
                      : d.status === 'REQUESTED'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {d.status.replace('_', ' ')}
                </span>
              </div>
              <div className="text-xs text-slate-600 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-saffron-600" />
                {d.ward_name_en} · {(d.quantity_liters / 1000).toFixed(0)}k L
              </div>
              {d.vehicle_no && (
                <div className="flex items-center justify-between text-xs bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200/70">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                    <Truck className="w-3.5 h-3.5 text-cyan-700" />
                    {d.vehicle_no}
                  </span>
                  {d.eta_minutes != null && d.status !== 'VERIFIED' && (
                    <span className="inline-flex items-center gap-1 font-bold text-cyan-800 tabular-nums">
                      <Clock className="w-3 h-3" /> ~{d.eta_minutes} min
                    </span>
                  )}
                </div>
              )}
              {d.delivery_otp && d.status !== 'VERIFIED' && (
                <div className="text-[11px] bg-amber-50 border border-amber-200 rounded px-2.5 py-1 text-amber-900">
                  Delivery OTP: <strong className="font-mono tracking-wider">{d.delivery_otp}</strong>
                </div>
              )}
              {Boolean(d.verified_otp) && (
                <div className="text-[11px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified ({d.verified_qr ? 'QR + ' : ''}OTP{d.verified_gps_distance_m != null ? ` · ${d.verified_gps_distance_m}m` : ''})
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Fleet Grid */}
      <div>
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-500 mb-3">TMC Tanker Fleet ({tankers.length})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tankers.map((t) => (
            <div key={t.id} className="card p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${t.status === 'IN_TRANSIT' ? 'bg-cyan-100 text-cyan-800' : 'bg-slate-100 text-slate-600'}`}>
                  <Droplets className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-civic-900 font-mono">{t.vehicle_no}</div>
                  <div className="text-xs text-slate-600">{t.driver_name} · {(t.capacity_liters / 1000).toFixed(0)}k L</div>
                  <div className="text-[10px] text-slate-400">{t.filling_station}</div>
                </div>
              </div>
              <div className="text-right">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${t.status === 'IN_TRANSIT' ? 'bg-cyan-700 text-white' : 'bg-slate-100 text-slate-700'}`}>
                  {t.status}
                </span>
                <div className="text-[10px] text-slate-500 mt-1 inline-flex items-center gap-1 tabular-nums">
                  <Navigation className="w-2.5 h-2.5" /> {t.speed_kmph} km/h
                </div>
                <div className="text-[9px] text-slate-400">{formatRelative(t.last_gps_at)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
