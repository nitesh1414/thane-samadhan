import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Droplets,
  FilePlus2,
  HeartHandshake,
  MapPin,
  MessageCircle,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { Category } from '@ts360/shared';
import { api } from '../../lib/api';
import { CategoryIcon } from '../../components/Badges';

interface PublicStats {
  total_complaints: number;
  resolved_complaints: number;
  open_complaints: number;
  sla_compliance_pct: number;
  avg_resolution_hours: number;
  active_tankers: number;
  upcoming_setu: number;
  wards_covered: number;
}

export function HomePage() {
  const navigate = useNavigate();
  const [ticket, setTicket] = useState('');
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    api<PublicStats>('/public/stats').then((r) => r && typeof r === 'object' && setStats(r)).catch(() => {});
    api<{ categories: Category[] }>('/public/categories').then((r) => Array.isArray(r?.categories) && setCategories(r.categories)).catch(() => {});
  }, []);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = ticket.trim().toUpperCase();
    if (!cleaned) {
      navigate('/track');
      return;
    }
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  const services = [
    { to: '/report', icon: FilePlus2, color: 'bg-saffron-50 text-saffron-600', title: 'Report Civic Issue', desc: 'Upload photos, pin GPS location, auto-route to your ward with SLA deadline.' },
    { to: '/track', icon: Search, color: 'bg-blue-50 text-blue-700', title: 'Track Complaint', desc: 'Real-time timeline, field verification proof, before & after photos, feedback.' },
    { to: '/qr', icon: QrCode, color: 'bg-civic-50 text-civic-800', title: 'QR-Based Reporting', desc: 'Scan municipal QR codes on waste bins, poles, bus stops, and tanker points.' },
    { to: '/tankers', icon: Droplets, color: 'bg-cyan-50 text-cyan-700', title: 'Water Tanker Tracker', desc: 'Track live TMC water tankers, request supply, verify delivery via QR & OTP.' },
    { to: '/setu', icon: CalendarCheck, color: 'bg-emerald-50 text-emerald-700', title: 'Setu Appointments', desc: 'Book timed token slots for income, domicile, birth, and municipal certificates.' },
    { to: '/schemes', icon: HeartHandshake, color: 'bg-violet-50 text-violet-700', title: 'Welfare Schemes', desc: 'Explore Maharashtra & TMC citizen schemes and check instant eligibility.' },
  ];

  return (
    <div>
      {/* Civic Hero Section */}
      <section className="relative overflow-hidden bg-civic-950">
        <img
          src="/images/thane-hero.jpg"
          alt="Thane lakeside promenade"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(7,20,38,0.93) 0%, rgba(11,31,58,0.82) 48%, rgba(11,31,58,0.28) 100%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/12 backdrop-blur-sm border border-white/20 px-3.5 py-1 text-xs font-semibold text-amber-200">
              <MapPin className="w-3.5 h-3.5 text-saffron-500" />
              Digital Thane · Smart Civic Governance · 9 Prabhaag Samitis
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.12]">
              Your Civic Voice, Resolved in 360°
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
              Report potholes, waterlogging, sanitation, streetlights, and municipal issues with GPS, photos, QR scan, or WhatsApp. Track live ward-level resolution with guaranteed SLAs.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/report" className="btn-accent !px-5 !py-3 !text-sm shadow-lg">
                <FilePlus2 className="w-4 h-4" />
                Report a Civic Issue
              </Link>
              <Link to="/qr" className="inline-flex items-center gap-2 rounded-lg bg-white/12 hover:bg-white/20 backdrop-blur border border-white/25 px-4 py-3 text-sm font-semibold text-white transition">
                <QrCode className="w-4 h-4" />
                Scan Municipal QR
              </Link>
              <Link to="/whatsapp" className="inline-flex items-center gap-2 rounded-lg bg-emerald-600/90 hover:bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition">
                <MessageCircle className="w-4 h-4" />
                WhatsApp Bot
              </Link>
            </div>

            {/* Inline Quick Ticket Tracker */}
            <form onSubmit={handleTrack} className="pt-3 max-w-lg">
              <div className="flex rounded-xl bg-white p-1.5 shadow-xl">
                <div className="flex-1 flex items-center pl-3">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={ticket}
                    onChange={(e) => setTicket(e.target.value)}
                    placeholder="Enter ticket number (e.g. TMC-2026-00101)"
                    className="w-full px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn-primary !rounded-lg !px-4 !py-2 !text-xs sm:!text-sm shrink-0">
                  Track Status
                </button>
              </div>
              <div className="mt-2 text-[11px] text-slate-300 flex items-center gap-2 flex-wrap">
                <span>Try live ticket:</span>
                {['TMC-2026-00101', 'TMC-2026-00102', 'TMC-2026-00104'].map((code) => (
                  <Link key={code} to={`/track/${code}`} className="font-mono underline decoration-white/40 hover:text-amber-300">
                    {code}
                  </Link>
                ))}
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Live Citywide KPI Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8 relative z-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Resolved Cases', value: stats ? `${stats.resolved_complaints} / ${stats.total_complaints}` : '—', sub: `${stats?.open_complaints ?? 0} currently active`, icon: CheckCircle2, accent: 'text-emerald-600' },
            { label: 'SLA Compliance', value: stats ? `${stats.sla_compliance_pct}%` : '—', sub: 'Automated escalation active', icon: ShieldCheck, accent: 'text-civic-700' },
            { label: 'Avg Resolution', value: stats ? `${stats.avg_resolution_hours} hrs` : '—', sub: 'Verified resolution cycle', icon: Clock, accent: 'text-saffron-600' },
            { label: 'Active Water Tankers', value: stats ? `${stats.active_tankers}` : '—', sub: `${stats?.upcoming_setu ?? 0} Setu tokens booked`, icon: Droplets, accent: 'text-cyan-700' },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="card p-4 sm:p-5 flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{k.label}</div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-civic-900 tabular-nums mt-1">{k.value}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{k.sub}</div>
                </div>
                <div className={`p-2 rounded-lg bg-slate-50 ${k.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Essential Civic Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold text-civic-900 tracking-tight">Essential Civic Services</h2>
            <p className="text-sm text-slate-600 mt-1">Unified digital access across all nine Thane Prabhaag Samitis.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((s) => {
            const Icon = s.icon;
            return (
              <Link
                key={s.to}
                to={s.to}
                className="card p-5 group hover:border-civic-300 hover:shadow-elevated transition flex flex-col justify-between"
              >
                <div>
                  <div className={`w-11 h-11 rounded-xl ${s.color} flex items-center justify-center mb-3.5`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-civic-900 group-hover:text-saffron-600 transition">
                    {s.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">{s.desc}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-civic-700 group-hover:translate-x-0.5 transition">
                  Open service <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Quick Report by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-14">
        <div className="mb-5">
          <h2 className="text-xl font-extrabold text-civic-900 tracking-tight">Quick Report by Category</h2>
          <p className="text-sm text-slate-600 mt-0.5">Select an issue type to open the pre-filled reporting form with SLA target.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.code}
              to={`/report?category=${cat.code}`}
              className="card p-3.5 hover:border-saffron-500 hover:bg-saffron-50/30 transition flex items-center gap-3"
            >
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-white"
                style={{ backgroundColor: cat.color }}
              >
                <CategoryIcon icon={cat.icon} className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">{cat.name_en}</div>
                <div className="text-[10px] font-semibold text-slate-500 tabular-nums">SLA: {cat.sla_hours}h</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-14">
        <div className="card p-6 sm:p-8">
          <h2 className="text-xl font-extrabold text-civic-900 mb-6">How Samadhan 360 Works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: '1. Report Anywhere', desc: 'Web portal, mobile app, street QR sticker, or WhatsApp in your preferred language.' },
              { title: '2. GIS Auto-Routing', desc: 'FastAPI GIS maps your GPS to the exact Prabhaag Samiti and assigns field staff.' },
              { title: '3. Verified Field Action', desc: 'Staff verify on-site with GPS geofence, QR scan, and before/after photo evidence.' },
              { title: '4. SLA & Citizen Feedback', desc: 'Auto-escalation prevents delays. Rate resolution and reopen if unsatisfactory.' },
            ].map((step, i) => (
              <div key={i} className="relative">
                <div className="w-8 h-8 rounded-lg bg-civic-800 text-white font-extrabold text-sm flex items-center justify-center mb-3">
                  {i + 1}
                </div>
                <h3 className="text-sm font-bold text-civic-900">{step.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mobile Apps & Staff Consoles Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
        <div className="rounded-2xl bg-gradient-to-r from-civic-900 to-civic-800 text-white p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Smartphone className="w-4 h-4" />
              Dedicated Android & iOS Apps
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              Citizen, Field Staff & Officer Apps with SQLite Offline Sync
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Three purpose-built mobile apps with camera QR scanning, GPS geofence verification, before/after
              evidence capture, push notifications, and offline SQLite replay. You can also test the responsive Field
              Staff and Officer consoles directly in this browser.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to="/field" className="btn-accent !text-xs">Open Field Staff App</Link>
            <Link to="/officer" className="inline-flex items-center gap-1.5 rounded-lg bg-white text-civic-900 px-4 py-2.5 text-xs font-bold hover:bg-slate-100">
              Open Officer App
            </Link>
            <Link to="/admin" className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10">
              Admin Command Center
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
