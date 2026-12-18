import { useEffect, useState } from 'react';
import { Bell, Database, MessageCircle, Plus, QrCode, Server, ShieldCheck } from 'lucide-react';
import type { QrAsset, Ward } from '@ts360/shared';
import { api } from '../../lib/api';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTime } from '../../lib/format';
import { QrCodeCard } from '../../components/QrCodeCard';

export function AdminNotificationsPage() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<any[]>([]);
  const [assets, setAssets] = useState<QrAsset[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [tab, setTab] = useState<'logs' | 'qr' | 'system'>('logs');

  const [newQr, setNewQr] = useState({ qr_code: '', asset_type: 'WASTE_BIN', label: '', ward_id: '1', default_category_code: 'SANITATION', address: '', lat: '19.1945', lng: '72.9760' });

  const load = () => {
    api<{ logs: any[] }>('/whatsapp/logs?limit=100').then((r) => setLogs(r.logs)).catch(() => {});
    api<{ assets: QrAsset[] }>('/qr/assets').then((r) => setAssets(r.assets)).catch(() => {});
    api('/health').then(setHealth).catch(() => {});
  };

  useEffect(() => {
    load();
    api<{ wards: Ward[] }>('/public/wards').then((r) => setWards(r.wards)).catch(() => {});
  }, []);

  const createQr = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/qr/assets', { method: 'POST', body: JSON.stringify(newQr) });
      toast('New municipal QR asset registered!');
      setNewQr({ ...newQr, qr_code: '', label: '', address: '' });
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-civic-900 tracking-tight">Notifications, QR Registry & System Health</h1>
        <p className="text-xs sm:text-sm text-slate-500">WhatsApp Cloud API & Push Notification dispatch logs, printable QR stickers, and runtime infrastructure status.</p>
      </div>

      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-semibold">
        <button onClick={() => setTab('logs')} className={`px-3 py-1.5 rounded-md ${tab === 'logs' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
          WhatsApp & Push Logs ({logs.length})
        </button>
        <button onClick={() => setTab('qr')} className={`px-3 py-1.5 rounded-md ${tab === 'qr' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
          QR Asset Registry ({assets.length})
        </button>
        <button onClick={() => setTab('system')} className={`px-3 py-1.5 rounded-md ${tab === 'system' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
          System Health & Cloud
        </button>
      </div>

      {tab === 'logs' && (
        <div className="card divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {logs.map((l) => (
            <div key={l.id} className="p-4 flex items-start gap-3 text-xs">
              <div className={`p-2 rounded-lg shrink-0 ${l.channel === 'WHATSAPP' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
                {l.channel === 'WHATSAPP' ? <MessageCircle className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{l.template_name || l.channel}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold">{l.direction}</span>
                  <span className="font-mono text-[11px] text-slate-500">{l.recipient_phone}</span>
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${l.status === 'SENT' || l.status === 'RECEIVED' ? 'bg-emerald-100 text-emerald-800' : l.status === 'FAILED' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
                    {l.status}
                  </span>
                </div>
                <p className="text-slate-700 mt-1 whitespace-pre-line">{l.message_body}</p>
              </div>
              <span className="text-[10px] text-slate-400 whitespace-nowrap tabular-nums">{formatDateTime(l.created_at)}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'qr' && (
        <div className="space-y-5">
          <form onSubmit={createQr} className="card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2 lg:col-span-4 text-xs font-extrabold uppercase text-civic-900 flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-saffron-600" /> Register New Municipal QR Sticker
            </div>
            <input required value={newQr.qr_code} onChange={(e) => setNewQr({ ...newQr, qr_code: e.target.value })} placeholder="Code e.g. TMC-NPD-BIN-205" className="input-field !py-2 text-xs font-mono" />
            <input required value={newQr.label} onChange={(e) => setNewQr({ ...newQr, label: e.target.value })} placeholder="Asset Label" className="input-field !py-2 text-xs" />
            <select value={newQr.asset_type} onChange={(e) => setNewQr({ ...newQr, asset_type: e.target.value })} className="input-field !py-2 text-xs">
              {['WASTE_BIN', 'STREETLIGHT', 'ROAD_POINT', 'DRAIN_NODE', 'WATER_POINT', 'TRAFFIC_SIGNAL', 'PUBLIC_TOILET'].map((t) => <option key={t}>{t}</option>)}
            </select>
            <select value={newQr.ward_id} onChange={(e) => setNewQr({ ...newQr, ward_id: e.target.value })} className="input-field !py-2 text-xs">
              {wards.map((w) => <option key={w.id} value={w.id}>{w.name_en}</option>)}
            </select>
            <input required value={newQr.address} onChange={(e) => setNewQr({ ...newQr, address: e.target.value })} placeholder="Location address" className="input-field !py-2 text-xs sm:col-span-2" />
            <input required value={newQr.lat} onChange={(e) => setNewQr({ ...newQr, lat: e.target.value })} placeholder="Lat" className="input-field !py-2 text-xs font-mono" />
            <div className="flex gap-2">
              <input required value={newQr.lng} onChange={(e) => setNewQr({ ...newQr, lng: e.target.value })} placeholder="Lng" className="input-field !py-2 text-xs font-mono" />
              <button type="submit" className="btn-accent !py-2 !text-xs shrink-0"><Plus className="w-3.5 h-3.5" /> Add</button>
            </div>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {assets.map((a) => (
              <QrCodeCard key={a.id} payload={a.qr_code} title={a.label} subtitle={a.ward_name_en} size={118} />
            ))}
          </div>
        </div>
      )}

      {tab === 'system' && health && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="card p-5 space-y-2">
            <div className="font-extrabold text-civic-900 text-sm flex items-center gap-2"><Server className="w-4 h-4 text-civic-700" /> Microservices & Runtime</div>
            <div>Node.js API Gateway: <strong className="text-emerald-700">{health.status}</strong> (uptime {health.uptimeSeconds}s)</div>
            <div>Python FastAPI Intelligence: <strong className={health.intelligence?.status === 'ok' ? 'text-emerald-700' : 'text-rose-700'}>{health.intelligence?.status}</strong></div>
            <div>WebSocket Active Connections: <strong className="tabular-nums">{health.realtime?.activeConnections}</strong></div>
            <div>Region: <strong>{health.region}</strong> (India Data Residency — AWS Mumbai / NIC MeghRaj)</div>
          </div>
          <div className="card p-5 space-y-2">
            <div className="font-extrabold text-civic-900 text-sm flex items-center gap-2"><Database className="w-4 h-4 text-civic-700" /> Data, Cache & Queue</div>
            <div>Active DB Driver: <strong>{health.database?.driver}</strong> ({health.database?.mode})</div>
            <div className="text-slate-500">Production target: {health.database?.productionDriver}</div>
            <div>Active Cache: <strong>{health.cache?.driver}</strong> ({health.cache?.mode})</div>
            <div>Job Queue: <strong>{health.queue?.mode}</strong> (enqueued {health.queue?.enqueued}, processed {health.queue?.processed})</div>
          </div>
          <div className="card p-5 space-y-2 md:col-span-2">
            <div className="font-extrabold text-civic-900 text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-600" /> Integrations & Security Posture</div>
            <div>WhatsApp Cloud API: <strong>{health.whatsapp?.mode}</strong> (set <code className="bg-slate-100 px-1 rounded">WHATSAPP_PHONE_NUMBER_ID</code> + <code className="bg-slate-100 px-1 rounded">WHATSAPP_ACCESS_TOKEN</code> for live Meta dispatch)</div>
            <div>Auth: SHA-256 hashed 6-digit OTP (5-min TTL, 5-attempt lockout) + signed JWT access/refresh tokens + RBAC middleware + audit trail.</div>
            <div>Infrastructure manifests included: <code className="bg-slate-100 px-1 rounded">docker-compose.yml</code>, <code className="bg-slate-100 px-1 rounded">infra/terraform/main.tf</code> (ap-south-1), <code className="bg-slate-100 px-1 rounded">infra/k8s/deployment.yaml</code>, <code className="bg-slate-100 px-1 rounded">database/schema.mysql.sql</code>.</div>
          </div>
        </div>
      )}
    </div>
  );
}
