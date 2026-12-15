import { useEffect, useMemo, useState } from 'react';
import { Globe, Languages, Lock, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { GOOGLE_TRANSLATE_CATALOG, type GoogleLanguageOption, type TranslatorLanguage } from '@ts360/shared';
import { api } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useTranslator } from '../../contexts/TranslatorContext';

export function AdminLanguagesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { setLanguages } = useTranslator();

  const canManage = user?.role === 'ADMIN' || user?.role === 'COMMISSIONER';

  const [enabled, setEnabled] = useState<TranslatorLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<'ALL' | 'India' | 'Global'>('ALL');
  const [custom, setCustom] = useState({ code: '', name: '', native_name: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api<{ languages: TranslatorLanguage[] }>('/admin/languages');
      setEnabled(res.languages || []);
      setLanguages(res.languages || []);
    } catch (err: any) {
      toast(err.message || 'Failed to load languages.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const enabledCodes = useMemo(() => new Set(enabled.map((l) => l.code.toLowerCase())), [enabled]);

  const availableCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GOOGLE_TRANSLATE_CATALOG.filter((item) => {
      if (enabledCodes.has(item.code.toLowerCase())) return false;
      if (regionFilter !== 'ALL' && item.region !== regionFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.native_name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
      );
    });
  }, [enabledCodes, regionFilter, search]);

  const addLanguage = async (opt: { code: string; name: string; native_name: string }) => {
    setBusyCode(opt.code);
    try {
      const res = await api<{ language: TranslatorLanguage; languages: TranslatorLanguage[] }>('/admin/languages', {
        method: 'POST',
        body: JSON.stringify({
          code: opt.code.trim(),
          name: opt.name.trim(),
          native_name: opt.native_name.trim() || opt.name.trim(),
        }),
      });
      setEnabled(res.languages);
      setLanguages(res.languages);
      toast(`Added ${res.language.name} (${res.language.code}) to Google Translator.`);
    } catch (err: any) {
      toast(err.message || 'Could not add language.', 'error');
    } finally {
      setBusyCode(null);
    }
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custom.code.trim() || !custom.name.trim()) return;
    await addLanguage(custom);
    setCustom({ code: '', name: '', native_name: '' });
  };

  const deleteLanguage = async (lang: TranslatorLanguage) => {
    setBusyCode(lang.code);
    try {
      const res = await api<{ languages: TranslatorLanguage[] }>(`/admin/languages/${encodeURIComponent(lang.code)}`, {
        method: 'DELETE',
      });
      setEnabled(res.languages);
      setLanguages(res.languages);
      toast(`Removed ${lang.name} (${lang.code}) from Google Translator.`);
    } catch (err: any) {
      toast(err.message || 'Could not delete language.', 'error');
    } finally {
      setBusyCode(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-civic-900 tracking-tight flex items-center gap-2">
            <Languages className="w-6 h-6 text-saffron-600" />
            Google Translator Languages
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Control which languages appear in the portal&apos;s Google Translate switcher. Changes sync live across all citizen and admin sessions.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-civic-50 border border-civic-200 px-3 py-1.5 text-xs font-semibold text-civic-800">
          <Globe className="w-3.5 h-3.5" />
          {enabled.length} Active {enabled.length === 1 ? 'Language' : 'Languages'}
        </div>
      </div>

      {!canManage && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          You are viewing in read-only mode. Only <strong>Admin</strong> or <strong>Commissioner</strong> accounts can add or delete translator languages.
        </div>
      )}

      {/* Active languages */}
      <div className="card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-civic-900">Enabled Languages</h2>
          <span className="text-[11px] text-slate-500">Source language: English (en)</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading languages...</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {enabled.map((lang) => {
              const isDefault = Boolean(lang.is_default);
              return (
                <div key={lang.code} className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50/70">
                  <div className="flex items-center gap-3 min-w-0 notranslate">
                    <span className="inline-flex items-center justify-center rounded-md bg-civic-900 text-white font-mono text-[11px] font-bold px-2 py-1 min-w-[48px]">
                      {lang.code}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{lang.native_name}</div>
                      <div className="text-xs text-slate-500 truncate">{lang.name}</div>
                    </div>
                    {isDefault && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        <ShieldCheck className="w-3 h-3" />
                        Default Source
                      </span>
                    )}
                  </div>

                  {canManage && (
                    isDefault ? (
                      <span className="text-[11px] text-slate-400 font-medium">Required</span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyCode === lang.code}
                        onClick={() => deleteLanguage(lang)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {busyCode === lang.code ? 'Removing...' : 'Delete'}
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {canManage && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Catalog picker */}
          <div className="lg:col-span-8 card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-civic-900">Add from Google Translate Catalog</h2>
                <p className="text-[11px] text-slate-500 mt-0.5">Select any Indian regional or international language supported by Google Translate.</p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                {(['ALL', 'India', 'Global'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRegionFilter(r)}
                    className={`px-2.5 py-1 rounded-md transition ${
                      regionFilter === r ? 'bg-civic-800 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r === 'ALL' ? 'All' : r}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by language name, native script, or ISO code (e.g. Gujarati, ta, ar)..."
                className="input-field !py-2 pl-9 text-xs"
              />
            </div>

            {availableCatalog.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No matching languages available to add. Use the custom language form to add another Google Translate code.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
                {availableCatalog.map((item: GoogleLanguageOption) => (
                  <div
                    key={item.code}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 hover:border-civic-400 hover:bg-civic-50/40 transition"
                  >
                    <div className="min-w-0 notranslate">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {item.native_name} <span className="font-normal text-slate-500">· {item.name}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">{item.code}</div>
                    </div>
                    <button
                      type="button"
                      disabled={busyCode === item.code}
                      onClick={() => addLanguage(item)}
                      className="inline-flex items-center gap-1 rounded-md bg-civic-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-civic-700 transition shrink-0 disabled:opacity-50"
                    >
                      <Plus className="w-3 h-3" />
                      {busyCode === item.code ? 'Adding...' : 'Add'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Custom ISO code form */}
          <form onSubmit={handleAddCustom} className="lg:col-span-4 card p-5 space-y-3.5 h-fit">
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-civic-900">Add Custom Language Code</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Add any other ISO-639 / BCP-47 code supported by Google Translate (e.g. <code className="font-mono">el</code>, <code className="font-mono">vi</code>, <code className="font-mono">zh-CN</code>).
              </p>
            </div>
            <div>
              <label className="label-field">Google Translate Code *</label>
              <input
                required
                value={custom.code}
                onChange={(e) => setCustom({ ...custom, code: e.target.value })}
                placeholder="e.g. gu or zh-CN"
                pattern="[a-zA-Z]{2,3}(-[a-zA-Z]{2,4})?"
                className="input-field !py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="label-field">English Name *</label>
              <input
                required
                value={custom.name}
                onChange={(e) => setCustom({ ...custom, name: e.target.value })}
                placeholder="e.g. Gujarati"
                className="input-field !py-2 text-xs"
              />
            </div>
            <div>
              <label className="label-field">Native Display Name</label>
              <input
                value={custom.native_name}
                onChange={(e) => setCustom({ ...custom, native_name: e.target.value })}
                placeholder="e.g. ગુજરાતી"
                className="input-field !py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={Boolean(busyCode) || !custom.code.trim() || !custom.name.trim()}
              className="btn-accent w-full !py-2 !text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Language
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
