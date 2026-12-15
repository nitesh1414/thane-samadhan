import { useEffect, useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import type { SetuAppointment, WelfareScheme } from '@ts360/shared';
import { api } from '../../lib/api';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTime } from '../../lib/format';

export function AdminSetuSchemesPage() {
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<SetuAppointment[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [schemes, setSchemes] = useState<WelfareScheme[]>([]);
  const [tab, setTab] = useState<'setu' | 'feedback' | 'schemes'>('setu');

  const load = () => {
    api<{ appointments: SetuAppointment[] }>('/setu/appointments').then((r) => setAppointments(r.appointments)).catch(() => {});
    api<{ feedback: any[] }>('/admin/feedback').then((r) => setFeedback(r.feedback)).catch(() => {});
    api<{ schemes: WelfareScheme[] }>('/schemes').then((r) => setSchemes(r.schemes)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id: number, status: string) => {
    await api(`/setu/appointments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    toast(`Token updated to ${status}.`);
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-civic-900 tracking-tight">Setu Counter Queue, Feedback & Schemes</h1>
        <p className="text-xs sm:text-sm text-slate-500">Manage citizen appointments, inspect sentiment-tagged feedback, and monitor welfare scheme uptake.</p>
      </div>

      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-semibold">
        <button onClick={() => setTab('setu')} className={`px-3 py-1.5 rounded-md ${tab === 'setu' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
          Setu Appointments ({appointments.length})
        </button>
        <button onClick={() => setTab('feedback')} className={`px-3 py-1.5 rounded-md ${tab === 'feedback' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
          Citizen Feedback ({feedback.length})
        </button>
        <button onClick={() => setTab('schemes')} className={`px-3 py-1.5 rounded-md ${tab === 'schemes' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
          Welfare Schemes ({schemes.length})
        </button>
      </div>

      {tab === 'setu' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Token</th>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Service & Center</th>
                  <th className="px-4 py-3">Slot</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Counter Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-mono font-bold text-civic-900">{a.token_no}<br /><span className="text-[10px] text-slate-400">Counter #{a.counter_no}</span></td>
                    <td className="px-4 py-3 font-semibold">{a.applicant_name}<br /><span className="text-[10px] text-slate-500 tabular-nums">{a.applicant_phone}</span></td>
                    <td className="px-4 py-3">{a.service_name_en}<br /><span className="text-[10px] text-slate-500">{a.center_name_en}</span></td>
                    <td className="px-4 py-3 tabular-nums">{a.appointment_date}<br /><span className="text-[10px] text-slate-500">{a.time_slot}</span></td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${a.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : a.status === 'CHECKED_IN' ? 'bg-amber-100 text-amber-800' : a.status === 'CANCELLED' ? 'bg-slate-100 text-slate-500' : 'bg-blue-100 text-blue-800'}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      {a.status === 'BOOKED' && (
                        <button onClick={() => setStatus(a.id, 'CHECKED_IN')} className="rounded bg-amber-600 text-white px-2.5 py-1 text-[11px] font-bold">Check In</button>
                      )}
                      {['BOOKED', 'CHECKED_IN'].includes(a.status) && (
                        <button onClick={() => setStatus(a.id, 'COMPLETED')} className="rounded bg-emerald-600 text-white px-2.5 py-1 text-[11px] font-bold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'feedback' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {feedback.map((f) => (
            <div key={f.id} className="card p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono text-xs font-bold text-civic-900">{f.ticket_no} · {f.ward_name}</div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${f.sentiment === 'POSITIVE' ? 'bg-emerald-100 text-emerald-800' : f.sentiment === 'NEGATIVE' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'}`}>
                  {f.sentiment}
                </span>
              </div>
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`w-3.5 h-3.5 ${i < f.rating ? 'fill-amber-400' : 'text-slate-300'}`} />)}
                <span className="text-xs font-bold text-slate-800 ml-1">{f.rating}/5</span>
              </div>
              <p className="text-xs text-slate-700">"{f.comment || 'No written comment.'}"</p>
              <div className="text-[10px] text-slate-400 flex justify-between">
                <span>By {f.citizen_name} · Staff: {f.field_staff || '—'}</span>
                <span>{formatDateTime(f.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'schemes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {schemes.map((s) => (
            <div key={s.id} className="card p-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="font-bold text-civic-800 bg-civic-50 px-2 py-0.5 rounded text-[10px]">{s.category}</span>
                <span className="font-bold text-emerald-700 tabular-nums">{s.interest_count} interests</span>
              </div>
              <div className="text-sm font-extrabold text-civic-900">{s.title_en}</div>
              <div className="text-slate-500">{s.title_mr}</div>
              <div className="text-emerald-800 font-semibold pt-1">{s.benefit_en}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
