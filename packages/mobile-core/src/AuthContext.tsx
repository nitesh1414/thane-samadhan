import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as Network from 'expo-network';
import { translate, type Language, type User } from '@ts360/shared';
import { clearMobileSession, getStoredUser, saveMobileSession } from './api';
import { getPendingCount, syncOfflineQueue } from './sqlite';
import { registerForPushNotifications } from './notifications';

interface MobileCtx {
  user: User | null;
  ready: boolean;
  lang: Language;
  setLang: (l: Language) => void;
  t: (k: string) => string;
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
  t: (k) => k,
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
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);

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
      setReady(true);
    })();

    const sub = Network.addNetworkStateListener((state) => {
      const online = Boolean(state.isConnected ?? true);
      setIsOnline(online);
      if (online) {
        syncOfflineQueue()
          .then(refreshPending)
          .catch(() => {});
      }
    });
    return () => sub.remove();
  }, [refreshPending]);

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

  const t = useCallback((k: string) => translate(lang, k), [lang]);

  return (
    <Ctx.Provider value={{ user, ready, lang, setLang, t, isOnline, pendingCount, refreshPending, runSync, signIn, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useMobile() {
  return useContext(Ctx);
}
