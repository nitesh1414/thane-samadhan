import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  QrCode,
  RotateCcw,
  Search,
  Star,
  UserCheck,
  Wifi,
} from 'lucide-react';
import { localized, type Complaint } from '@ts360/shared';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import { useRealtime } from '../../contexts/RealtimeContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { ChannelBadge, PriorityBadge, SlaBadge, StatusBadge } from '../../components/Badges';
import { BeforeAfterCompare } from '../../components/BeforeAfterCompare';
import { ThaneMap } from '../../components/ThaneMap';
import { QrCodeCard } from '../../components/QrCodeCard';

export function TrackPage() {
  const { ticketNo } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useI18n();
  const { user, openAuthModal } = useAuth();
  const { subscribe, connected } = useRealtime();
  const { toast } = useToast();

  const [query, setQuery] = useState(ticketNo || '');
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [myList, setMyList] = useState<Complaint[]>([]);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [busy, setBusy] = useState(false);

  const fetchTicket = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ complaint: Complaint }>(`/complaints/track/${encodeURIComponent(clean)}`);
      setComplaint(res.complaint);
    } catch (err: any) {
      setComplaint(null);
      setError(err.message || 'Ticket not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ticketNo) {
      setQuery(ticketNo);
      fetchTicket(ticketNo);
    } else {
      setComplaint(null);
    }
  }, [ticketNo]);

  useEffect(() => {
    if (!user) {
      setMyList([]);
      return;
    }
    api<{ complaints: Complaint[] }>('/complaints?mine=true&scope=citizen&limit=20')
      .then((r) => setMyList(r.complaints))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    return subscribe((ev) => {
      if (complaint && ev.payload?.ticket_no === complaint.ticket_no) {
        fetchTicket(complaint.ticket_no);
        toast(`Live update received for ${complaint.ticket_no}`, 'info');
      }
    });
  }, [complaint?.ticket_no, subscribe]);

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setBusy(true);
    try {
      const res = await api<{ complaint: Complaint }>(`/complaints/${complaint.id}/feedback`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setComplaint(res.complaint);
      setComment('');
      toast('Thank you for your feedback!');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReopen = async () => {
    if (!complaint) return;
    setBusy(true);
    try {
      const res = await api<{ complaint: Complaint }>(`/complaints/${complaint.id}/reopen`, {
        method: 'POST',
        body: JSON.stringify({ reason: reopenReason || 'Issue not fully resolved.' }),
      });
      setComplaint(res.complaint);
      setReopenReason('');
      toast('Complaint reopened and escalated to ward team.', 'info');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-900 tracking-tight">{t('track.title')}</h1>
          <p className="text-sm text-slate-600 mt-1">{t('track.subtitle')}</p>
        </div>
        {connected && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 self-start">
            <Wifi className="w-3.5 h-3.5" />
            Real-time sync connected
          </span>
        )}
      </div>

      {/* Search box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) navigate(`/track/${encodeURIComponent(query.trim().toUpperCase())}`);
        }}
        className="card p-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="TMC-2026-00101"
            className="input-field pl-10 font-mono uppercase"
          />
        </div>
        <button type="submit" className="btn-primary sm:px-6">
          {t('hero.trackBtn')}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>Sample tickets:</span>
        {['TMC-2026-00101', 'TMC-2026-00102', 'TMC-2026-00103', 'TMC-2026-00104', 'TMC-2026-00106'].map((tk) => (
          <Link key={tk} to={`/track/${tk}`} className="rounded-md bg-white border border-slate-200 px-2.5 py-1 font-mono font-semibold text-civic-800 hover:bg-civic-50">
            {tk}
          </Link>
        ))}
      </div>

      {loading && <div className="card p-12 text-center text-sm text-slate-500">{t('common.loading')}</div>}
      {error && (
        <div className="card p-6 border-rose-200 bg-rose-50 text-rose-800 text-sm font-medium">{error}</div>
      )}

      {complaint && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-5">
            <div className="card p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-xs font-extrabold text-saffron-600">{complaint.ticket_no}</div>
                  <h2 className="text-xl font-extrabold text-civic-900 mt-0.5">{complaint.title}</h2>
                </div>
                <StatusBadge status={complaint.status} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <PriorityBadge priority={complaint.priority} />
                <SlaBadge slaDueAt={complaint.sla_due_at} status={complaint.status} slaHours={complaint.sla_hours} />
                <ChannelBadge channel={complaint.channel} />
                {Boolean(complaint.gps_verified) && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <MapPin className="w-3 h-3" />
                    GPS Verified ({complaint.gps_verify_distance_m ?? 0}m)
                  </span>
                )}
                {Boolean(complaint.qr_verified) && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <QrCode className="w-3 h-3" />
                    QR Verified
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{complaint.description}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-100">
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">Ward</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{localized(complaint as any, 'ward_name', lang)}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">Category</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{localized(complaint as any, 'category_name', lang) || complaint.category_code}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">Assigned Staff</div>
                  <div className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-civic-700" />
                    {complaint.assigned_field_name || 'Pending'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">SLA Target</div>
                  <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">{complaint.sla_hours} hours</div>
                </div>
              </div>
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-saffron-600" />
                {complaint.address}
              </div>
            </div>

            {/* Photos */}
            <div className="card p-6 space-y-3">
              <h3 className="text-sm font-extrabold text-civic-900">{t('track.evidence')}</h3>
              <BeforeAfterCompare photos={complaint.photos || []} />
            </div>

            {/* Timeline */}
            <div className="card p-6 space-y-4">
              <h3 className="text-sm font-extrabold text-civic-900">{t('track.timeline')}</h3>
              <ol className="relative border-l-2 border-civic-200 ml-2.5 space-y-4">
                {(complaint.updates || []).map((u) => (
                  <li key={u.id} className="ml-5">
                    <span className="absolute -left-[9px] mt-1 h-4 w-4 rounded-full bg-civic-800 border-2 border-white flex items-center justify-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    </span>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900">
                        {u.actor_name} <span className="font-normal text-slate-500">· {u.actor_role}</span>
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">{formatDateTime(u.created_at)}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{u.note}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-5">
            <div className="card p-5 text-center">
              <QrCodeCard
                payload={`TS360:COMPLAINT:${complaint.ticket_no}`}
                title={complaint.ticket_no}
                subtitle="Field verification QR"
                size={150}
              />
            </div>

            <div className="card p-4">
              <div className="label-field">Reported Location</div>
              <ThaneMap height="210px" center={[complaint.lat, complaint.lng]} zoom={15} complaints={[complaint]} showWards={false} />
            </div>

            {/* Feedback / Reopen */}
            {['RESOLVED', 'CLOSED'].includes(complaint.status) && (
              <div className="card p-5 space-y-4">
                <h3 className="text-sm font-extrabold text-civic-900">{t('track.feedbackTitle')}</h3>
                {complaint.feedback ? (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-4 h-4 ${i < complaint.feedback!.rating ? 'fill-amber-400' : 'text-slate-300'}`} />
                      ))}
                    </div>
                    <p className="text-xs text-slate-700">{complaint.feedback.comment || 'Rated without comment.'}</p>
                    <div className="text-[10px] font-bold uppercase text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Feedback recorded
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleFeedback} className="space-y-3">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" onClick={() => setRating(n)} className="p-1">
                          <Star className={`w-6 h-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share your experience with the resolution..."
                      className="input-field text-xs"
                    />
                    <button type="submit" disabled={busy} className="btn-primary w-full !text-xs">
                      {t('track.submitFeedback')}
                    </button>
                  </form>
                )}

                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <input
                    type="text"
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="Issue still persists? Reason to reopen..."
                    className="input-field text-xs"
                  />
                  <button type="button" disabled={busy} onClick={handleReopen} className="btn-secondary w-full !text-xs !text-orange-700 !border-orange-200 hover:!bg-orange-50">
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t('track.reopen')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* My Complaints */}
      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-civic-900">{t('track.myComplaints')}</h2>
          {!user && (
            <button type="button" onClick={openAuthModal} className="text-xs font-bold text-civic-700 hover:underline">
              Sign in with OTP to view yours
            </button>
          )}
        </div>
        {user ? (
          myList.length ? (
            <div className="divide-y divide-slate-100">
              {myList.map((c) => (
                <Link key={c.id} to={`/track/${c.ticket_no}`} className="py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 px-2 rounded-lg transition">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-civic-800">{c.ticket_no}</div>
                    <div className="text-sm font-semibold text-slate-900 truncate">{c.title}</div>
                    <div className="text-[11px] text-slate-500">{c.ward_name_en} · {formatDateTime(c.created_at)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <SlaBadge slaDueAt={c.sla_due_at} status={c.status} slaHours={c.sla_hours} showTime={false} />
                    <StatusBadge status={c.status} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No complaints linked to {user.phone} yet.</p>
          )
        ) : (
          <p className="text-xs text-slate-500">Track any public ticket above, or sign in with your mobile OTP to inspect all complaints you filed.</p>
        )}
      </div>
    </div>
  );
}
