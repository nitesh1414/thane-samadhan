import type { ComplaintPriority, ComplaintStatus, GoogleLanguageOption, ParsedQr, TranslatorLanguage, UserRole } from './types';

export const NAGPUR_CENTER = {
  lat: 21.1458,
  lng: 79.0882,
  zoom: 11,
};

// Only the Divisional Commissioner Office landline below was verified from the
// official directory. A production WhatsApp number must be configured separately.
export const NAGPUR_HELPLINE = '0712-2532123';
export const WHATSAPP_DISPLAY_NUMBER = 'Official WhatsApp number not configured';
export const WHATSAPP_LINK_NUMBER = '';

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

// Sandbox identities only. These phone numbers are demonstration credentials,
// not verified personal contact details for the named officeholders.
export const DEMO_ACCOUNTS = [
  {
    label: 'Citizen (Priya Kulkarni)',
    role: 'CITIZEN' as UserRole,
    phone: '9120111222',
    ward: 'Nagpur district',
  },
  {
    label: 'Field Staff (Aarav Deshpande)',
    role: 'FIELD_STAFF' as UserRole,
    phone: '9120333401',
    ward: 'Nagpur district',
  },
  {
    label: 'District Coordinator (Amit Rao)',
    role: 'WARD_OFFICER' as UserRole,
    phone: '9120555601',
    ward: 'Nagpur district',
  },
  {
    label: 'Commissioner demo login',
    role: 'COMMISSIONER' as UserRole,
    phone: '9120999001',
    ward: 'Nagpur Division',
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

export const DEFAULT_TRANSLATOR_LANGUAGES: TranslatorLanguage[] = [
  { code: 'en', name: 'English', native_name: 'English', is_default: 1, sort_order: 1 },
  { code: 'mr', name: 'Marathi', native_name: 'मराठी', is_default: 0, sort_order: 2 },
  { code: 'hi', name: 'Hindi', native_name: 'हिंदी', is_default: 0, sort_order: 3 },
];

export const GOOGLE_TRANSLATE_CATALOG: GoogleLanguageOption[] = [
  // Indian languages
  { code: 'en', name: 'English', native_name: 'English', region: 'India' },
  { code: 'mr', name: 'Marathi', native_name: 'मराठी', region: 'India' },
  { code: 'hi', name: 'Hindi', native_name: 'हिंदी', region: 'India' },
  { code: 'gu', name: 'Gujarati', native_name: 'ગુજરાતી', region: 'India' },
  { code: 'ta', name: 'Tamil', native_name: 'தமிழ்', region: 'India' },
  { code: 'te', name: 'Telugu', native_name: 'తెలుగు', region: 'India' },
  { code: 'kn', name: 'Kannada', native_name: 'ಕನ್ನಡ', region: 'India' },
  { code: 'ml', name: 'Malayalam', native_name: 'മലയാളം', region: 'India' },
  { code: 'bn', name: 'Bengali', native_name: 'বাংলা', region: 'India' },
  { code: 'pa', name: 'Punjabi', native_name: 'ਪੰਜਾਬੀ', region: 'India' },
  { code: 'ur', name: 'Urdu', native_name: 'اردو', region: 'India' },
  { code: 'or', name: 'Odia', native_name: 'ଓଡ଼ିଆ', region: 'India' },
  { code: 'as', name: 'Assamese', native_name: 'অসমীয়া', region: 'India' },
  { code: 'gom', name: 'Konkani', native_name: 'कोंकणी', region: 'India' },
  { code: 'sd', name: 'Sindhi', native_name: 'سنڌي', region: 'India' },
  { code: 'sa', name: 'Sanskrit', native_name: 'संस्कृतम्', region: 'India' },
  { code: 'ne', name: 'Nepali', native_name: 'नेपाली', region: 'India' },
  { code: 'mai', name: 'Maithili', native_name: 'मैथिली', region: 'India' },
  { code: 'doi', name: 'Dogri', native_name: 'डोगरी', region: 'India' },
  { code: 'bho', name: 'Bhojpuri', native_name: 'भोजपुरी', region: 'India' },
  { code: 'mni-Mtei', name: 'Meiteilon (Manipuri)', native_name: 'ꯃꯩꯇꯩꯂꯣꯟ', region: 'India' },
  // Global languages
  { code: 'ar', name: 'Arabic', native_name: 'العربية', region: 'Global' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', native_name: '简体中文', region: 'Global' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', native_name: '繁體中文', region: 'Global' },
  { code: 'fr', name: 'French', native_name: 'Français', region: 'Global' },
  { code: 'de', name: 'German', native_name: 'Deutsch', region: 'Global' },
  { code: 'es', name: 'Spanish', native_name: 'Español', region: 'Global' },
  { code: 'pt', name: 'Portuguese', native_name: 'Português', region: 'Global' },
  { code: 'ru', name: 'Russian', native_name: 'Русский', region: 'Global' },
  { code: 'ja', name: 'Japanese', native_name: '日本語', region: 'Global' },
  { code: 'ko', name: 'Korean', native_name: '한국어', region: 'Global' },
  { code: 'it', name: 'Italian', native_name: 'Italiano', region: 'Global' },
  { code: 'nl', name: 'Dutch', native_name: 'Nederlands', region: 'Global' },
  { code: 'tr', name: 'Turkish', native_name: 'Türkçe', region: 'Global' },
  { code: 'fa', name: 'Persian', native_name: 'فارسی', region: 'Global' },
  { code: 'id', name: 'Indonesian', native_name: 'Bahasa Indonesia', region: 'Global' },
  { code: 'ms', name: 'Malay', native_name: 'Bahasa Melayu', region: 'Global' },
  { code: 'th', name: 'Thai', native_name: 'ไทย', region: 'Global' },
  { code: 'vi', name: 'Vietnamese', native_name: 'Tiếng Việt', region: 'Global' },
  { code: 'pl', name: 'Polish', native_name: 'Polski', region: 'Global' },
  { code: 'uk', name: 'Ukrainian', native_name: 'Українська', region: 'Global' },
  { code: 'sw', name: 'Swahili', native_name: 'Kiswahili', region: 'Global' },
  { code: 'he', name: 'Hebrew', native_name: 'עברית', region: 'Global' },
  { code: 'sv', name: 'Swedish', native_name: 'Svenska', region: 'Global' },
];

export function parseQrPayload(input: string): ParsedQr {
  const raw = (input || '').trim();
  if (!raw) return { raw, kind: 'UNKNOWN', code: '' };

  // Support URLs like https://.../report?qr=NAG360:ASSET:... or /track/NAG-2026-00101
  try {
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      const url = new URL(raw);
      const qrParam = url.searchParams.get('qr');
      if (qrParam) return parseQrPayload(qrParam);
      const trackMatch = url.pathname.match(/\/track\/(NAG-\d{4}-\d+)/i);
      if (trackMatch) return { raw, kind: 'COMPLAINT', code: trackMatch[1].toUpperCase() };
    }
  } catch {
    // Not a URL; continue parsing structured prefix
  }

  const upper = raw.toUpperCase();
  if (upper.startsWith('NAG360:COMPLAINT:')) {
    return { raw, kind: 'COMPLAINT', code: raw.slice('NAG360:COMPLAINT:'.length).trim().toUpperCase() };
  }
  if (upper.startsWith('NAG360:ASSET:')) {
    return { raw, kind: 'ASSET', code: upper };
  }
  if (upper.startsWith('NAG360:TANKER:')) {
    return { raw, kind: 'TANKER', code: raw.slice('NAG360:TANKER:'.length).trim().toUpperCase() };
  }
  if (upper.startsWith('NAG360:SETU:')) {
    return { raw, kind: 'SETU', code: raw.slice('NAG360:SETU:'.length).trim().toUpperCase() };
  }
  if (/^NAG-\d{4}-\d+$/i.test(raw)) {
    return { raw, kind: 'COMPLAINT', code: upper };
  }
  if (/^NAG-[A-Z]{2,4}-[A-Z]{2,6}-\d+$/i.test(raw)) {
    return { raw, kind: 'ASSET', code: `NAG360:ASSET:${upper}` };
  }
  if (/^TNK-(?:NAG-)?\d{4}-\d+$/i.test(raw)) {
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
