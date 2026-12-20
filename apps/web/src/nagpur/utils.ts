import type { NagpurComplaint, NagpurDistrictCode, NagpurStatus } from './types';
import { NAGPUR_CATEGORIES, NAGPUR_DISTRICTS } from './config';

export const NAGPUR_STATUS_LABELS: Record<NagpurStatus, string> = {
  SUBMITTED: 'Submitted',
  ASSIGNED: 'Assigned',
  VERIFIED: 'On-site verified',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REOPENED: 'Reopened',
  REJECTED: 'Rejected',
};

export function districtByCode(code: NagpurDistrictCode) {
  return NAGPUR_DISTRICTS.find((district) => district.code === code) || NAGPUR_DISTRICTS[0];
}

export function categoryByCode(code: string) {
  return NAGPUR_CATEGORIES.find((category) => category.code === code) || NAGPUR_CATEGORIES[NAGPUR_CATEGORIES.length - 1];
}

export function formatNagpurDate(value: string | null | undefined, includeTime = true) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function formatNagpurDateOnly(value: string | null | undefined) {
  return formatNagpurDate(value, false);
}

export function slaInfo(complaint: NagpurComplaint) {
  const closed = ['RESOLVED', 'CLOSED', 'REJECTED'].includes(complaint.status);
  const remaining = new Date(complaint.slaDueAt).getTime() - Date.now();
  if (closed) return { label: 'SLA met', tone: 'emerald', remaining: 0 };
  if (complaint.slaBreached || remaining <= 0) return { label: 'SLA breached', tone: 'rose', remaining };
  const used = 1 - remaining / (complaint.slaHours * 3600 * 1000);
  if (used >= 0.75) return { label: 'At risk', tone: 'amber', remaining };
  return { label: 'On track', tone: 'sky', remaining };
}

export function formatSlaRemaining(complaint: NagpurComplaint) {
  const { remaining, label } = slaInfo(complaint);
  if (label === 'SLA met') return label;
  const absolute = Math.abs(remaining);
  const hours = Math.floor(absolute / 3600000);
  const minutes = Math.floor((absolute % 3600000) / 60000);
  const duration = hours >= 1 ? `${hours}h ${minutes}m` : `${Math.max(1, minutes)}m`;
  return remaining < 0 ? `${label} · ${duration} overdue` : `${label} · ${duration} left`;
}

export function statusTone(status: NagpurStatus) {
  switch (status) {
    case 'RESOLVED':
    case 'CLOSED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'IN_PROGRESS':
    case 'VERIFIED':
      return 'bg-cyan-50 text-cyan-700 border-cyan-200';
    case 'REOPENED':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'REJECTED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'ASSIGNED':
      return 'bg-violet-50 text-violet-700 border-violet-200';
    default:
      return 'bg-blue-50 text-blue-700 border-blue-200';
  }
}

export function priorityTone(priority: string) {
  switch (priority) {
    case 'CRITICAL':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'HIGH':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'LOW':
      return 'bg-slate-50 text-slate-600 border-slate-200';
    default:
      return 'bg-amber-50 text-amber-700 border-amber-200';
  }
}

export function downloadCsv(filename: string, rows: Array<Record<string, string | number | undefined>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (value: string | number | undefined) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((row) => headers.map((header) => escape(row[header])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function nearestDistrict(lat: number, lng: number): NagpurDistrictCode {
  let nearest = NAGPUR_DISTRICTS[0];
  let distance = Infinity;
  for (const district of NAGPUR_DISTRICTS) {
    const delta = (district.lat - lat) ** 2 + (district.lng - lng) ** 2;
    if (delta < distance) {
      distance = delta;
      nearest = district;
    }
  }
  return nearest.code;
}

export function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
