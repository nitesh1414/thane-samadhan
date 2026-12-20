import React from 'react';
import { Alert } from 'react-native';
import { QrScannerView, mobileApi } from '@nagpur360/mobile-core';

export default function FieldQr() {
  const onScanned = async (raw: string) => {
    try {
      const res = await mobileApi<any>(`/qr/resolve?code=${encodeURIComponent(raw)}`);
      if (res.kind === 'COMPLAINT' && res.complaint) {
        await mobileApi(`/complaints/${res.complaint.id}/verify`, {
          method: 'POST',
          body: JSON.stringify({ method: 'QR', qr_code: raw }),
        });
        Alert.alert('QR Verified', `${res.complaint.ticket_no} verified on site.`);
      } else {
        Alert.alert('QR Resolved', `${res.kind}: ${raw}`);
      }
    } catch (e: any) {
      Alert.alert('Verification Error', e.message);
    }
  };
  return <QrScannerView onScanned={onScanned} title="Scan Complaint or Asset QR" />;
}
