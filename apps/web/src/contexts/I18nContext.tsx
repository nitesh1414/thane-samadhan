import React, { createContext, useCallback, useContext, useState } from 'react';
import { translate, type Language } from '@ts360/shared';

interface I18nCtx {
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: string) => string;
}

const Ctx = createContext<I18nCtx>({
  lang: 'en',
  setLang: () => {},
  t: (k) => k,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('ts360_lang');
    return saved === 'mr' || saved === 'hi' ? saved : 'en';
  });

  const setLang = useCallback((l: Language) => {
    setLangState(l);
    localStorage.setItem('ts360_lang', l);
    document.documentElement.lang = l;
  }, []);

  const t = useCallback((key: string) => translate(lang, key), [lang]);

  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  return useContext(Ctx);
}
