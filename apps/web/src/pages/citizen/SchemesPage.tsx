import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, ExternalLink, Search, Sparkles, Users, X } from 'lucide-react';
import { localized, type WelfareScheme } from '@ts360/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import { useToast } from '../../contexts/ToastContext';

const CATEGORIES = ['ALL', 'WOMEN', 'HEALTH', 'HOUSING', 'LIVELIHOOD', 'EDUCATION', 'SENIOR', 'SOCIAL'];

export function SchemesPage() {
  const { lang } = useI18n();
  const { user } = useAuth();
  const { toast } = useToast();

  const [schemes, setSchemes] = useState<WelfareScheme[]>([]);
  const [cat, setCat] = useState('ALL');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<WelfareScheme | null>(null);
  const [filteredByElig, setFilteredByElig] = useState(false);

  // Eligibility checker
  const [age, setAge] = useState('');
  const [income, setIncome] = useState('');
  const [gender, setGender] = useState<'ALL' | 'FEMALE' | 'MALE'>('ALL');
  const [group, setGroup] = useState('ALL');

  // Interest form
  const [appName, setAppName] = useState(user?.full_name || '');
  const [appPhone, setAppPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const load = () => {
    const qs = new URLSearchParams();
    if (cat !== 'ALL') qs.set('category', cat);
    if (q.trim()) qs.set('q', q.trim());
    api<{ schemes: WelfareScheme[] }>(`/schemes?${qs}`).then((r) => {
      setSchemes(r.schemes);
      setFilteredByElig(false);
    });
  };

  useEffect(() => {
    load();
  }, [cat]);

  const checkEligibility = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api<{ matched_count: number; schemes: WelfareScheme[] }>('/schemes/eligibility-check', {
      method: 'POST',
      body: JSON.stringify({ age, annual_income: income, gender, group }),
    });
    setSchemes(res.schemes);
    setFilteredByElig(true);
    toast(`Found ${res.matched_count} matching welfare scheme(s).`, 'info');
  };

  const submitInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await api<{ message: string }>(`/schemes/${selected.id}/interest`, {
        method: 'POST',
        body: JSON.stringify({ applicant_name: appName, applicant_phone: appPhone }),
      });
      toast(res.message);
      setSelected(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-900 tracking-tight">Welfare Schemes & Eligibility Finder</h1>
        <p className="text-sm text-slate-600 mt-1">
          Discover Maharashtra Government & Thane Municipal Corporation schemes in English, मराठी, and हिंदी.
        </p>
      </div>

      {/* Eligibility Checker */}
      <form onSubmit={checkEligibility} className="card p-5 bg-gradient-to-r from-civic-50/80 to-white border-civic-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="sm:col-span-2 lg:col-span-6 flex items-center justify-between">
          <div className="text-xs font-extrabold uppercase tracking-wider text-civic-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-saffron-600" />
            Instant Eligibility Checker
          </div>
          {filteredByElig && (
            <button type="button" onClick={load} className="text-xs font-semibold text-civic-700 hover:underline">
              Reset & Show All
            </button>
          )}
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Age (Years)</label>
          <input type="number" min={0} max={110} value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 32" className="input-field !py-2 mt-1 text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Annual Income (₹)</label>
          <input type="number" min={0} step={25000} value={income} onChange={(e) => setIncome(e.target.value)} placeholder="e.g. 200000" className="input-field !py-2 mt-1 text-xs" />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Gender</label>
          <select value={gender} onChange={(e) => setGender(e.target.value as any)} className="input-field !py-2 mt-1 text-xs">
            <option value="ALL">Any</option>
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
          </select>
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Category / Group</label>
          <select value={group} onChange={(e) => setGroup(e.target.value)} className="input-field !py-2 mt-1 text-xs">
            <option value="ALL">General Citizen</option>
            <option value="WOMEN">Women</option>
            <option value="STUDENT">Student</option>
            <option value="VENDOR">Street Vendor</option>
            <option value="SENIOR">Senior Citizen (60+)</option>
            <option value="DIVYANG">Divyang (PwD)</option>
          </select>
        </div>
        <div className="lg:col-span-2">
          <button type="submit" className="btn-primary w-full !py-2 !text-xs">
            Check Eligible Schemes
          </button>
        </div>
      </form>

      {/* Filter & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                cat === c ? 'bg-civic-800 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex gap-2"
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search schemes..." className="input-field !py-1.5 !w-52 text-xs" />
          <button type="submit" className="btn-secondary !py-1.5 !px-3 !text-xs"><Search className="w-3.5 h-3.5" /></button>
        </form>
      </div>

      {/* Scheme Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {schemes.map((s) => (
          <div key={s.id} className="card p-5 flex flex-col justify-between gap-4 hover:border-civic-300 transition">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase">
                <span className="rounded bg-civic-50 text-civic-800 px-2 py-0.5">{s.category}</span>
                <span className="text-slate-400 inline-flex items-center gap-1 tabular-nums"><Users className="w-3 h-3" /> {s.interest_count} interested</span>
              </div>
              <h3 className="text-base font-extrabold text-civic-900 leading-snug">{localized(s as any, 'title', lang)}</h3>
              <p className="text-[11px] font-medium text-slate-500">{s.department}</p>
              <p className="text-xs text-slate-600 leading-relaxed">{localized(s as any, 'summary', lang)}</p>
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800">
                {localized(s as any, 'benefit', lang)}
              </div>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setSelected(s);
                  if (user) {
                    setAppName(user.full_name);
                    setAppPhone(user.phone);
                  }
                }}
                className="btn-primary flex-1 !py-2 !text-xs"
              >
                Eligibility & Apply
              </button>
              <Link to="/setu" className="btn-secondary !py-2 !px-2.5 !text-xs" title="Book Setu help">
                <CalendarCheck className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
        {!schemes.length && (
          <div className="col-span-full card p-12 text-center text-sm text-slate-500">
            No schemes match the selected filters. Try resetting the eligibility criteria.
          </div>
        )}
      </div>

      {/* Scheme Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-civic-950/50 backdrop-blur-[2px]">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded bg-civic-50 text-civic-800 px-2 py-0.5 text-[10px] font-bold uppercase">{selected.category}</span>
                <h2 className="text-xl font-extrabold text-civic-900 mt-1">{localized(selected as any, 'title', lang)}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{selected.department}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-800"><X className="w-5 h-5" /></button>
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-bold text-emerald-900">
              Benefit: {localized(selected as any, 'benefit', lang)}
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{localized(selected as any, 'summary', lang)}</p>

            <div>
              <h3 className="label-field">Eligibility Criteria</h3>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {selected.eligibility.map((e) => (
                  <li key={e} className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> {e}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="label-field">Required Documents</h3>
              <div className="flex flex-wrap gap-1.5">
                {selected.documents.map((d) => (
                  <span key={d} className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700">{d}</span>
                ))}
              </div>
            </div>

            <form onSubmit={submitInterest} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-civic-900">Register Interest / Request Setu Callback</h3>
              <input required value={appName} onChange={(e) => setAppName(e.target.value)} placeholder="Your full name" className="input-field !py-2 text-xs" />
              <input required maxLength={10} value={appPhone} onChange={(e) => setAppPhone(e.target.value.replace(/\D/g, ''))} placeholder="10-digit mobile number" className="input-field !py-2 text-xs tabular-nums" />
              <div className="flex gap-2">
                <button type="submit" disabled={saving} className="btn-accent flex-1 !py-2 !text-xs">
                  {saving ? 'Saving...' : 'Submit Interest'}
                </button>
                <Link to="/setu" className="btn-secondary !py-2 !text-xs">Book Setu Slot</Link>
              </div>
            </form>

            {selected.apply_url && (
              <a href={selected.apply_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold text-civic-700 hover:underline">
                Official Government Portal <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
