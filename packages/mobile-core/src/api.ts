import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

const TOKEN_KEY = 'nagpur360_mobile_token';
const USER_KEY = 'nagpur360_mobile_user';

export function getApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  const fromExtra = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl;
  return (fromEnv || fromExtra || 'http://10.0.2.2:4000').replace(/\/$/, '');
}

export async function getStoredToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function saveMobileSession(token: string, user: unknown): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

export async function getStoredUser<T>(): Promise<T | null> {
  try {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function clearMobileSession(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
  await SecureStore.deleteItemAsync(USER_KEY).catch(() => {});
}

export async function mobileApi<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getStoredToken();
  const isForm = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const url = `${getApiBaseUrl()}${path.startsWith('/api') ? path : `/api/v1${path}`}`;
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return data as T;
}

export async function uploadComplaintPhoto(
  complaintId: number,
  uri: string,
  stage: 'CITIZEN' | 'BEFORE' | 'AFTER',
  coords?: { lat: number; lng: number }
) {
  const fd = new FormData();
  const filename = uri.split('/').pop() || `${stage.toLowerCase()}-${Date.now()}.jpg`;
  fd.append('photo', { uri, name: filename, type: 'image/jpeg' } as any);
  fd.append('stage', stage);
  if (coords) {
    fd.append('lat', String(coords.lat));
    fd.append('lng', String(coords.lng));
  }
  return mobileApi(`/complaints/${complaintId}/photos`, { method: 'POST', body: fd });
}
