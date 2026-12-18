import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { RealtimeProvider } from './contexts/RealtimeContext';
import { ToastProvider } from './contexts/ToastContext';
import { TranslatorProvider } from './contexts/TranslatorContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { AdminLayout } from './components/AdminLayout';

import { HomePage } from './pages/citizen/HomePage';
import { ReportPage } from './pages/citizen/ReportPage';
import { TrackPage } from './pages/citizen/TrackPage';
import { QrPage } from './pages/citizen/QrPage';
import { TankersPage } from './pages/citizen/TankersPage';
import { SetuPage } from './pages/citizen/SetuPage';
import { SchemesPage } from './pages/citizen/SchemesPage';
import { WhatsAppPage } from './pages/citizen/WhatsAppPage';

import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminComplaintsPage } from './pages/admin/AdminComplaintsPage';
import { AdminGisPage } from './pages/admin/AdminGisPage';
import { AdminSlaPage } from './pages/admin/AdminSlaPage';
import { AdminOfficersPage } from './pages/admin/AdminOfficersPage';
import { AdminTankersPage } from './pages/admin/AdminTankersPage';
import { AdminSetuSchemesPage } from './pages/admin/AdminSetuSchemesPage';
import { AdminNotificationsPage } from './pages/admin/AdminNotificationsPage';
import { AdminLanguagesPage } from './pages/admin/AdminLanguagesPage';

import { FieldWorkbenchPage } from './pages/field/FieldWorkbenchPage';
import { OfficerWorkbenchPage } from './pages/field/OfficerWorkbenchPage';

function CitizenLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <RealtimeProvider>
          <TranslatorProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<CitizenLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/report" element={<ReportPage />} />
                  <Route path="/track" element={<TrackPage />} />
                  <Route path="/track/:ticketNo" element={<TrackPage />} />
                  <Route path="/qr" element={<QrPage />} />
                  <Route path="/tankers" element={<TankersPage />} />
                  <Route path="/setu" element={<SetuPage />} />
                  <Route path="/schemes" element={<SchemesPage />} />
                  <Route path="/whatsapp" element={<WhatsAppPage />} />
                </Route>

                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="complaints" element={<AdminComplaintsPage />} />
                  <Route path="gis" element={<AdminGisPage />} />
                  <Route path="sla" element={<AdminSlaPage />} />
                  <Route path="officers" element={<AdminOfficersPage />} />
                  <Route path="tankers" element={<AdminTankersPage />} />
                  <Route path="setu-schemes" element={<AdminSetuSchemesPage />} />
                  <Route path="languages" element={<AdminLanguagesPage />} />
                  <Route path="notifications" element={<AdminNotificationsPage />} />
                </Route>

                <Route path="/field" element={<FieldWorkbenchPage />} />
                <Route path="/officer" element={<OfficerWorkbenchPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <AuthModal />
            </BrowserRouter>
          </TranslatorProvider>
        </RealtimeProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
