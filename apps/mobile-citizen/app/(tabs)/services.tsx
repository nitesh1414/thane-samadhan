import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, mobileApi, useMobile } from '@nagpur360/mobile-core';

export default function CitizenServices() {
  const { signOut, user } = useMobile();
  const [tankers, setTankers] = useState<any[]>([]);
  const [schemes, setSchemes] = useState<any[]>([]);
  const [centers, setCenters] = useState<any[]>([]);

  useEffect(() => {
    mobileApi<{ tankers: any[] }>('/tankers').then((r) => setTankers(r.tankers || [])).catch(() => {});
    mobileApi<{ schemes: any[] }>('/schemes').then((r) => setSchemes(r.schemes || [])).catch(() => {});
    mobileApi<{ centers: any[] }>('/setu/centers').then((r) => setCenters(r.centers || [])).catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.h2}>Live Water Tankers ({tankers.length})</Text>
      {tankers.slice(0, 4).map((t) => (
        <View key={t.id} style={styles.card}>
          <Text style={styles.title}>{t.vehicle_no} · {t.status}</Text>
          <Text style={styles.meta}>{t.ward_name_en || 'Nagpur'} · {t.driver_name} · {(t.capacity_liters / 1000).toFixed(0)} KL</Text>
        </View>
      ))}

      <Text style={styles.h2}>Setu Suvidha Kendras ({centers.length})</Text>
      {centers.slice(0, 3).map((c) => (
        <View key={c.id} style={styles.card}>
          <Text style={styles.title}>{c.name}</Text>
          <Text style={styles.meta}>{c.address} · {c.open_hours}</Text>
        </View>
      ))}

      <Text style={styles.h2}>Welfare Schemes ({schemes.length})</Text>
      {schemes.slice(0, 4).map((s) => (
        <View key={s.id} style={styles.card}>
          <Text style={styles.title}>{s.title_en}</Text>
          <Text style={styles.meta}>{s.department} · {s.category}</Text>
        </View>
      ))}

      <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
        <Text style={styles.logoutTxt}>Sign Out ({user?.full_name})</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 10 },
  h2: { fontSize: 14, fontWeight: '800', color: COLORS.navy900, marginTop: 6 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: COLORS.border },
  title: { fontSize: 13, fontWeight: '700', color: COLORS.navy900 },
  meta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  logoutBtn: { marginTop: 14, backgroundColor: COLORS.rose50, borderWidth: 1, borderColor: '#FECACA', padding: 12, borderRadius: 10, alignItems: 'center' },
  logoutTxt: { color: COLORS.rose700, fontWeight: '700', fontSize: 13 },
});
