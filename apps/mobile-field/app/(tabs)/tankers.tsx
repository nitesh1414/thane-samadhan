import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS, mobileApi } from '@nagpur360/mobile-core';

export default function FieldTankers() {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [otps, setOtps] = useState<Record<number, string>>({});

  const load = () => mobileApi<{ deliveries: any[] }>('/tankers').then((r) => setDeliveries((r.deliveries || []).filter((x: any) => !['VERIFIED', 'CANCELLED'].includes(x.status)))).catch(() => {});
  useEffect(() => { load(); }, []);

  const verify = async (id: number) => {
    try {
      await mobileApi(`/tankers/requests/${id}/verify`, { method: 'POST', body: JSON.stringify({ otp: otps[id] || '' }) });
      Alert.alert('Delivered', 'Water tanker delivery verified via OTP.');
      load();
    } catch (e: any) {
      Alert.alert('Invalid OTP', e.message);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {deliveries.map((d) => (
        <View key={d.id} style={styles.card}>
          <Text style={styles.code}>{d.request_code} · {d.status}</Text>
          <Text style={styles.title}>{d.society_or_area}</Text>
          <Text style={styles.meta}>{d.requester_name} · {(d.liters_requested / 1000).toFixed(0)} KL</Text>
          <View style={styles.row}>
            <TextInput
              style={styles.input}
              maxLength={4}
              keyboardType="number-pad"
              placeholder="4-digit OTP"
              value={otps[d.id] || ''}
              onChangeText={(v) => setOtps({ ...otps, [d.id]: v })}
            />
            <TouchableOpacity style={styles.btn} onPress={() => verify(d.id)}>
              <Text style={styles.btnTxt}>Verify</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, gap: 10 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  code: { fontSize: 11, fontWeight: '800', color: COLORS.teal700 },
  title: { fontSize: 14, fontWeight: '800', color: COLORS.navy900 },
  meta: { fontSize: 12, color: COLORS.muted },
  row: { flexDirection: 'row', gap: 8, marginTop: 6 },
  input: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 },
  btn: { backgroundColor: COLORS.teal700, paddingHorizontal: 16, borderRadius: 8, justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700' },
});
