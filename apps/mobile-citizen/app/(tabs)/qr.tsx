import React from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { parseQrPayload } from '@nagpur360/shared';
import { mobileApi, QrScannerView } from '@nagpur360/mobile-core';

export default function CitizenQr() {
  const router = useRouter();

  const handleScan = async (raw: string) => {
    const parsed = parseQrPayload(raw);
    if (parsed.kind === 'COMPLAINT' && parsed.code) {
      router.push({ pathname: '/(tabs)/track', params: { ticket: parsed.code } });
      return;
    }
    try {
      const res = await mobileApi<any>(`/qr/resolve?code=${encodeURIComponent(raw)}`);
      if (res.kind === 'ASSET' && res.asset) {
        router.push({
          pathname: '/(tabs)/report',
          params: {
            assetCode: res.asset.qr_code,
            address: res.asset.address || res.asset.label,
            lat: String(res.asset.lat),
            lng: String(res.asset.lng),
          },
        });
      } else if (res.kind === 'COMPLAINT' && res.complaint) {
        router.push({ pathname: '/(tabs)/track', params: { ticket: res.complaint.ticket_no } });
      } else {
        Alert.alert('QR Scanned', `Resolved ${res.kind}`);
      }
    } catch (e: any) {
      Alert.alert('Invalid QR', e.message);
    }
  };

  return <QrScannerView onScanned={handleScan} title="Scan Nagpur district QR sticker or ticket" />;
}
