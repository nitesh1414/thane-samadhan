import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Phone,
  QrCode,
  Sparkles,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import type { Complaint, ComplaintPriority, ComplaintStatus } from '@ts360/shared';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { useToast } from '../contexts/ToastContext';
import { ChannelBadge, PriorityBadge, SlaBadge, StatusBadge } from './Badges';
import { BeforeAfterCompare } from './BeforeAfterCompare';
import { ThaneMap } from './ThaneMap';

interface StaffOption {
  id: number;
  full_name: string;
  role: string;
  ward_name?: string;
  open_load?: number;
}

export function ComplaintDrawer({
  complaintId,
  onClose,
  onUpdated,
  staff = [],
}: {
  complaintId: number | null;
  onClose: () => void;
  onUpdated?: () => void;
  staff?: StaffOption[];
}) {
  const { toast } = useToast();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldId, setFieldId] = useState<string>('');
  const [officerId, setOfficerId] = useState<string>('');
  const [status, setStatus] = useState<ComplaintStatus>('SUBMITTED');
  const [priority, setPriority] = useState<ComplaintPriority>('MEDIUM');
  const [note, setNote] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const load = async () => {
    if (!complaintId) return;
    setLoading(true);
    try {
      const res = await api<{ complaint: Complaint }>(`/complaints/${complaintId}`);
      setComplaint(res.complaint);
      setFieldId(res.complaint.assigned_field_id ? String(res.complaint.assigned_field_id) : '');
      setOfficerId(res.complaint.assigned_officer_id ? String(res.complaint.assigned_officer_id) : '');
      setStatus(res.complaint.status);
      setPriority(res.complaint.priority);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (complaintId) load();
    else setComplaint(null);
  }, [complaintId]);

  if (!complaintId) return null;

  const fieldStaff = staff.filter((s) => s.role === 'FIELD_STAFF');
  const officers = staff.filter((s) => ['WARD_OFFICER', 'DEPT_OFFICER'].includes(s.role));

  const handleAssign = async (auto = false) => {
    if (!complaint) return;
    setBusy(true);
    try {
      const res = await api<{ complaint: Complaint }>(`/complaints/${complaint.id}/assign`, {
        method: 'PATCH',
        body: JSON.stringify(
          auto
            ? { auto: true }
            : {
                assigned_field_id: fieldId ? Number(fieldId) : null,
                assigned_officer_id: officerId ? Number(officerId) : null,
              }
        ),
      });
      setComplaint(res.complaint);
      setFieldId(res.complaint.assigned_field_id ? String(res.complaint.assigned_field_id) : '');
      toast(auto ? 'Auto-assigned to least-loaded ward field staff.' : 'Assignment updated & WhatsApp queued.');
      onUpdated?.();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusSave = async () => {
    if (!complaint) return;
    setBusy(true);
    try {
      const res = await api<{ complaint: Complaint }>(`/complaints/${complaint.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, priority, note: note.trim() || undefined, is_internal: isInternal }),
      });
      setComplaint(res.complaint);
      setNote('');
      toast('Complaint status updated.');
      onUpdated?.();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleEscalate = async () => {
    if (!complaint) return;
    setBusy(true);
    try {
      const res = await api<{ complaint: Complaint }>(`/complaints/${complaint.id}/escalate`, {
        method: 'POST',
        body: JSON.stringify({ reason: note.trim() || 'Escalated from Admin Command Center' }),
      });
      setComplaint(res.complaint);
      setNote('');
      toast(`Escalated to Level ${res.complaint.escalation_level}.`, 'info');
      onUpdated?.();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-civic-950/50 backdrop-blur-[2px]">
      <div className="bg-white w-full max-w-2xl h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="sticky top-0 z-10 bg-civic-900 text-white px-6 py-4 flex items-start justify-between gap-3">
          <div>
            <div className="font-mono text-xs text-amber-300 font-bold">
              {complaint?.ticket_no || `Complaint #${complaintId}`}
            </div>
            <h2 className="text-base font-bold leading-snug mt-0.5">{complaint?.title || 'Loading...'}</h2>
            {complaint && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <StatusBadge status={complaint.status} />
                <PriorityBadge priority={complaint.priority} />
                <SlaBadge slaDueAt={complaint.sla_due_at} status={complaint.status} slaHours={complaint.sla_hours} />
                {complaint.escalation_level > 0 && (
                  <span className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    ESC L{complaint.escalation_level}
                  </span>
                )}
              </div>
            )}
          </div>
          <button onClick={onClose} className="text-white/75 hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading || !complaint ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading complaint dossier...</div>
        ) : (
          <div className="p-6 space-y-6">
            {/* Summary grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/70">
                <div className="text-slate-500 text-[10px] uppercase font-bold">Ward Committee</div>
                <div className="font-semibold text-slate-900 mt-0.5">{complaint.ward_name_en}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/70">
                <div className="text-slate-500 text-[10px] uppercase font-bold">Category</div>
                <div className="font-semibold text-slate-900 mt-0.5">{complaint.category_name_en || complaint.category_code}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/70">
                <div className="text-slate-500 text-[10px] uppercase font-bold">Channel</div>
                <div className="mt-1"><ChannelBadge channel={complaint.channel} /></div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/70">
                <div className="text-slate-500 text-[10px] uppercase font-bold">Citizen</div>
                <div className="font-semibold text-slate-900 mt-0.5">{complaint.citizen_name}</div>
                <div className="text-slate-500 flex items-center gap-1 tabular-nums"><Phone className="w-3 h-3" />{complaint.citizen_phone}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/70">
                <div className="text-slate-500 text-[10px] uppercase font-bold">Filed / SLA Due</div>
                <div className="font-semibold text-slate-800 mt-0.5">{formatDateTime(complaint.created_at)}</div>
                <div className="text-slate-500 text-[10px]">Due: {formatDateTime(complaint.sla_due_at)}</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200/70">
                <div className="text-slate-500 text-[10px] uppercase font-bold">Field Verification</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  <span className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${complaint.gps_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                    <MapPin className="w-2.5 h-2.5" />
                    {complaint.gps_verified ? `${complaint.gps_verify_distance_m ?? 0}m` : 'Pending'}
                  </span>
                  <span className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${complaint.qr_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                    <QrCode className="w-2.5 h-2.5" />
                    {complaint.qr_verified ? 'QR OK' : 'No QR'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="label-field">Description & Address</div>
              <p className="text-sm text-slate-800 leading-relaxed">{complaint.description}</p>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-saffron-600" />
                {complaint.address}{complaint.landmark ? ` · ${complaint.landmark}` : ''}
                {complaint.lat != null && complaint.lng != null && Number.isFinite(Number(complaint.lat)) && Number.isFinite(Number(complaint.lng)) && (
                  <span className="font-mono text-[10px] ml-1">({Number(complaint.lat).toFixed(4)}, {Number(complaint.lng).toFixed(4)})</span>
                )}
              </p>
              {complaint.ai_triage_summary && (
                <div className="inline-flex items-center gap-1.5 rounded-md bg-civic-50 border border-civic-200 px-2.5 py-1 text-[11px] font-medium text-civic-800">
                  <Sparkles className="w-3 h-3 text-saffron-600" />
                  Triage: {complaint.ai_triage_summary}
                </div>
              )}
            </div>

            {/* Assignment Panel */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-civic-900 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-civic-700" />
                  Ward Assignment & Routing
                </h3>
                <button type="button" disabled={busy} onClick={() => handleAssign(true)} className="text-xs font-semibold text-saffron-700 hover:underline inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Assign
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Ward / Dept Officer</label>
                  <select value={officerId} onChange={(e) => setOfficerId(e.target.value)} className="input-field !py-2 text-xs mt-1">
                    <option value="">Unassigned</option>
                    {officers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.full_name} ({o.ward_name || o.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Field Staff</label>
                  <select value={fieldId} onChange={(e) => setFieldId(e.target.value)} className="input-field !py-2 text-xs mt-1">
                    <option value="">Unassigned</option>
                    {fieldStaff.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.full_name} — {f.ward_name} ({f.open_load ?? 0} open)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button type="button" disabled={busy} onClick={() => handleAssign(false)} className="btn-primary !py-2 !text-xs">
                Save Assignment
              </button>
            </div>

            {/* Status & Escalation Controls */}
            <div className="rounded-xl border border-slate-200 p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-civic-900">Update Status & Remarks</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value as ComplaintStatus)} className="input-field !py-2 text-xs mt-1">
                    {['SUBMITTED', 'ASSIGNED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED', 'REJECTED'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600">Priority</label>
                  <select value={priority} onChange={(e) => setPriority(e.target.value as ComplaintPriority)} className="input-field !py-2 text-xs mt-1">
                    {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add action remarks or resolution notes..."
                className="input-field text-xs"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} className="rounded border-slate-300" />
                  Internal staff note (hidden from citizen)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy || complaint.escalation_level >= 3}
                    onClick={handleEscalate}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Escalate
                  </button>
                  <button type="button" disabled={busy} onClick={handleStatusSave} className="btn-accent !py-2 !text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Update Ticket
                  </button>
                </div>
              </div>
            </div>

            {/* Photos */}
            <div>
              <h3 className="label-field">Photo Evidence ({complaint.photos?.length || 0})</h3>
              <BeforeAfterCompare photos={complaint.photos || []} />
            </div>

            {/* Mini map */}
            <div>
              <h3 className="label-field">Pin Location</h3>
              <ThaneMap height="190px" center={[complaint.lat, complaint.lng]} zoom={15} complaints={[complaint]} showWards={false} />
            </div>

            {/* Citizen Feedback */}
            {complaint.feedback && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase text-emerald-900">Citizen Feedback</h3>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`w-3.5 h-3.5 ${i < complaint.feedback!.rating ? 'fill-amber-400' : 'text-slate-300'}`} />
                    ))}
                  </div>
                </div>
                {complaint.feedback.comment && <p className="text-xs text-slate-800 mt-1.5">"{complaint.feedback.comment}"</p>}
              </div>
            )}

            {/* Audit Timeline */}
            <div>
              <h3 className="label-field">Audit Timeline</h3>
              <ol className="relative border-l-2 border-slate-200 ml-2 space-y-3.5">
                {(complaint.updates || []).map((u) => (
                  <li key={u.id} className="ml-4">
                    <span className="absolute -left-[7px] mt-1 h-3 w-3 rounded-full bg-civic-700 ring-2 ring-white" />
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-slate-800">
                        {u.actor_name} <span className="font-normal text-slate-500">({u.actor_role})</span>
                        {Boolean(u.is_internal) && <span className="ml-1.5 rounded bg-amber-100 text-amber-800 px-1 py-0.5 text-[9px] font-bold">INTERNAL</span>}
                      </span>
                      <span className="text-slate-400 tabular-nums">{formatDateTime(u.created_at)}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{u.note}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
