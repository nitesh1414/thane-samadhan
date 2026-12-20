import React from 'react';
import { AlertCircle, ArrowRight, FlaskConical, Inbox } from 'lucide-react';
import { CategoryIcon } from '../components/Badges';
import type { NagpurCategory, NagpurPriority, NagpurStatus } from './types';
import { NAGPUR_STATUS_LABELS, priorityTone, statusTone } from './utils';

export function NagpurEmblem({ className = 'w-10 h-10', inverted = false }: { className?: string; inverted?: boolean }) {
  const outer = inverted ? '#FFFFFF' : '#163F70';
  const accent = '#EA6B20';
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" stroke={outer} strokeWidth="2.5" fill={inverted ? 'rgba(255,255,255,.08)' : '#EEF3F8'} />
      <circle cx="24" cy="24" r="18" stroke={accent} strokeWidth="1.5" strokeDasharray="3 2" />
      <path d="M24 9L35 15V24C35 31 30 36.5 24 39C18 36.5 13 31 13 24V15L24 9Z" fill={outer} />
      <path d="M18 30V18L24 14L30 18V30" stroke={inverted ? '#0B1F3A' : '#FFFFFF'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 30V21M24 30V18M28 30V21" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 33H32" stroke={inverted ? '#93C5FD' : '#0E7490'} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function NagpurStatusBadge({ status }: { status: NagpurStatus }) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${statusTone(status)}`}>{NAGPUR_STATUS_LABELS[status]}</span>;
}

export function NagpurPriorityBadge({ priority }: { priority: NagpurPriority }) {
  return <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${priorityTone(priority)}`}>{priority}</span>;
}

export function NagpurCategoryIcon({ category, className = 'w-5 h-5' }: { category: NagpurCategory; className?: string }) {
  return <CategoryIcon icon={category.icon} className={className} />;
}

export function NagpurPageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-saffron-600 mb-1.5">{eyebrow}</div>}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-900 tracking-tight">{title}</h1>
        {description && <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function NagpurDemoNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 ${compact ? 'px-3 py-2 text-[11px]' : 'px-4 py-3 text-xs'}`}>
      <FlaskConical className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
      <span><strong>Demonstration workspace.</strong> Complaints, staff, bookings and operational metrics are sample records stored in this browser; they are not live government records.</span>
    </div>
  );
}

export function NagpurEmptyState({ title = 'No records found', description = 'Try changing the filters or add a new demonstration record.' }: { title?: string; description?: string }) {
  return (
    <div className="card p-10 text-center">
      <Inbox className="w-9 h-9 text-slate-400 mx-auto mb-3" />
      <h3 className="font-bold text-civic-900">{title}</h3>
      <p className="text-xs text-slate-500 mt-1">{description}</p>
    </div>
  );
}

export function NagpurErrorState({ message }: { message: string }) {
  return <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-start gap-2"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />{message}</div>;
}

export function NagpurTextLink({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-xs font-bold text-civic-700 hover:text-saffron-600 transition">{children}<ArrowRight className="w-3.5 h-3.5" /></button>;
}
