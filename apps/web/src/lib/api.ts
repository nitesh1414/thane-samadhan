const TOKEN_KEY = 'nagpur360_access_token';
const REFRESH_KEY = 'nagpur360_refresh_token';
const USER_KEY = 'nagpur360_user';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api(?:\/v1)?$/i, '');

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/api') ? path : `/api/v1${path.startsWith('/') ? path : `/${path}`}`;
  return `${API_BASE_URL}${normalized}`;
}

export function assetUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/uploads/') || url.startsWith('/api/')) {
    return `${API_BASE_URL}${url}`;
  }
  return url;
}

export function getWsUrl(): string {
  const explicit = (import.meta.env.VITE_WS_URL || '').trim();
  if (explicit) return explicit;
  if (API_BASE_URL) {
    const wsBase = API_BASE_URL.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
    return `${wsBase}/ws`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveSession(accessToken: string, refreshToken: string | undefined, user: unknown) {
  localStorage.setItem(TOKEN_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getSavedUser<T>(): T | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const isForm = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(apiUrl(path), {
    ...options,
    headers,
  });

  const ct = (res.headers.get('content-type') || '').toLowerCase();
  const isJson = ct.includes('application/json') || ct.includes('+json');
  let data: unknown = null;
  if (isJson) {
    try {
      data = await res.json();
    } catch {
      if (res.ok) {
        throw new ApiError('Invalid JSON response from API.', res.status || 502);
      }
      data = {};
    }
  } else {
    data = await res.text();
  }
  if (!res.ok) {
    const msg = (data && typeof data === 'object' && (data as any).error) || `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, data);
  }
  if (!isJson && res.status !== 204) {
    throw new ApiError(
      `API returned unexpected content (${ct || 'unknown'}) instead of JSON. Set VITE_API_BASE_URL when frontend and backend are on separate servers.`,
      res.status || 502,
      data
    );
  }
  return data as T;
}

export async function downloadWithAuth(path: string, filename: string) {
  const token = getToken();
  const res = await fetch(apiUrl(path), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!res.ok || ct.includes('text/html')) throw new Error('Export failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
