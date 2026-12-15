import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  ClipboardList,
  Droplets,
  FileCheck2,
  Languages,
  LayoutDashboard,
  Lock,
  LogIn,
  Map,
  Menu,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { ADMIN_ROLES } from '@ts360/shared';
import { useAuth } from '../contexts/AuthContext';
import { useRealtime } from '../contexts/RealtimeContext';
import { Emblem } from './Emblem';
import { GoogleTranslateSwitcher } from './GoogleTranslateSwitcher';

export function AdminLayout() {
  const { user, openAuthModal } = useAuth();
  const { connected } = useRealtime();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const allowed = user && ADMIN_ROLES.includes(user.role);

  if (!allowed) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex flex-col">
        <div className="tricolor-bar" />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="card max-w-md w-full p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-civic-50 text-civic-800 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-civic-900">Admin Command Center</h1>
            <p className="text-sm text-slate-600">
              {user
                ? `Signed in as ${user.full_name} (${user.role}). Officer, Admin, or Commissioner role is required to access the command center.`
                : 'Sign in with an authorized Ward Officer, Admin, or Municipal Commissioner account via OTP.'}
            </p>
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 text-left">
              <div className="font-bold text-slate-800 mb-1">Sandbox Demo Access</div>
              <div>Commissioner: <span className="font-mono font-semibold">9820999001</span> (OTP shown in modal)</div>
              <div>Ward Officer: <span className="font-mono font-semibold">9820555601</span></div>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <Link to="/" className="btn-secondary !text-xs">
                <ArrowLeft className="w-3.5 h-3.5" />
                Citizen Portal
              </Link>
              <button type="button" onClick={openAuthModal} className="btn-primary !text-xs">
                <LogIn className="w-3.5 h-3.5" />
                OTP Sign In
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const links = [
    { to: '/admin', label: 'Command Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/complaints', label: 'Complaints', icon: ClipboardList },
    { to: '/admin/gis', label: 'GIS Command Map', icon: Map },
    { to: '/admin/sla', label: 'SLA & Escalations', icon: AlertTriangle },
    { to: '/admin/officers', label: 'Officers & Routing', icon: Users },
    { to: '/admin/tankers', label: 'Water Tankers', icon: Droplets },
    { to: '/admin/setu-schemes', label: 'Setu & Schemes', icon: FileCheck2 },
    { to: '/admin/languages', label: 'Languages', icon: Languages },
    { to: '/admin/notifications', label: 'Logs, QR & System', icon: Bell },
  ];

  const SidebarBody = () => (
    <div className="flex flex-col h-full bg-civic-950 text-slate-200">
      <div className="h-16 px-4 flex items-center gap-2.5 border-b border-white/10">
        <Emblem className="w-8 h-8 shrink-0" inverted />
        <div className="leading-tight min-w-0">
          <div className="text-sm font-extrabold text-white truncate">Samadhan 360</div>
          <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">Command Center</div>
        </div>
        <button onClick={() => setSidebarOpen(false)} className="lg:hidden ml-auto text-white/70">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-saffron-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-2">
        <Link
          to="/officer"
          className="flex items-center justify-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-[11px] font-semibold text-white hover:bg-white/15"
        >
          Officer Mobile View
        </Link>
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Citizen Portal
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        <SidebarBody />
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">
            <SidebarBody />
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="tricolor-bar" />
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg border border-slate-200 text-slate-700">
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm font-bold text-civic-900 truncate">
              TMC Integrated Command & Control
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                connected ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {connected ? 'Live Sync' : 'Reconnecting'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <GoogleTranslateSwitcher compact />
            <div className="text-right leading-tight hidden sm:block">
              <div className="text-xs font-bold text-slate-900">{user.full_name}</div>
              <div className="text-[10px] font-semibold text-civic-700">{user.designation || user.role}</div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
