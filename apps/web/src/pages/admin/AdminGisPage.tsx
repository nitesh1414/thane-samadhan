import { useEffect, useState } from 'react';
import { Layers, Flame, Droplets, QrCode, Users, AlertTriangle } from 'lucide-react';
import type { Complaint, QrAsset, TankerDelivery, Ward, WaterTanker } from '@ts360/shared';
import { api } from '../../lib/api';
import { useRealtime } from '../../contexts/RealtimeContext';
import { ThaneMap, type Hotspot } from '../../components/ThaneMap';
import { ComplaintDrawer } from '../../components/ComplaintDrawer';

export function AdminGisPage() {
  const { subscribe } = useRealtime();
  const [wards, setWards] = useState<Ward[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [hotspots, setHotspots] = useState<Hotspot[]>([]);
  const [tankers, setTankers] = useState<WaterTanker[]>([]);
  const [deliveries, setDeliveries] = useState<TankerDelivery[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [qrAssets, setQrAssets] = useState<QrAsset[]>([]);
  const [selectedWardId, setSelectedWardId] = useState<number | null>(null);
  const [selectedComplaintId, setSelectedComplaintId] = useState<number | null>(null);

  const [layers, setLayers] = useState({
    wards: true,
    complaints: true,
    breachedOnly: false,
    hotspots: true,
    heat: false,
    tankers: true,
    staff: true,
    qr: false,
  });

  useEffect(() => {
    api<{ wards: Ward[] }>('/public/wards').then((r) => setWards(r.wards));
    api<{ complaints: Complaint[] }>('/complaints?limit=250').then((r) => setComplaints(r.complaints));
    api<{ hotspots: Hotspot[] }>('/analytics/hotspots').then((r) => setHotspots(r.hotspots));
    api<{ tankers: WaterTanker[]; deliveries: TankerDelivery[] }>('/tankers').then((r) => {
      setTankers(r.tankers);
      setDeliveries(r.deliveries);
    });
    api<{ staff: any[] }>('/admin/staff').then((r) => setStaff(r.staff));
    api<{ assets: QrAsset[] }>('/qr/assets').then((r) => setQrAssets(r.assets));
  }, []);

  useEffect(() => {
    return subscribe((ev) => {
      if (ev.type === 'TANKER_LOCATION') {
        setTankers((prev) => prev.map((t) => (t.id === ev.payload.tanker_id ? { ...t, current_lat: ev.payload.lat, current_lng: ev.payload.lng, speed_kmph: ev.payload.speed_kmph } : t)));
      } else if (ev.type === 'STAFF_LOCATION') {
        setStaff((prev) => prev.map((s) => (s.id === ev.payload.user_id ? { ...s, last_lat: ev.payload.lat, last_lng: ev.payload.lng } : s)));
      }
    });
  }, [subscribe]);

  const visibleComplaints = complaints.filter((c) => {
    if (!layers.complaints) return false;
    if (selectedWardId && c.ward_id !== selectedWardId) return false;
    if (layers.breachedOnly && !c.sla_breached) return false;
    return true;
  });

  const toggle = (k: keyof typeof layers) => setLayers((l) => ({ ...l, [k]: !l[k] }));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-civic-900 tracking-tight">GIS Civic Command Map</h1>
          <p className="text-xs sm:text-sm text-slate-500">Spatial telemetry of Thane's 9 Prabhaag Samitis, FastAPI hotspot clusters, live tankers & field units.</p>
        </div>
      </div>

      {/* Layer toggles */}
      <div className="card p-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold text-slate-500 inline-flex items-center gap-1 mr-1"><Layers className="w-3.5 h-3.5" /> Layers:</span>
        {[
          { k: 'wards', label: 'Ward Boundaries' },
          { k: 'complaints', label: `Complaints (${visibleComplaints.length})` },
          { k: 'breachedOnly', label: 'SLA Breached Only', icon: AlertTriangle },
          { k: 'hotspots', label: `Hotspots (${hotspots.length})`, icon: Flame },
          { k: 'heat', label: 'Density Heat' },
          { k: 'tankers', label: 'Water Tankers', icon: Droplets },
          { k: 'staff', label: 'Field Staff GPS', icon: Users },
          { k: 'qr', label: 'QR Assets', icon: QrCode },
        ].map((item) => {
          const active = layers[item.k as keyof typeof layers];
          return (
            <button
              key={item.k}
              type="button"
              onClick={() => toggle(item.k as keyof typeof layers)}
              className={`rounded-full px-3 py-1 font-semibold border transition inline-flex items-center gap-1 ${
                active ? 'bg-civic-800 text-white border-civic-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          );
        })}
        {selectedWardId && (
          <button onClick={() => setSelectedWardId(null)} className="ml-auto text-saffron-700 font-bold hover:underline">
            Clear Ward Filter
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-9 card p-2.5">
          <ThaneMap
            height="580px"
            wards={wards}
            showWards={layers.wards}
            complaints={visibleComplaints}
            hotspots={hotspots}
            showHotspots={layers.hotspots}
            showHeat={layers.heat}
            tankers={layers.tankers ? tankers : []}
            deliveries={layers.tankers ? deliveries : []}
            staff={layers.staff ? staff.filter((s) => s.role === 'FIELD_STAFF') : []}
            qrAssets={layers.qr ? qrAssets : []}
            selectedWardId={selectedWardId}
            onSelectWard={(w) => setSelectedWardId((cur) => (cur === w.id ? null : w.id))}
            onSelectComplaint={(c) => setSelectedComplaintId(c.id)}
          />
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="card p-4 space-y-2.5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-civic-900 flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-saffron-600" />
              Detected Hotspots
            </h2>
            {hotspots.map((h) => (
              <div key={h.id} className="rounded-lg border border-orange-200 bg-orange-50/60 p-2.5 text-xs">
                <div className="flex items-center justify-between font-bold text-orange-900">
                  <span>{h.id} · {h.ward_name}</span>
                  <span className="rounded bg-orange-600 text-white px-1.5 py-0.5 text-[9px]">{h.severity}</span>
                </div>
                <div className="text-[11px] text-orange-800 mt-0.5">
                  {h.count} open ({h.breached_count} breached) · {h.dominant_category}
                </div>
              </div>
            ))}
            {!hotspots.length && <p className="text-xs text-slate-500">No dense open clusters detected.</p>}
          </div>

          <div className="card p-4 space-y-2 max-h-[340px] overflow-y-auto">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-civic-900">Filter by Prabhaag</h2>
            {wards.map((w) => {
              const cnt = complaints.filter((c) => c.ward_id === w.id && !['RESOLVED', 'CLOSED'].includes(c.status)).length;
              const active = selectedWardId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWardId(active ? null : w.id)}
                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                    active ? 'bg-civic-800 text-white font-bold' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span className="truncate">{w.code} · {w.name_en}</span>
                  <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${active ? 'bg-white/20' : 'bg-slate-100'}`}>{cnt}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <ComplaintDrawer
        complaintId={selectedComplaintId}
        onClose={() => setSelectedComplaintId(null)}
        staff={staff}
        onUpdated={() => {
          api<{ complaints: Complaint[] }>('/complaints?limit=250').then((r) => setComplaints(r.complaints)).catch(() => {});
        }}
      />
    </div>
  );
}
