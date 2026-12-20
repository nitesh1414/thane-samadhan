import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RealtimeProvider } from './contexts/RealtimeContext';
import { ToastProvider } from './contexts/ToastContext';
import { TranslatorProvider } from './contexts/TranslatorContext';

import { NagpurLayout } from './nagpur/NagpurLayout';
import { NagpurHomePage } from './nagpur/NagpurHomePage';
import { NagpurProfilePage } from './nagpur/NagpurProfilePage';
import { NagpurReportPage } from './nagpur/NagpurReportPage';
import { NagpurTrackPage } from './nagpur/NagpurTrackPage';
import { NagpurQrPage } from './nagpur/NagpurQrPage';
import { NagpurTankersPage, NagpurSetuPage, NagpurSchemesPage, NagpurWhatsAppPage } from './nagpur/NagpurServicesPage';
import { NagpurAdminPage } from './nagpur/NagpurAdminPage';
import { NagpurStaffPage } from './nagpur/NagpurStaffPage';

export default function App() {
  return (
    <ToastProvider>
      <RealtimeProvider>
        <TranslatorProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/nagpur" element={<NagpurLayout />}>
                <Route index element={<NagpurHomePage />} />
                <Route path="profile" element={<NagpurProfilePage />} />
                <Route path="report" element={<NagpurReportPage />} />
                <Route path="track" element={<NagpurTrackPage />} />
                <Route path="track/:ticketNo" element={<NagpurTrackPage />} />
                <Route path="qr" element={<NagpurQrPage />} />
                <Route path="tankers" element={<NagpurTankersPage />} />
                <Route path="setu" element={<NagpurSetuPage />} />
                <Route path="schemes" element={<NagpurSchemesPage />} />
                <Route path="whatsapp" element={<NagpurWhatsAppPage />} />
                <Route path="admin" element={<NagpurAdminPage />} />
                <Route path="admin/complaints" element={<NagpurAdminPage section="complaints" />} />
                <Route path="admin/gis" element={<NagpurAdminPage section="gis" />} />
                <Route path="admin/sla" element={<NagpurAdminPage section="sla" />} />
                <Route path="admin/officers" element={<NagpurAdminPage section="officers" />} />
                <Route path="admin/services" element={<NagpurAdminPage section="services" />} />
                <Route path="field" element={<NagpurStaffPage mode="field" />} />
                <Route path="officer" element={<NagpurStaffPage mode="officer" />} />
              </Route>
              <Route path="/" element={<Navigate to="/nagpur" replace />} />
              <Route path="*" element={<Navigate to="/nagpur" replace />} />
            </Routes>
          </BrowserRouter>
        </TranslatorProvider>
      </RealtimeProvider>
    </ToastProvider>
  );
}
