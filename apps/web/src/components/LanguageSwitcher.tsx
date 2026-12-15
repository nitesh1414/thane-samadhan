import type { Language } from '@ts360/shared';
import { useI18n } from '../contexts/I18nContext';

const OPTIONS: Array<{ code: Language; label: string }> = [
  { code: 'en', label: 'EN' },
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिंदी' },
];

export function LanguageSwitcher({ compact = false, dark = false }: { compact?: boolean; dark?: boolean }) {
  const { lang, setLang } = useI18n();
  return (
    <div
      className={`inline-flex items-center rounded-md p-0.5 border ${
        dark ? 'border-white/20 bg-white/10' : 'border-slate-200 bg-slate-100'
      }`}
      role="group"
      aria-label="Language switcher"
    >
      {OPTIONS.map((opt) => {
        const active = lang === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLang(opt.code)}
            className={`rounded px-2 ${compact ? 'py-0.5 text-[11px]' : 'py-1 text-xs'} font-semibold transition ${
              active
                ? dark
                  ? 'bg-white text-civic-900 shadow-sm'
                  : 'bg-civic-800 text-white shadow-sm'
                : dark
                ? 'text-white/80 hover:text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
