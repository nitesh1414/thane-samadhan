import { useEffect, useState } from 'react';
import { CheckCircle2, Pause, Play, Send } from 'lucide-react';
import type { TankerDelivery, Ward, WaterTanker } from '@ts360/shared';
import { api } from '../../lib/api';
import { useToast } from '../../contexts/ToastContext';
import { ThaneMap } from '../../components/ThaneMap';

export function AdminTankersPage() {
  const { toast } = useToast();
  const [tankers, setTankers] = useState<WaterTanker[]>([]);
  const [deliveries, setDeliveries] = useState<TankerDelivery[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [sim, setSim] = useState(true);
  const [pickTanker, setPickTanker] = useState<Record<number, string>>({});

  const load = () => {
    api<{ tankers: WaterTanker[]; deliveries: TankerDelivery[]; simulationEnabled: boolean }>('/tankers').then((r) => {
      setTankers(r.tankers);
      setDeliveries(r.deliveries);
      setSim(r.simulationEnabled);
    });
  };

  useEffect(() => {
    load();
    api<{ wards: Ward[] }>('/public/wards').then((r) => setWards(r.wards));
  }, []);

  const toggleSim = async () => {
    const res = await api<{ simulationEnabled: boolean }>('/tankers/simulation', {
      method: 'POST',
      body: JSON.stringify({ enabled: !sim }),
    });
    setSim(res.simulationEnabled);
    toast(res.simulationEnabled ? 'Live GPS telemetry simulation resumed.' : 'Telemetry simulation paused.', 'info');
  };

  const dispatch = async (deliveryId: number) => {
    const tid = pickTanker[deliveryId] || tankers.find((t) => t.status === 'IDLE')?.id;
    if (!tid) return toast('Select a tanker to dispatch.', 'error');
    try {
      await api(`/tankers/requests/${deliveryId}/dispatch`, {
        method: 'POST',
        body: JSON.stringify({ tanker_id: Number(tid) }),
      });
      toast('Tanker dispatched & WhatsApp OTP sent to requester!');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const verify = async (d: TankerDelivery) => {
    try {
      await api(`/tankers/requests/${d.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ otp: d.delivery_otp, qr_code: d.qr_point_code || d.request_code }),
      });
      toast(`Delivery ${d.request_code} marked VERIFIED!`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-civic-900 tracking-tight">Water Tanker Fleet Dispatch</h1>
          <p className="text-xs sm:text-sm text-slate-500">Dispatch tankers, monitor live GPS routes, and audit QR + OTP delivery confirmations.</p>
        </div>
        <button onClick={toggleSim} className="btn-secondary !py-2 !text-xs self-start">
          {sim ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {sim ? 'Pause GPS Telemetry' : 'Resume GPS Telemetry'}
        </button>
      </div>

      <div className="card p-2.5">
        <ThaneMap height="360px" wards={wards} tankers={tankers} deliveries={deliveries} />
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 font-extrabold text-sm text-civic-900">
          Delivery Requests & Dispatch Queue ({deliveries.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Request / Society</th>
                <th className="px-4 py-3">Ward & Qty</th>
                <th className="px-4 py-3">Status / ETA</th>
                <th className="px-4 py-3">OTP</th>
                <th className="px-4 py-3">Tanker / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deliveries.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-cyan-800">{d.request_code}</div>
                    <div className="font-semibold text-slate-900">{d.society_or_area}</div>
                    <div className="text-[10px] text-slate-500">{d.requester_name} · {d.requester_phone}</div>
                  </td>
                  <td className="px-4 py-3">{d.ward_name_en}<br /><span className="font-bold">{(d.quantity_liters / 1000).toFixed(0)},000 L</span></td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${d.status === 'VERIFIED' ? 'bg-emerald-100 text-emerald-800' : d.status === 'REQUESTED' ? 'bg-amber-100 text-amber-800' : 'bg-cyan-100 text-cyan-800'}`}>
                      {d.status}
                    </span>
                    {d.eta_minutes != null && d.status !== 'VERIFIED' && <div className="text-[10px] text-slate-500 mt-1">ETA ~{d.eta_minutes}m</div>}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-civic-900">{d.delivery_otp || '—'}</td>
                  <td className="px-4 py-3">
                    {d.status === 'REQUESTED' ? (
                      <div className="flex items-center gap-2">
                        <select
                          value={pickTanker[d.id] || ''}
                          onChange={(e) => setPickTanker((p) => ({ ...p, [d.id]: e.target.value }))}
                          className="input-field !py-1 !w-44 text-xs"
                        >
                          <option value="">Pick tanker...</option>
                          {tankers.map((t) => (
                            <option key={t.id} value={t.id}>{t.vehicle_no} ({t.status})</option>
                          ))}
                        </select>
                        <button onClick={() => dispatch(d.id)} className="btn-primary !py-1 !px-2.5 !text-xs">
                          <Send className="w-3 h-3" /> Dispatch
                        </button>
                      </div>
                    ) : d.status !== 'VERIFIED' ? (
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-slate-700">{d.vehicle_no}</span>
                        <button onClick={() => verify(d)} className="inline-flex items-center gap-1 rounded bg-emerald-600 text-white px-2.5 py-1 text-[11px] font-bold hover:bg-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> Verify Delivery
                        </button>
                      </div>
                    ) : (
                      <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {d.vehicle_no} · Verified
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
