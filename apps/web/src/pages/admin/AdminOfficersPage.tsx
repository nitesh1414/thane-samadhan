import { useEffect, useState } from 'react';
import { Award, Download, Star } from 'lucide-react';
import { api, downloadWithAuth } from '../../lib/api';
import { useToast } from '../../contexts/ToastContext';

export function AdminOfficersPage() {
  const { toast } = useToast();
  const [officers, setOfficers] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [tab, setTab] = useState<'perf' | 'routing'>('perf');
  const [wardFilter, setWardFilter] = useState('ALL');

  const load = () => {
    api<{ officers: any[] }>('/analytics/officers').then((r) => setOfficers(r.officers)).catch(() => {});
    api<{ rules: any[] }>('/admin/routing-rules').then((r) => setRules(r.rules)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const toggleAuto = async (rule: any) => {
    try {
      await api(`/admin/routing-rules/${rule.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ ward_officer_id: rule.ward_officer_id, auto_assign_field: !rule.auto_assign_field }),
      });
      toast('Routing rule updated.');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const uniqueWards = Array.from(new Set(rules.map((r) => r.ward_name)));
  const visibleRules = wardFilter === 'ALL' ? rules : rules.filter((r) => r.ward_name === wardFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-civic-900 tracking-tight">Officer Performance & Ward Routing</h1>
          <p className="text-xs sm:text-sm text-slate-500">Composite scores computed by FastAPI from SLA compliance (40%), resolution ratio (25%), citizen rating (20%), and GPS/QR verification (15%).</p>
        </div>
        <button
          onClick={() => downloadWithAuth('/analytics/officers.csv', 'thane-officer-performance.csv').catch(() => toast('Export failed', 'error'))}
          className="btn-primary !py-2 !text-xs self-start"
        >
          <Download className="w-3.5 h-3.5" /> Export Report CSV
        </button>
      </div>

      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs font-semibold">
        <button onClick={() => setTab('perf')} className={`px-3 py-1.5 rounded-md ${tab === 'perf' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
          Performance Leaderboard ({officers.length})
        </button>
        <button onClick={() => setTab('routing')} className={`px-3 py-1.5 rounded-md ${tab === 'routing' ? 'bg-civic-800 text-white' : 'text-slate-600'}`}>
          Auto-Assignment Rules ({rules.length})
        </button>
      </div>

      {tab === 'perf' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Rank & Staff</th>
                  <th className="px-4 py-3">Role / Ward</th>
                  <th className="px-4 py-3 text-right">Assigned</th>
                  <th className="px-4 py-3 text-right">Resolved</th>
                  <th className="px-4 py-3 text-right">Open</th>
                  <th className="px-4 py-3 text-right">SLA %</th>
                  <th className="px-4 py-3 text-right">Avg Hrs</th>
                  <th className="px-4 py-3 text-right">Rating</th>
                  <th className="px-4 py-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {officers.map((o, i) => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold ${i < 3 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>
                          {i + 1}
                        </span>
                        <div>
                          <div className="font-bold text-slate-900">{o.full_name}</div>
                          <div className="text-[10px] font-mono text-slate-400">{o.employee_code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{o.role.replace('_', ' ')}</div>
                      <div className="text-[10px] text-slate-500">{o.ward_name}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">{o.assigned}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700">{o.resolved}</td>
                    <td className="px-4 py-3 text-right">{o.open}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-bold ${o.sla_pct >= 85 ? 'text-emerald-700' : o.sla_pct >= 65 ? 'text-amber-700' : 'text-rose-700'}`}>
                        {o.sla_pct}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">{o.avg_resolution_hours || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      {o.avg_rating ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                          <Star className="w-3 h-3 fill-amber-400" /> {o.avg_rating}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1 rounded-full bg-civic-50 border border-civic-200 px-2.5 py-0.5 font-extrabold text-civic-900">
                        <Award className="w-3 h-3 text-saffron-600" /> {o.performance_score}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-civic-900">Ward × Department Routing Matrix</h2>
            <select value={wardFilter} onChange={(e) => setWardFilter(e.target.value)} className="input-field !w-52 !py-1.5 text-xs">
              <option value="ALL">All Wards</option>
              {uniqueWards.map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto max-h-[480px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500 sticky top-0">
                <tr>
                  <th className="px-3 py-2">Ward</th>
                  <th className="px-3 py-2">Department</th>
                  <th className="px-3 py-2">Primary Ward Officer</th>
                  <th className="px-3 py-2 text-right">Auto-Assign Field Staff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRules.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-semibold">{r.ward_name}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">{r.department}</td>
                    <td className="px-3 py-2">{r.officer_name || '—'}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => toggleAuto(r)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${r.auto_assign_field ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}
                      >
                        {r.auto_assign_field ? 'ENABLED' : 'MANUAL'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
