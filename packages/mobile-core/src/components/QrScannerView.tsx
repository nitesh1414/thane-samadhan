import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { COLORS } from '../theme';

export function QrScannerView({
  onScanned,
  title = 'Scan Municipal QR Code',
}: {
  onScanned: (data: string) => void;
  title?: string;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [locked, setLocked] = useState(false);
  const [manual, setManual] = useState('');

  const handleManual = () => {
    if (!manual.trim()) return;
    onScanned(manual.trim());
    setManual('');
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {!permission?.granted ? (
        <View style={styles.permBox}>
          <Text style={styles.permText}>Camera permission is needed to scan TMC street QR stickers and complaint receipts.</Text>
          <TouchableOpacity style={styles.btnPrimary} onPress={requestPermission}>
            <Text style={styles.btnText}>Grant Camera Permission</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.cameraWrap}>
          <CameraView
            style={StyleSheet.absoluteFillObject}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={
              locked
                ? undefined
                : ({ data }) => {
                    setLocked(true);
                    onScanned(data);
                    setTimeout(() => setLocked(false), 2000);
                  }
            }
          />
          <View style={styles.reticle} />
        </View>
      )}

      <View style={styles.manualRow}>
        <TextInput
          style={styles.input}
          value={manual}
          onChangeText={setManual}
          placeholder="Or enter code (TS360:ASSET:...)"
          placeholderTextColor={COLORS.muted}
          autoCapitalize="characters"
        />
        <TouchableOpacity style={styles.btnAccent} onPress={handleManual}>
          <Text style={styles.btnText}>Verify</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, gap: 14, backgroundColor: COLORS.bg },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.navy900 },
  cameraWrap: { flex: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000', justifyContent: 'center', alignItems: 'center', minHeight: 280 },
  reticle: { width: 220, height: 220, borderRadius: 16, borderWidth: 3, borderColor: COLORS.saffron500 },
  permBox: { flex: 1, backgroundColor: COLORS.card, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, padding: 24, justifyContent: 'center', alignItems: 'center', gap: 12 },
  permText: { fontSize: 13, color: COLORS.muted, textAlign: 'center' },
  manualRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: COLORS.text },
  btnPrimary: { backgroundColor: COLORS.navy800, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 10 },
  btnAccent: { backgroundColor: COLORS.saffron600, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 10, justifyContent: 'center' },
  btnText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
});
