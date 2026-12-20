import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import type { Complaint } from '@nagpur360/shared';
import { COLORS, mobileApi } from '@nagpur360/mobile-core';

export default function CitizenTrack() {
  const params = useLocalSearchParams<{ ticket?: string }>();
  const [query, setQuery] = useState(params.ticket || 'NAG-2026-00101');
  const [detail, setDetail] = useState<Complaint | null>(null);

  const search = async (code?: string) => {
    const t = (code ?? query).trim();
    if (!t) return;
    try {
      const d = await mobileApi<{ complaint: any }>(`/complaints/track/${encodeURIComponent(t)}`);
      setDetail(d.complaint);
    } catch (e: any) {
      Alert.alert('Not found', e.message);
    }
  };

  useEffect(() => {
    if (params.ticket) {
      setQuery(params.ticket);
      search(params.ticket);
    }
  }, [params.ticket]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.row}>
        <TextInput style={styles.input} value={query} onChangeText={setQuery} autoCapitalize="characters" placeholder="NAG-2026-00101" />
        <TouchableOpacity style={styles.btn} onPress={() => search()}>
          <Text style={styles.btnTxt}>Track</Text>
        </TouchableOpacity>
      </View>

      {detail && (
        <View style={styles.card}>
          <Text style={styles.ticket}>{detail.ticket_no} · {detail.status}</Text>
          <Text style={styles.title}>{detail.title}</Text>
          <Text style={styles.meta}>{detail.ward_name_en} · {detail.category_name_en}</Text>
          <Text style={styles.desc}>{detail.description}</Text>

          <Text style={styles.subHead}>Timeline</Text>
          {detail.updates?.map((u) => (
            <View key={u.id} style={styles.step}>
              <Text style={styles.stepTitle}>{u.event_type} · {u.actor_name}</Text>
              <Text style={styles.stepNote}>{u.note}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 12, fontSize: 14 },
  btn: { backgroundColor: COLORS.navy800, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 10 },
  btnTxt: { color: '#fff', fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 6 },
  ticket: { fontSize: 12, fontWeight: '800', color: COLORS.saffron600 },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.navy900 },
  meta: { fontSize: 12, color: COLORS.muted },
  desc: { fontSize: 13, color: COLORS.text, marginTop: 4 },
  subHead: { fontSize: 12, fontWeight: '800', color: COLORS.navy800, marginTop: 10, textTransform: 'uppercase' },
  step: { borderLeftWidth: 2, borderLeftColor: COLORS.navy100, paddingLeft: 10, paddingVertical: 4 },
  stepTitle: { fontSize: 11, fontWeight: '700', color: COLORS.navy900 },
  stepNote: { fontSize: 12, color: COLORS.muted },
});
