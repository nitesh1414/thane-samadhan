import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, mobileApi } from '@nagpur360/mobile-core';

export default function OfficerSla() {
  const [breached, setBreached] = useState<any[]>([]);
  useEffect(() => {
    mobileApi<{ complaints: any[] }>('/complaints?sla_state=BREACHED&limit=50').then((r) => setBreached(r.complaints || [])).catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.h2}>SLA Breached ({breached.length})</Text>
      {breached.map((c) => (
        <View key={c.id} style={styles.card}>
          <Text style={styles.badge}>{c.ticket_no} · L{c.escalation_level} · {c.priority}</Text>
          <Text style={styles.title}>{c.title}</Text>
          <Text style={styles.meta}>{c.ward_name_en} · {c.assigned_field_name || 'Unassigned'}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, gap: 10 },
  h2: { fontSize: 14, fontWeight: '800', color: COLORS.rose700 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#FECACA', gap: 4 },
  badge: { fontSize: 11, fontWeight: '800', color: COLORS.rose700 },
  title: { fontSize: 14, fontWeight: '800', color: COLORS.navy900 },
  meta: { fontSize: 12, color: COLORS.muted },
});
