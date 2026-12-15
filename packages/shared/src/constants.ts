import type { ComplaintPriority, ComplaintStatus, Language, ParsedQr, UserRole } from './types';

export const THANE_CENTER = {
  lat: 19.2183,
  lng: 72.9781,
  zoom: 12,
};

export const THANE_HELPLINE = '1800-222-108';
export const WHATSAPP_DISPLAY_NUMBER = '+91 22 2533 1590';
export const WHATSAPP_LINK_NUMBER = '912225331590';

export const STAFF_ROLES: UserRole[] = [
  'FIELD_STAFF',
  'WARD_OFFICER',
  'DEPT_OFFICER',
  'ADMIN',
  'COMMISSIONER',
];

export const ADMIN_ROLES: UserRole[] = ['ADMIN', 'COMMISSIONER', 'DEPT_OFFICER', 'WARD_OFFICER'];

export const OFFICER_ROLES: UserRole[] = ['WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER'];

export const OPEN_STATUSES: ComplaintStatus[] = [
  'SUBMITTED',
  'ASSIGNED',
  'VERIFIED',
  'IN_PROGRESS',
  'REOPENED',
];

export const STATUS_COLORS: Record<
  ComplaintStatus,
  { bg: string; text: string; dot: string; border: string; hex: string }
> = {
  SUBMITTED: { bg: '#EFF6FF', text: '#1D4ED8', dot: '#2563EB', border: '#BFDBFE', hex: '#2563EB' },
  ASSIGNED: { bg: '#F5F3FF', text: '#6D28D9', dot: '#7C3AED', border: '#DDD6FE', hex: '#7C3AED' },
  VERIFIED: { bg: '#ECFEFF', text: '#0E7490', dot: '#0891B2', border: '#A5F3FC', hex: '#0891B2' },
  IN_PROGRESS: { bg: '#FFFBEB', text: '#B45309', dot: '#D97706', border: '#FDE68A', hex: '#D97706' },
  RESOLVED: { bg: '#ECFDF5', text: '#047857', dot: '#10B981', border: '#A7F3D0', hex: '#10B981' },
  CLOSED: { bg: '#F1F5F9', text: '#334155', dot: '#64748B', border: '#CBD5E1', hex: '#64748B' },
  REOPENED: { bg: '#FFF7ED', text: '#C2410C', dot: '#EA580C', border: '#FED7AA', hex: '#EA580C' },
  REJECTED: { bg: '#FEF2F2', text: '#B91C1C', dot: '#DC2626', border: '#FECACA', hex: '#DC2626' },
};

export const PRIORITY_COLORS: Record<ComplaintPriority, { bg: string; text: string; hex: string }> = {
  LOW: { bg: '#F1F5F9', text: '#475569', hex: '#64748B' },
  MEDIUM: { bg: '#EFF6FF', text: '#1D4ED8', hex: '#2563EB' },
  HIGH: { bg: '#FFF7ED', text: '#C2410C', hex: '#EA580C' },
  CRITICAL: { bg: '#FEF2F2', text: '#B91C1C', hex: '#DC2626' },
};

export const DEMO_ACCOUNTS = [
  {
    label: 'Citizen (Priya Kulkarni)',
    role: 'CITIZEN' as UserRole,
    phone: '9820111222',
    ward: 'Naupada-Kopri',
  },
  {
    label: 'Field Staff (Rajesh Patil)',
    role: 'FIELD_STAFF' as UserRole,
    phone: '9820333401',
    ward: 'Majhiwada-Manpada',
  },
  {
    label: 'Ward Officer (Suresh Deshmukh)',
    role: 'WARD_OFFICER' as UserRole,
    phone: '9820555601',
    ward: 'Majhiwada-Manpada',
  },
  {
    label: 'Admin / Commissioner (Dr. Meera Joshi)',
    role: 'COMMISSIONER' as UserRole,
    phone: '9820999001',
    ward: 'TMC HQ (All Wards)',
  },
];

export const SETU_TIME_SLOTS = [
  '09:30 - 10:30',
  '10:30 - 11:30',
  '11:30 - 12:30',
  '12:30 - 13:30',
  '14:30 - 15:30',
  '15:30 - 16:30',
  '16:30 - 17:30',
];

export function localized<T extends Record<string, unknown>>(
  item: T | null | undefined,
  field: string,
  lang: Language
): string {
  if (!item) return '';
  const candidate = item[`${field}_${lang}`];
  if (typeof candidate === 'string' && candidate.trim()) return candidate;
  const fallback = item[`${field}_en`];
  if (typeof fallback === 'string') return fallback;
  const plain = item[field];
  return typeof plain === 'string' ? plain : '';
}

export function parseQrPayload(input: string): ParsedQr {
  const raw = (input || '').trim();
  if (!raw) return { raw, kind: 'UNKNOWN', code: '' };

  // Support URLs like https://.../report?qr=TS360:ASSET:... or /track/TMC-2026-00101
  try {
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      const url = new URL(raw);
      const qrParam = url.searchParams.get('qr');
      if (qrParam) return parseQrPayload(qrParam);
      const trackMatch = url.pathname.match(/\/track\/(TMC-\d{4}-\d+)/i);
      if (trackMatch) return { raw, kind: 'COMPLAINT', code: trackMatch[1].toUpperCase() };
    }
  } catch {
    // Not a URL; continue parsing structured prefix
  }

  const upper = raw.toUpperCase();
  if (upper.startsWith('TS360:COMPLAINT:')) {
    return { raw, kind: 'COMPLAINT', code: raw.slice('TS360:COMPLAINT:'.length).trim().toUpperCase() };
  }
  if (upper.startsWith('TS360:ASSET:')) {
    return { raw, kind: 'ASSET', code: upper };
  }
  if (upper.startsWith('TS360:TANKER:')) {
    return { raw, kind: 'TANKER', code: raw.slice('TS360:TANKER:'.length).trim().toUpperCase() };
  }
  if (upper.startsWith('TS360:SETU:')) {
    return { raw, kind: 'SETU', code: raw.slice('TS360:SETU:'.length).trim().toUpperCase() };
  }
  if (/^TMC-\d{4}-\d+$/i.test(raw)) {
    return { raw, kind: 'COMPLAINT', code: upper };
  }
  if (/^TMC-[A-Z]{2,4}-[A-Z]{2,6}-\d+$/i.test(raw)) {
    return { raw, kind: 'ASSET', code: `TS360:ASSET:${upper}` };
  }
  if (/^TNK-\d{4}-\d+$/i.test(raw)) {
    return { raw, kind: 'TANKER', code: upper };
  }
  if (/^SETU-/i.test(raw)) {
    return { raw, kind: 'SETU', code: upper };
  }
  return { raw, kind: 'UNKNOWN', code: raw };
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function computeSlaState(
  slaDueAt: string,
  status: ComplaintStatus,
  slaHours: number
): { label: 'MET' | 'ON_TRACK' | 'AT_RISK' | 'BREACHED'; remainingMs: number; pctUsed: number } {
  if (status === 'RESOLVED' || status === 'CLOSED' || status === 'REJECTED') {
    return { label: 'MET', remainingMs: 0, pctUsed: 100 };
  }
  const due = new Date(slaDueAt).getTime();
  const now = Date.now();
  const remainingMs = due - now;
  const totalMs = Math.max(1, slaHours * 3600 * 1000);
  const pctUsed = Math.min(200, Math.max(0, Math.round(((totalMs - remainingMs) / totalMs) * 100)));
  if (remainingMs <= 0) return { label: 'BREACHED', remainingMs, pctUsed };
  if (pctUsed >= 75) return { label: 'AT_RISK', remainingMs, pctUsed };
  return { label: 'ON_TRACK', remainingMs, pctUsed };
}
