import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ChevronDown,
  ExternalLink,
  HardHat,
  Landmark,
  LogIn,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { GoogleTranslateSwitcher } from '../components/GoogleTranslateSwitcher';
import { NAGPUR_OFFICE } from './config';
import { NagpurDataProvider } from './NagpurDataContext';
import { NagpurEmblem } from './NagpurUI';

const navItems = [
  { to: '/nagpur', label: 'Home', end: true },
  { to: '/nagpur/profile', label: 'Commissioner' },
  { to: '/nagpur/report', label: 'Report Issue' },
  { to: '/nagpur/track', label: 'Track' },
  { to: '/nagpur/qr', label: 'QR Report' },
  { to: '/nagpur/tankers', label: 'Tankers' },
  { to: '/nagpur/setu', label: 'Setu Booking' },
  { to: '/nagpur/schemes', label: 'Schemes' },
  { to: '/nagpur/whatsapp', label: 'WhatsApp Bot' },
];

function NagpurLayoutContent() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Nagpur Samadhan 360 — Divisional Commissioner Office';
    return () => { document.title = previousTitle; };
  }, []);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [staffOpen, setStaffOpen] = useState(false);
  const linkCls = ({ isActive }: { isActive: boolean }) => `px-2.5 py-1.5 rounded-md text-[13px] font-medium whitespace-nowrap transition ${isActive ? 'bg-civic-50 text-civic-800 font-semibold' : 'text-slate-600 hover:text-civic-800 hover:bg-slate-100'}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="tricolor-bar" />
        <div className="bg-civic-900 text-white/90 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 truncate">
              <Landmark className="w-3.5 h-3.5 text-saffron-500 shrink-0" />
              <span className="font-semibold text-white truncate"><span className="notranslate">नागपूर विभाग</span><span className="hidden sm:inline font-normal text-white/70"> | Nagpur Division · Maharashtra</span></span>
              <span className="hidden lg:inline text-[10px] rounded-full border border-white/20 px-2 py-0.5 text-amber-200">Prototype</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <a href={NAGPUR_OFFICE.phoneHref} className="hidden md:inline-flex items-center gap-1 text-white/80 hover:text-white"><Phone className="w-3 h-3 text-saffron-500" />{NAGPUR_OFFICE.phone}</a>
              <a href={`mailto:${NAGPUR_OFFICE.email}`} className="hidden lg:inline-flex items-center gap-1 text-white/80 hover:text-white"><Mail className="w-3 h-3 text-saffron-500" />Office email</a>
              <GoogleTranslateSwitcher compact dark />
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/nagpur" className="flex items-center gap-2.5 shrink-0">
            <NagpurEmblem className="w-10 h-10" />
            <div className="leading-tight">
              <div className="text-base font-extrabold tracking-tight text-civic-900">Nagpur Samadhan 360</div>
              <div className="text-[11px] font-medium text-slate-500 hidden sm:block">Divisional Commissioner Office</div>
            </div>
          </Link>

          <nav className="hidden xl:flex items-center gap-0.5" aria-label="Nagpur primary navigation">
            {navItems.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={linkCls}>{item.label}</NavLink>)}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div className="relative hidden lg:block">
              <button type="button" onClick={() => setStaffOpen((open) => !open)} className="inline-flex items-center gap-1.5 rounded-lg border border-civic-200 bg-civic-50 px-3 py-1.5 text-xs font-semibold text-civic-800 hover:bg-civic-100 transition">
                <ShieldCheck className="w-3.5 h-3.5" />Staff Portals<ChevronDown className="w-3 h-3" />
              </button>
              {staffOpen && (
                <div className="absolute right-0 mt-1.5 w-56 rounded-lg bg-white text-slate-800 shadow-elevated border border-slate-200 py-1 z-50" onMouseLeave={() => setStaffOpen(false)}>
                  <Link to="/nagpur/admin" className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold hover:bg-civic-50"><ShieldCheck className="w-4 h-4 text-civic-800" />Commissioner Command Center</Link>
                  <Link to="/nagpur/officer" className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold hover:bg-civic-50"><UserCheck className="w-4 h-4 text-cyan-700" />Officer Workbench</Link>
                  <Link to="/nagpur/field" className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold hover:bg-civic-50"><HardHat className="w-4 h-4 text-saffron-600" />Field Workbench</Link>
                </div>
              )}
            </div>
            <button type="button" onClick={() => setMobileOpen((open) => !open)} className="xl:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100" aria-label="Toggle Nagpur menu">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="xl:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-lg">
            {navItems.map((item) => <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setMobileOpen(false)} className={({ isActive }) => `block px-3 py-2 rounded-lg text-sm font-medium ${isActive ? 'bg-civic-50 text-civic-800 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}>{item.label}</NavLink>)}
            <div className="pt-2 mt-2 border-t border-slate-100 grid grid-cols-3 gap-2">
              <Link to="/nagpur/admin" onClick={() => setMobileOpen(false)} className="flex flex-col items-center gap-1 rounded-lg bg-civic-50 p-2 text-[11px] font-semibold text-civic-800"><ShieldCheck className="w-4 h-4" />Command</Link>
              <Link to="/nagpur/officer" onClick={() => setMobileOpen(false)} className="flex flex-col items-center gap-1 rounded-lg bg-cyan-50 p-2 text-[11px] font-semibold text-cyan-800"><UserCheck className="w-4 h-4" />Officer</Link>
              <Link to="/nagpur/field" onClick={() => setMobileOpen(false)} className="flex flex-col items-center gap-1 rounded-lg bg-saffron-50 p-2 text-[11px] font-semibold text-saffron-700"><HardHat className="w-4 h-4" />Field</Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1"><Outlet /></main>

      <footer className="bg-civic-950 text-slate-300 mt-16 border-t border-civic-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-3"><NagpurEmblem className="w-9 h-9" inverted /><div><div className="text-sm font-extrabold text-white">Nagpur Samadhan 360</div><div className="text-[11px] text-slate-400">Nagpur Division · Maharashtra</div></div></div>
            <p className="text-xs leading-relaxed text-slate-400">A demonstration civic-governance workspace for coordinated, transparent and SLA-driven grievance redressal across six districts.</p>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Citizen Services</h3>
            <ul className="space-y-2 text-xs"><li><Link to="/nagpur/report" className="hover:text-white">Report a Civic Issue</Link></li><li><Link to="/nagpur/track" className="hover:text-white">Track Complaint Status</Link></li><li><Link to="/nagpur/qr" className="hover:text-white">QR Asset Reporting</Link></li><li><Link to="/nagpur/setu" className="hover:text-white">Setu Appointments</Link></li><li><Link to="/nagpur/schemes" className="hover:text-white">Welfare Schemes</Link></li></ul>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Staff & Platforms</h3>
            <ul className="space-y-2 text-xs"><li><Link to="/nagpur/admin" className="hover:text-white">Commissioner Command Center</Link></li><li><Link to="/nagpur/officer" className="hover:text-white">Officer Workbench</Link></li><li><Link to="/nagpur/field" className="hover:text-white">Field Workbench</Link></li><li><Link to="/nagpur/profile" className="hover:text-white">Official Profile</Link></li></ul>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Office Contact</h3>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li className="flex items-start gap-2"><MapPin className="w-3.5 h-3.5 text-saffron-500 shrink-0 mt-0.5" /><span>{NAGPUR_OFFICE.address}</span></li>
              <li><a href={NAGPUR_OFFICE.phoneHref} className="flex items-center gap-2 hover:text-white"><Phone className="w-3.5 h-3.5 text-saffron-500" />{NAGPUR_OFFICE.phone}</a></li>
              <li><a href={`mailto:${NAGPUR_OFFICE.email}`} className="flex items-center gap-2 hover:text-white break-all"><Mail className="w-3.5 h-3.5 text-saffron-500 shrink-0" />{NAGPUR_OFFICE.email}</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10"><div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400"><span>© 2026 Nagpur Samadhan 360 · Demonstration platform</span><a href={NAGPUR_OFFICE.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-white"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />Official office website<ExternalLink className="w-3 h-3" /></a></div></div>
      </footer>
    </div>
  );
}

export function NagpurLayout() {
  return <NagpurDataProvider><NagpurLayoutContent /></NagpurDataProvider>;
}
