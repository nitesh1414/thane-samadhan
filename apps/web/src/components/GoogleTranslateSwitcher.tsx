import { Globe } from 'lucide-react';
import { useTranslator } from '../contexts/TranslatorContext';

export function GoogleTranslateSwitcher({ compact = false, dark = false }: { compact?: boolean; dark?: boolean }) {
  const { languages, activeLang, selectLanguage } = useTranslator();

  return (
    <label
      className={`notranslate inline-flex items-center gap-1.5 rounded-md border transition ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${
        dark
          ? 'border-white/25 bg-white/10 text-white hover:bg-white/15'
          : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200/70'
      }`}
      title="Translate page with Google Translate"
    >
      <Globe className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} shrink-0 ${dark ? 'text-amber-300' : 'text-civic-700'}`} />
      <select
        aria-label="Translate page using Google Translate"
        value={activeLang}
        onChange={(e) => selectLanguage(e.target.value)}
        className={`notranslate bg-transparent font-semibold focus:outline-none cursor-pointer pr-0.5 ${
          dark ? 'text-white' : 'text-slate-800'
        }`}
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code} className="notranslate text-slate-900 bg-white">
            {lang.native_name !== lang.name ? `${lang.native_name} (${lang.name})` : lang.name}
          </option>
        ))}
      </select>
    </label>
  );
}
