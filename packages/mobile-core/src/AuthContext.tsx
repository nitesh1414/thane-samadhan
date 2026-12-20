import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as Network from 'expo-network';
import { DEFAULT_TRANSLATOR_LANGUAGES, type Language, type TranslatorLanguage, type User } from '@nagpur360/shared';
import { clearMobileSession, getStoredUser, mobileApi, saveMobileSession } from './api';
import { getPendingCount, syncOfflineQueue } from './sqlite';
import { registerForPushNotifications } from './notifications';

interface MobileCtx {
  user: User | null;
  ready: boolean;
  lang: Language;
  setLang: (l: Language) => void;
  languages: TranslatorLanguage[];
  isOnline: boolean;
  pendingCount: number;
  refreshPending: () => Promise<void>;
  runSync: () => Promise<{ synced: number; photosSynced: number; failed: number }>;
  signIn: (token: string, user: User) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<MobileCtx>({
  user: null,
  ready: false,
  lang: 'en',
  setLang: () => {},
  languages: DEFAULT_TRANSLATOR_LANGUAGES,
  isOnline: true,
  pendingCount: 0,
  refreshPending: async () => {},
  runSync: async () => ({ synced: 0, photosSynced: 0, failed: 0 }),
  signIn: async () => {},
  signOut: async () => {},
});

export function MobileProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState<Language>('en');
  const [languages, setLanguages] = useState<TranslatorLanguage[]>(DEFAULT_TRANSLATOR_LANGUAGES);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);

  const refreshLanguages = useCallback(async () => {
    try {
      const res = await mobileApi<{ languages: TranslatorLanguage[] }>('/public/languages');
      if (Array.isArray(res.languages) && res.languages.length) {
        setLanguages(res.languages);
        setLang((cur) => (res.languages.some((l) => l.code === cur) ? cur : 'en'));
      }
    } catch {
      // keep cached defaults while offline
    }
  }, []);

  const refreshPending = useCallback(async () => {
    const counts = await getPendingCount().catch(() => ({ total: 0 }));
    setPendingCount(counts.total);
  }, []);

  const runSync = useCallback(async () => {
    const res = await syncOfflineQueue();
    await refreshPending();
    return res;
  }, [refreshPending]);

  useEffect(() => {
    (async () => {
      const saved = await getStoredUser<User>();
      if (saved) {
        setUser(saved);
        if (saved.preferred_lang) setLang(saved.preferred_lang);
      }
      const net = await Network.getNetworkStateAsync().catch(() => ({ isConnected: true }));
      setIsOnline(Boolean(net.isConnected ?? true));
      await refreshPending();
      await refreshLanguages();
      setReady(true);
    })();

    const sub = Network.addNetworkStateListener((state) => {
      const online = Boolean(state.isConnected ?? true);
      setIsOnline(online);
      if (online) {
        refreshLanguages().catch(() => {});
        syncOfflineQueue()
          .then(refreshPending)
          .catch(() => {});
      }
    });
    return () => sub.remove();
  }, [refreshPending, refreshLanguages]);

  const signIn = useCallback(async (token: string, u: User) => {
    await saveMobileSession(token, u);
    setUser(u);
    if (u.preferred_lang) setLang(u.preferred_lang);
    registerForPushNotifications().catch(() => {});
  }, []);

  const signOut = useCallback(async () => {
    await clearMobileSession();
    setUser(null);
  }, []);

  return (
    <Ctx.Provider value={{ user, ready, lang, setLang, languages, isOnline, pendingCount, refreshPending, runSync, signIn, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useMobile() {
  return useContext(Ctx);
}
