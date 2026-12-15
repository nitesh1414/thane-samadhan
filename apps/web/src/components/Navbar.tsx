import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  HardHat,
  LogIn,
  LogOut,
  Menu,
  Phone,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { THANE_HELPLINE } from '@ts360/shared';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { Emblem } from './Emblem';
import { LanguageSwitcher } from './LanguageSwitcher';

export function Navbar() {
  const { t } = useI18n();
  const { user, openAuthModal, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);

  const navItems = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/report', label: t('nav.report') },
    { to: '/track', label: t('nav.track') },
    { to: '/qr', label: t('nav.qr') },
    { to: '/tankers', label: t('nav.tankers') },
    { to: '/setu', label: t('nav.setu') },
    { to: '/schemes', label: t('nav.schemes') },
    { to: '/whatsapp', label: t('nav.whatsapp') },
  ];

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition ${
      isActive ? 'bg-civic-50 text-civic-800 font-semibold' : 'text-slate-600 hover:text-civic-800 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="tricolor-bar" />
      {/* Official Government Utility Strip */}
      <div className="bg-civic-900 text-white/90 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 truncate">
            <span className="font-semibold text-white truncate">
              {t('brand.corpLocal')} <span className="hidden sm:inline font-normal text-white/70">| {t('brand.corp')}</span>
            </span>
            <span className="hidden md:inline text-white/30">•</span>
            <a href={`tel:${THANE_HELPLINE}`} className="hidden md:inline-flex items-center gap-1 text-white/80 hover:text-white whitespace-nowrap">
              <Phone className="w-3 h-3 text-saffron-500" />
              {t('brand.helpline')}: <strong className="tabular-nums text-white">{THANE_HELPLINE}</strong>
            </a>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setPortalOpen((o) => !o)}
                onBlur={() => setTimeout(() => setPortalOpen(false), 180)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200 hover:text-white transition"
              >
                Staff Portals
                <ChevronDown className="w-3 h-3" />
              </button>
              {portalOpen && (
                <div className="absolute right-0 mt-1.5 w-52 rounded-lg bg-white text-slate-800 shadow-elevated border border-slate-200 py-1 z-50">
                  <Link to="/admin" className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold hover:bg-civic-50">
                    <ShieldCheck className="w-4 h-4 text-civic-800" />
                    {t('nav.admin')}
                  </Link>
                  <Link to="/officer" className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold hover:bg-civic-50">
                    <UserCheck className="w-4 h-4 text-cyan-700" />
                    {t('nav.officer')}
                  </Link>
                  <Link to="/field" className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold hover:bg-civic-50">
                    <HardHat className="w-4 h-4 text-saffron-600" />
                    {t('nav.field')}
                  </Link>
                </div>
              )}
            </div>
            <LanguageSwitcher compact dark />
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <Emblem className="w-10 h-10" />
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-tight text-civic-900">{t('brand.title')}</div>
            <div className="text-[11px] font-medium text-slate-500 hidden sm:block">TMC Civic Governance</div>
          </div>
        </Link>

        <nav className="hidden xl:flex items-center gap-0.5" aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkCls}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link to="/admin" className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-civic-200 bg-civic-50 px-3 py-1.5 text-xs font-semibold text-civic-800 hover:bg-civic-100 transition whitespace-nowrap">
            <ShieldCheck className="w-3.5 h-3.5" />
            {t('nav.admin')}
          </Link>
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:block text-right leading-tight">
                <div className="text-xs font-bold text-slate-800 max-w-[130px] truncate">{user.full_name}</div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-civic-700">{user.role.replace('_', ' ')}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                title={t('nav.signOut')}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('nav.signOut')}</span>
              </button>
            </div>
          ) : (
            <button type="button" onClick={openAuthModal} className="btn-primary !py-2 !px-3.5 !text-xs whitespace-nowrap">
              <LogIn className="w-3.5 h-3.5" />
              {t('nav.signIn')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="xl:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-lg">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-civic-50 text-civic-800 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-2 mt-2 border-t border-slate-100 grid grid-cols-3 gap-2">
            <Link to="/admin" onClick={() => setMobileOpen(false)} className="flex flex-col items-center gap-1 rounded-lg bg-civic-50 p-2 text-[11px] font-semibold text-civic-800">
              <ShieldCheck className="w-4 h-4" />
              Admin
            </Link>
            <Link to="/officer" onClick={() => setMobileOpen(false)} className="flex flex-col items-center gap-1 rounded-lg bg-cyan-50 p-2 text-[11px] font-semibold text-cyan-800">
              <UserCheck className="w-4 h-4" />
              Officer
            </Link>
            <Link to="/field" onClick={() => setMobileOpen(false)} className="flex flex-col items-center gap-1 rounded-lg bg-saffron-50 p-2 text-[11px] font-semibold text-saffron-700">
              <HardHat className="w-4 h-4" />
              Field Staff
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
