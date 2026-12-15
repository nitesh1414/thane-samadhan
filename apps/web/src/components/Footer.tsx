import { Link } from 'react-router-dom';
import { Globe, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { THANE_HELPLINE, WHATSAPP_DISPLAY_NUMBER } from '@ts360/shared';
import { useI18n } from '../contexts/I18nContext';
import { Emblem } from './Emblem';

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-civic-950 text-slate-300 mt-16 border-t border-civic-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <Emblem className="w-9 h-9" inverted />
            <div>
              <div className="text-sm font-extrabold text-white">{t('brand.title')}</div>
              <div className="text-[11px] text-slate-400">{t('brand.corp')}</div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Unified civic grievance redressal, GIS monitoring, water tanker verification, Setu appointment booking, and
            citizen welfare facilitation across all 9 Thane Prabhaag Samitis.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Citizen Services</h3>
          <ul className="space-y-2 text-xs">
            <li><Link to="/report" className="hover:text-white transition">Report a Civic Issue</Link></li>
            <li><Link to="/track" className="hover:text-white transition">Track Complaint Status</Link></li>
            <li><Link to="/qr" className="hover:text-white transition">QR Asset Reporting</Link></li>
            <li><Link to="/tankers" className="hover:text-white transition">Water Tanker Tracking</Link></li>
            <li><Link to="/setu" className="hover:text-white transition">Setu Suvidha Appointments</Link></li>
            <li><Link to="/schemes" className="hover:text-white transition">Welfare Schemes & Eligibility</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Staff & Platforms</h3>
          <ul className="space-y-2 text-xs">
            <li><Link to="/admin" className="hover:text-white transition">Admin Command Center</Link></li>
            <li><Link to="/officer" className="hover:text-white transition">Ward Officer Console</Link></li>
            <li><Link to="/field" className="hover:text-white transition">Field Staff Workbench (Offline)</Link></li>
            <li><Link to="/whatsapp" className="hover:text-white transition">WhatsApp Samadhan Bot</Link></li>
            <li className="text-slate-400 pt-1">Mobile Apps: Android & iOS (Expo 58)</li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3">TMC Headquarters</h3>
          <ul className="space-y-2.5 text-xs text-slate-400">
            <li className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-saffron-500 shrink-0 mt-0.5" />
              <span>Mahapalika Bhavan, Chandanwadi, Pachpakhadi, Thane (W) 400602, Maharashtra</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-saffron-500 shrink-0" />
              <span className="tabular-nums">Toll-Free: {THANE_HELPLINE}</span>
            </li>
            <li className="flex items-center gap-2">
              <Globe className="w-3.5 h-3.5 text-saffron-500 shrink-0" />
              <span className="tabular-nums">WhatsApp: {WHATSAPP_DISPLAY_NUMBER}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>© 2026 Thane Samadhan 360 · Thane Municipal Corporation (Digital Platform)</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            India Cloud Residency (ap-south-1) · DPDP Act 2023 Aligned · GIGW 3.0 Ready
          </span>
        </div>
      </div>
    </footer>
  );
}
