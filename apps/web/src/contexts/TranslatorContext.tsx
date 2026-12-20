import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_TRANSLATOR_LANGUAGES, type TranslatorLanguage } from '@nagpur360/shared';
import { api } from '../lib/api';
import {
  applyGoogleTranslateLanguage,
  getActiveGoogleLang,
  initGoogleTranslateWidget,
  setGoogleLangCookie,
} from '../lib/googleTranslate';
import { useRealtime } from './RealtimeContext';

interface TranslatorCtx {
  languages: TranslatorLanguage[];
  activeLang: string;
  selectLanguage: (code: string) => void;
  refreshLanguages: () => Promise<void>;
  setLanguages: (langs: TranslatorLanguage[]) => void;
  widgetReady: boolean;
}

const Ctx = createContext<TranslatorCtx>({
  languages: DEFAULT_TRANSLATOR_LANGUAGES,
  activeLang: 'en',
  selectLanguage: () => {},
  refreshLanguages: async () => {},
  setLanguages: () => {},
  widgetReady: false,
});

export function TranslatorProvider({ children }: { children: React.ReactNode }) {
  const { subscribe } = useRealtime();
  const [languages, setLanguagesState] = useState<TranslatorLanguage[]>(DEFAULT_TRANSLATOR_LANGUAGES);
  const [activeLang, setActiveLang] = useState<string>(() => getActiveGoogleLang());
  const [widgetReady, setWidgetReady] = useState(false);

  const applyLanguageList = useCallback((list: TranslatorLanguage[]) => {
    const next = list.length ? list : DEFAULT_TRANSLATOR_LANGUAGES;
    setLanguagesState(next);
    const current = getActiveGoogleLang();
    if (current !== 'en' && !next.some((l) => l.code === current)) {
      setGoogleLangCookie('en');
      setActiveLang('en');
      const isTranslated =
        document.documentElement.classList.contains('translated-ltr') ||
        document.documentElement.classList.contains('translated-rtl');
      if (isTranslated) {
        window.location.reload();
      }
    }
  }, []);

  const refreshLanguages = useCallback(async () => {
    try {
      const res = await api<{ languages: TranslatorLanguage[] }>('/public/languages');
      if (Array.isArray(res.languages) && res.languages.length) {
        applyLanguageList(res.languages);
      }
    } catch {
      // Keep default languages if API is temporarily unreachable
    }
  }, [applyLanguageList]);

  useEffect(() => {
    refreshLanguages();
  }, [refreshLanguages]);

  useEffect(() => {
    return subscribe((ev) => {
      if (ev.type === 'LANGUAGES_UPDATED' && Array.isArray(ev.payload?.languages)) {
        applyLanguageList(ev.payload.languages);
      }
    });
  }, [subscribe, applyLanguageList]);

  const codesKey = useMemo(() => languages.map((l) => l.code).join(','), [languages]);

  useEffect(() => {
    const codes = codesKey ? codesKey.split(',') : ['en'];
    return initGoogleTranslateWidget(codes, setWidgetReady);
  }, [codesKey]);

  const selectLanguage = useCallback(
    (code: string) => {
      if (!languages.some((l) => l.code === code)) return;
      setActiveLang(code);
      applyGoogleTranslateLanguage(code);
    },
    [languages]
  );

  const value = useMemo(
    () => ({
      languages,
      activeLang,
      selectLanguage,
      refreshLanguages,
      setLanguages: applyLanguageList,
      widgetReady,
    }),
    [languages, activeLang, selectLanguage, refreshLanguages, applyLanguageList, widgetReady]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTranslator() {
  return useContext(Ctx);
}
