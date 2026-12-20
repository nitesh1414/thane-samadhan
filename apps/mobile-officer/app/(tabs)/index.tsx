import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { Complaint } from '@nagpur360/shared';
import { COLORS, cacheComplaints, getCachedComplaints, mobileApi, useMobile } from '@nagpur360/mobile-core';

export default function OfficerQueue() {
  const { isOnline } = useMobile();
  const [items, setItems] = useState<Complaint[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await mobileApi<{ complaints: Complaint[] }>('/complaints?limit=40');
      setItems(res.complaints || []);
      await cacheComplaints(res.complaints || []);
    } catch {
      setItems(await getCachedComplaints());
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const autoAssign = async (id: number) => {
    try {
      await mobileApi(`/complaints/${id}/assign`, { method: 'PATCH', body: JSON.stringify({ auto: true }) });
      Alert.alert('Assigned', 'Automatically routed to the least-loaded field staff in this district.');
      load();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const approveClose = async (id: number) => {
    try {
      await mobileApi(`/complaints/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'CLOSED', note: 'Approved via Officer mobile app.' }) });
      Alert.alert('Closed', 'Complaint closed and citizen notified.');
      load();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <Text style={styles.banner}>
        {isOnline ? `${items.length} Complaints in Jurisdiction` : 'Offline SQLite Snapshot'}
      </Text>
      {items.filter((i) => !['CLOSED', 'REJECTED'].includes(i.status)).map((c) => (
        <View key={c.id} style={styles.card}>
          <Text style={styles.ticket}>{c.ticket_no} · {c.status} · {c.priority}</Text>
          <Text style={styles.title}>{c.title}</Text>
          <Text style={styles.meta}>{c.ward_name_en} · Assigned: {c.assigned_field_name || 'Unassigned'}</Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.btn} onPress={() => autoAssign(c.id)}>
              <Text style={styles.btnTxt}>Auto-Assign</Text>
            </TouchableOpacity>
            {c.status === 'RESOLVED' && (
              <TouchableOpacity style={styles.btnOk} onPress={() => approveClose(c.id)}>
                <Text style={styles.btnOkTxt}>Approve & Close</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 14, gap: 10 },
  banner: { fontSize: 12, fontWeight: '700', color: COLORS.navy800 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  ticket: { fontSize: 11, fontWeight: '800', color: COLORS.saffron600 },
  title: { fontSize: 14, fontWeight: '800', color: COLORS.navy900 },
  meta: { fontSize: 12, color: COLORS.muted },
  row: { flexDirection: 'row', gap: 8, marginTop: 6 },
  btn: { backgroundColor: COLORS.navy50, borderWidth: 1, borderColor: COLORS.navy100, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  btnTxt: { color: COLORS.navy800, fontWeight: '700', fontSize: 11 },
  btnOk: { backgroundColor: COLORS.emerald700, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  btnOkTxt: { color: '#fff', fontWeight: '800', fontSize: 11 },
});
