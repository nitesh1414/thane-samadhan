import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  CloudOff,
  CloudUpload,
  Droplets,
  HardHat,
  LocateFixed,
  Lock,
  LogIn,
  MapPin,
  QrCode,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { haversineMeters, STAFF_ROLES, type Complaint, type OfflineMutation, type TankerDelivery } from '@ts360/shared';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../lib/api';
import {
  enqueueOfflineMutation,
  flushOfflineQueue,
  getCachedTasks,
  getOfflineQueue,
  saveCachedTasks,
} from '../../lib/offlineQueue';
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/Badges';
import { QrScannerModal } from '../../components/QrScannerModal';

export function FieldWorkbenchPage() {
  const { user, openAuthModal } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<'tasks' | 'tankers' | 'sync'>('tasks');
  const [tasks, setTasks] = useState<Complaint[]>([]);
  const [deliveries, setDeliveries] = useState<TankerDelivery[]>([]);
  const [offlineSim, setOfflineSim] = useState(false);
  const [queue, setQueue] = useState<OfflineMutation[]>(() => getOfflineQueue());
  const [syncing, setSyncing] = useState(false);
  const [myCoords, setMyCoords] = useState<{ lat: number; lng: number }>({ lat: 19.2436, lng: 72.9766 });
  const [qrTargetId, setQrTargetId] = useState<number | null>(null);
  const [otpInput, setOtpInput] = useState<Record<number, string>>({});
  const [noteInput, setNoteInput] = useState<Record<number, string>>({});

  const allowed = user && STAFF_ROLES.includes(user.role);

  const load = async () => {
    if (!allowed) return;
    if (offlineSim || !navigator.onLine) {
      setTasks(getCachedTasks<Complaint>());
      return;
    }
    try {
      const url = user.role === 'FIELD_STAFF' ? '/complaints?mine=true&limit=50' : '/complaints?status=OPEN&limit=25';
      const r = await api<{ complaints: Complaint[] }>(url);
      setTasks(r.complaints);
      saveCachedTasks(r.complaints);
      const t = await api<{ deliveries: TankerDelivery[] }>('/tankers');
      setDeliveries(t.deliveries.filter((d) => ['IN_TRANSIT', 'DISPATCHED', 'DELIVERED'].includes(d.status)));
    } catch {
      setTasks(getCachedTasks<Complaint>());
    }
  };

  useEffect(() => {
    load();
  }, [user, offlineSim]);

  if (!allowed) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-4">
        <div className="card max-w-md w-full p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-saffron-50 text-saffron-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold text-civic-900">Field Staff App (Web Companion)</h1>
          <p className="text-sm text-slate-600">
            Sign in with a Field Staff OTP account (e.g. <span className="font-mono font-bold">9820333401</span> — Rajesh Patil) to verify complaints, capture before/after photos, and test offline SQLite-style sync.
          </p>
          <div className="flex justify-center gap-2">
            <Link to="/" className="btn-secondary !text-xs"><ArrowLeft className="w-3.5 h-3.5" /> Portal</Link>
            <button onClick={openAuthModal} className="btn-accent !text-xs"><LogIn className="w-3.5 h-3.5" /> OTP Sign In</button>
          </div>
        </div>
      </div>
    );
  }

  const refreshQueue = () => setQueue(getOfflineQueue());

  const checkInGps = async () => {
    const send = async (lat: number, lng: number) => {
      setMyCoords({ lat, lng });
      if (offlineSim) {
        toast(`GPS locked locally (${lat.toFixed(4)}, ${lng.toFixed(4)}). Heartbeat paused while offline.`, 'info');
        return;
      }
      await api('/admin/tracking/heartbeat', { method: 'POST', body: JSON.stringify({ lat, lng, is_on_duty: true }) });
      toast(`Live GPS heartbeat sent to Command Center (${lat.toFixed(4)}, ${lng.toFixed(4)}).`);
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => {
          const lat = p.coords.latitude;
          const lng = p.coords.longitude;
          if (lat >= 18.9 && lat <= 19.6 && lng >= 72.7 && lng <= 73.4) send(lat, lng);
          else send(myCoords.lat, myCoords.lng);
        },
        () => send(myCoords.lat, myCoords.lng),
        { timeout: 3000 }
      );
    } else {
      send(myCoords.lat, myCoords.lng);
    }
  };

  const verifyTask = async (c: Complaint, qrCode?: string) => {
    const dist = haversineMeters(myCoords.lat, myCoords.lng, c.lat, c.lng);
    const payload = { complaint_id: c.id, lat: myCoords.lat, lng: myCoords.lng, qr_code: qrCode, note: noteInput[c.id] || `Verified on-site (${dist}m)` };
    if (offlineSim || !navigator.onLine) {
      enqueueOfflineMutation('VERIFY_COMPLAINT', payload);
      refreshQueue();
      setTasks((prev) => prev.map((x) => (x.id === c.id ? { ...x, status: 'VERIFIED', gps_verified: 1, gps_verify_distance_m: dist, qr_verified: qrCode ? 1 : x.qr_verified } : x)));
      toast('Saved offline! Queued for sync.', 'info');
      return;
    }
    try {
      await api(`/complaints/${c.id}/verify`, { method: 'POST', body: JSON.stringify(payload) });
      toast(`Verified ${c.ticket_no} (${dist}m from pin${qrCode ? ', QR OK' : ''}).`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const updateStatus = async (c: Complaint, status: 'IN_PROGRESS' | 'RESOLVED') => {
    const payload = { complaint_id: c.id, status, note: noteInput[c.id] || (status === 'RESOLVED' ? 'Work completed and verified on-site.' : 'Work started by field crew.'), resolution_notes: status === 'RESOLVED' ? noteInput[c.id] || 'Completed on-site.' : undefined };
    if (offlineSim || !navigator.onLine) {
      enqueueOfflineMutation('UPDATE_STATUS', payload);
      refreshQueue();
      setTasks((prev) => prev.map((x) => (x.id === c.id ? { ...x, status } : x)));
      toast(`Status "${status}" queued offline.`, 'info');
      return;
    }
    try {
      await api(`/complaints/${c.id}/status`, { method: 'PATCH', body: JSON.stringify(payload) });
      toast(`${c.ticket_no} updated to ${status}.`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const uploadEvidence = async (c: Complaint, stage: 'BEFORE' | 'AFTER', file: File) => {
    if (offlineSim) {
      toast('Go online to upload photo attachments (Expo 58 mobile app queues local SQLite files automatically).', 'info');
      return;
    }
    const fd = new FormData();
    fd.append('photo', file);
    fd.append('stage', stage);
    fd.append('lat', String(myCoords.lat));
    fd.append('lng', String(myCoords.lng));
    fd.append('caption', `${stage} field photo by ${user.full_name}`);
    try {
      await api(`/complaints/${c.id}/photos`, { method: 'POST', body: fd });
      toast(`${stage} photo uploaded for ${c.ticket_no}!`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const syncNow = async () => {
    if (offlineSim) {
      toast('Disable Offline Mode first to sync.', 'info');
      return;
    }
    setSyncing(true);
    try {
      const res = await flushOfflineQueue();
      refreshQueue();
      toast(`Synced ${res.synced} mutation(s). Remaining: ${res.remaining}.`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSyncing(false);
    }
  };

  const verifyTanker = async (d: TankerDelivery) => {
    const otp = otpInput[d.id] || d.delivery_otp || '';
    try {
      await api(`/tankers/requests/${d.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ otp, qr_code: d.qr_point_code || d.request_code, lat: myCoords.lat, lng: myCoords.lng }),
      });
      toast(`Tanker delivery ${d.request_code} verified!`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9]">
      <div className="tricolor-bar" />
      <header className="sticky top-0 z-30 bg-civic-900 text-white px-4 py-3 shadow-md">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link to="/" className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"><ArrowLeft className="w-4 h-4" /></Link>
            <HardHat className="w-5 h-5 text-saffron-500 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-extrabold truncate">Field Staff App</div>
              <div className="text-[10px] text-amber-200 truncate">{user.full_name} · {user.ward_name || 'All Wards'}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={checkInGps}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-semibold"
              title="Send GPS Heartbeat"
            >
              <LocateFixed className="w-3.5 h-3.5 text-emerald-300" />
              <span className="hidden sm:inline">GPS Ping</span>
            </button>
            <button
              onClick={() => setOfflineSim((o) => !o)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                offlineSim ? 'bg-amber-500 text-civic-950' : 'bg-emerald-600 text-white'
              }`}
            >
              {offlineSim ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              {offlineSim ? 'Offline' : 'Online'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-4 space-y-4">
        {queue.length > 0 && (
          <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-950">
            <span className="font-bold inline-flex items-center gap-1.5">
              <CloudOff className="w-4 h-4 text-amber-600" />
              {queue.length} action(s) queued offline
            </span>
            <button onClick={syncNow} disabled={syncing || offlineSim} className="btn-primary !py-1.5 !px-3 !text-xs">
              <CloudUpload className="w-3.5 h-3.5" />
              {syncing ? 'Syncing...' : 'Sync Now'}
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-1.5 bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold">
          <button onClick={() => setTab('tasks')} className={`py-2 rounded-lg ${tab === 'tasks' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
            My Tasks ({tasks.length})
          </button>
          <button onClick={() => setTab('tankers')} className={`py-2 rounded-lg ${tab === 'tankers' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
            Tankers ({deliveries.length})
          </button>
          <button onClick={() => setTab('sync')} className={`py-2 rounded-lg ${tab === 'sync' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
            Sync Queue ({queue.length})
          </button>
        </div>

        {tab === 'tasks' && (
          <div className="space-y-3.5">
            {tasks.map((c) => {
              const dist = haversineMeters(myCoords.lat, myCoords.lng, c.lat, c.lng);
              return (
                <div key={c.id} className="card p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-civic-900">{c.ticket_no}</span>
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5">{c.title}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-saffron-600" />
                        {c.address} · <span className="tabular-nums font-semibold">{dist}m away</span>
                      </p>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <SlaBadge slaDueAt={c.sla_due_at} status={c.status} slaHours={c.sla_hours} />
                    {Boolean(c.gps_verified) && <span className="rounded bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">GPS OK ({c.gps_verify_distance_m ?? 0}m)</span>}
                    {Boolean(c.qr_verified) && <span className="rounded bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">QR OK</span>}
                    <span className="rounded bg-slate-100 text-slate-600 px-2 py-0.5 text-[10px] font-semibold">{c.photo_count || 0} photos</span>
                  </div>

                  <input
                    type="text"
                    value={noteInput[c.id] || ''}
                    onChange={(e) => setNoteInput((n) => ({ ...n, [c.id]: e.target.value }))}
                    placeholder="Field inspection or resolution remarks..."
                    className="input-field !py-1.5 text-xs"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => verifyTask(c)} className="btn-secondary !py-1.5 !px-2.5 !text-xs">
                      <MapPin className="w-3.5 h-3.5 text-cyan-700" /> GPS Verify
                    </button>
                    <button onClick={() => setQrTargetId(c.id)} className="btn-secondary !py-1.5 !px-2.5 !text-xs">
                      <QrCode className="w-3.5 h-3.5 text-civic-800" /> QR Verify
                    </button>
                    <label className="btn-secondary !py-1.5 !px-2.5 !text-xs cursor-pointer">
                      <Camera className="w-3.5 h-3.5 text-amber-600" /> Before
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadEvidence(c, 'BEFORE', e.target.files[0])} />
                    </label>
                    <label className="btn-secondary !py-1.5 !px-2.5 !text-xs cursor-pointer">
                      <Camera className="w-3.5 h-3.5 text-emerald-600" /> After
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadEvidence(c, 'AFTER', e.target.files[0])} />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                    <button
                      disabled={['IN_PROGRESS', 'RESOLVED', 'CLOSED'].includes(c.status)}
                      onClick={() => updateStatus(c, 'IN_PROGRESS')}
                      className="btn-primary !py-2 !text-xs"
                    >
                      Start Work
                    </button>
                    <button
                      disabled={['RESOLVED', 'CLOSED'].includes(c.status)}
                      onClick={() => updateStatus(c, 'RESOLVED')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                    </button>
                  </div>
                </div>
              );
            })}
            {!tasks.length && <div className="card p-10 text-center text-xs text-slate-500">No active assigned tasks.</div>}
          </div>
        )}

        {tab === 'tankers' && (
          <div className="space-y-3">
            {deliveries.map((d) => (
              <div key={d.id} className="card p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-mono text-xs font-bold text-cyan-800">{d.request_code} · {d.vehicle_no}</div>
                    <div className="text-sm font-bold text-civic-900">{d.society_or_area}</div>
                    <div className="text-xs text-slate-500">{d.address} · {(d.quantity_liters / 1000).toFixed(0)}k L</div>
                  </div>
                  <Droplets className="w-5 h-5 text-cyan-700" />
                </div>
                <div className="flex gap-2">
                  <input
                    maxLength={4}
                    value={otpInput[d.id] ?? ''}
                    onChange={(e) => setOtpInput((o) => ({ ...o, [d.id]: e.target.value.replace(/\D/g, '') }))}
                    placeholder={`Enter 4-digit OTP${d.delivery_otp ? ` (${d.delivery_otp})` : ''}`}
                    className="input-field !py-1.5 text-xs font-mono"
                  />
                  <button onClick={() => verifyTanker(d)} className="btn-accent !py-1.5 !text-xs shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verify Delivery
                  </button>
                </div>
              </div>
            ))}
            {!deliveries.length && <div className="card p-10 text-center text-xs text-slate-500">No pending tanker deliveries to verify.</div>}
          </div>
        )}

        {tab === 'sync' && (
          <div className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-civic-900">Offline Mutation Queue</h2>
              <button onClick={syncNow} disabled={syncing || offlineSim || !queue.length} className="btn-primary !py-1.5 !text-xs">
                <CloudUpload className="w-3.5 h-3.5" /> Replay Batch Sync
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Toggle <strong>Offline</strong> above, perform GPS verifications or status updates, then toggle back <strong>Online</strong> and click <strong>Replay Batch Sync</strong> to send idempotent mutations to <code className="bg-slate-100 px-1 rounded">POST /api/v1/sync/batch</code>. The native Expo 58 apps persist this queue in <code className="bg-slate-100 px-1 rounded">expo-sqlite</code>.
            </p>
            <div className="divide-y divide-slate-100 text-xs">
              {queue.map((q) => (
                <div key={q.client_sync_id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-civic-900">{q.mutation_type}</div>
                    <div className="font-mono text-[10px] text-slate-500">{JSON.stringify(q.payload)}</div>
                  </div>
                  <span className="rounded bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold">QUEUED</span>
                </div>
              ))}
              {!queue.length && <p className="text-emerald-700 font-semibold py-4">All actions are synced with the server.</p>}
            </div>
          </div>
        )}
      </main>

      <QrScannerModal
        open={qrTargetId !== null}
        title="Verify Complaint / Asset QR"
        onClose={() => setQrTargetId(null)}
        onScan={(code) => {
          const target = tasks.find((t) => t.id === qrTargetId);
          if (target) verifyTask(target, code);
        }}
      />
    </div>
  );
}
