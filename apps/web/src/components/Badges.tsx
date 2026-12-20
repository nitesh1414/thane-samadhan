import {
  AlertTriangle,
  Building2,
  CloudRain,
  Construction,
  Droplets,
  Globe,
  Lightbulb,
  MessageCircle,
  Phone,
  QrCode,
  Smartphone,
  TrafficCone,
  Trash2,
  Trees,
  Waves,
} from 'lucide-react';
import {
  computeSlaState,
  PRIORITY_COLORS,
  STATUS_COLORS,
  type ComplaintChannel,
  type ComplaintPriority,
  type ComplaintStatus,
} from '@nagpur360/shared';
import { formatDurationMs } from '../lib/format';

const STATUS_LABELS: Record<ComplaintStatus, string> = {
  SUBMITTED: 'Submitted',
  ASSIGNED: 'Assigned',
  VERIFIED: 'On-Site Verified',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  REOPENED: 'Reopened',
  REJECTED: 'Rejected',
};

const PRIORITY_LABELS: Record<ComplaintPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

const SLA_LABELS: Record<string, string> = {
  MET: 'SLA Met',
  ON_TRACK: 'On Track',
  AT_RISK: 'At Risk',
  BREACHED: 'SLA Breached',
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const st = STATUS_COLORS[status] || STATUS_COLORS.SUBMITTED;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{ backgroundColor: st.bg, color: st.text, borderColor: st.border }}
    >
      <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: st.dot }} />
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: ComplaintPriority }) {
  const pr = PRIORITY_COLORS[priority] || PRIORITY_COLORS.MEDIUM;
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap"
      style={{ backgroundColor: pr.bg, color: pr.text }}
    >
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}

export function SlaBadge({
  slaDueAt,
  status,
  slaHours,
  showTime = true,
}: {
  slaDueAt: string;
  status: ComplaintStatus;
  slaHours: number;
  showTime?: boolean;
}) {
  const info = computeSlaState(slaDueAt, status, slaHours);
  const styles =
    info.label === 'MET'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : info.label === 'BREACHED'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : info.label === 'AT_RISK'
      ? 'bg-orange-50 text-orange-700 border-orange-200'
      : 'bg-sky-50 text-sky-700 border-sky-200';
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums whitespace-nowrap ${styles}`}>
      {info.label === 'BREACHED' && <AlertTriangle className="w-3 h-3" />}
      <span>{SLA_LABELS[info.label] || info.label}</span>
      {showTime && info.label !== 'MET' && (
        <span className="opacity-80">
          · {info.remainingMs < 0 ? `+${formatDurationMs(info.remainingMs)}` : `${formatDurationMs(info.remainingMs)} left`}
        </span>
      )}
    </span>
  );
}

export function ChannelBadge({ channel }: { channel: ComplaintChannel }) {
  const Icon =
    channel === 'WHATSAPP'
      ? MessageCircle
      : channel === 'QR'
      ? QrCode
      : channel === 'MOBILE'
      ? Smartphone
      : channel === 'HELPLINE'
      ? Phone
      : Globe;
  return (
    <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
      <Icon className="w-3 h-3 text-slate-500" />
      {channel}
    </span>
  );
}

export function CategoryIcon({ icon, className = 'w-5 h-5' }: { icon: string; className?: string }) {
  switch (icon) {
    case 'construction':
      return <Construction className={className} />;
    case 'cloud-rain':
      return <CloudRain className={className} />;
    case 'trash-2':
      return <Trash2 className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'lightbulb':
      return <Lightbulb className={className} />;
    case 'traffic-cone':
      return <TrafficCone className={className} />;
    case 'waves':
      return <Waves className={className} />;
    case 'trees':
      return <Trees className={className} />;
    default:
      return <Building2 className={className} />;
  }
}
