import React from 'react';
import { Alert } from 'react-native';
import { QrScannerView, mobileApi } from '@nagpur360/mobile-core';

export default function OfficerQr() {
  return (
    <QrScannerView
      title="Supervisory QR Inspection"
      onScanned={async (raw) => {
        try {
          const res = await mobileApi<any>(`/qr/resolve?code=${encodeURIComponent(raw)}`);
          Alert.alert('Inspection Tag', `${res.kind}: ${res.complaint?.ticket_no || res.asset?.qr_code || raw}`);
        } catch (e: any) {
          Alert.alert('Error', e.message);
        }
      }}
    />
  );
}
