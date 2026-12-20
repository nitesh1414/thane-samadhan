import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import type { Complaint } from '@nagpur360/shared';
import {
  COLORS,
  cacheComplaints,
  enqueueOfflineMutation,
  getCachedComplaints,
  mobileApi,
  queueOfflinePhoto,
  uploadComplaintPhoto,
  useMobile,
} from '@nagpur360/mobile-core';

export default function FieldTasks() {
  const { isOnline, refreshPending } = useMobile();
  const [tasks, setTasks] = useState<Complaint[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      if (isOnline) {
        const res = await mobileApi<{ complaints: Complaint[] }>('/complaints?mine=true&limit=50');
        setTasks(res.complaints || []);
        await cacheComplaints(res.complaints || []);
      } else {
        setTasks(await getCachedComplaints());
      }
    } catch {
      setTasks(await getCachedComplaints());
    } finally {
      setRefreshing(false);
    }
  }, [isOnline]);

  useEffect(() => { load(); }, [load]);

  const getCoords = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return { lat: loc.coords.latitude, lng: loc.coords.longitude };
  };

  const verifyOnSite = async (c: Complaint) => {
    const coords = (await getCoords()) || { lat: Number(c.lat), lng: Number(c.lng) };
    if (!isOnline) {
      await enqueueOfflineMutation('VERIFY_COMPLAINT', { complaint_id: c.id, method: 'GPS', ...coords, note: 'Offline GPS verification' });
      await refreshPending();
      return Alert.alert('Queued Offline', 'GPS verification saved to SQLite queue.');
    }
    try {
      const res = await mobileApi<{ distance_m?: number }>(`/complaints/${c.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ method: 'GPS', ...coords }),
      });
      Alert.alert('Verified', `On-site GPS check saved (${res.distance_m ?? 0}m from pin).`);
      load();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const changeStatus = async (c: Complaint, status: string) => {
    const note = status === 'RESOLVED' ? 'Field work completed with proof photos.' : `Marked ${status} from mobile app.`;
    if (!isOnline) {
      await enqueueOfflineMutation('UPDATE_STATUS', { complaint_id: c.id, status, note });
      await refreshPending();
      return Alert.alert('Queued Offline', `${status} transition saved to SQLite.`);
    }
    try {
      await mobileApi(`/complaints/${c.id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) });
      load();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const captureProof = async (c: Complaint, stage: 'BEFORE' | 'AFTER') => {
    const res = await ImagePicker.launchCameraAsync({ quality: 0.75 });
    if (res.canceled || !res.assets[0]) return;
    const coords = await getCoords();
    if (!isOnline) {
      await queueOfflinePhoto(c.id, stage, res.assets[0].uri, coords || undefined);
      await refreshPending();
      return Alert.alert('Photo Queued', `${stage} photo saved locally in SQLite for next sync.`);
    }
    try {
      await uploadComplaintPhoto(c.id, res.assets[0].uri, stage, coords || undefined);
      Alert.alert('Uploaded', `${stage} evidence photo attached.`);
    } catch (e: any) {
      Alert.alert('Upload Failed', e.message);
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <View style={[styles.statusStrip, { backgroundColor: isOnline ? COLORS.emerald50 : COLORS.amber50 }]}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: isOnline ? COLORS.emerald700 : COLORS.amber700 }}>
          {isOnline ? 'Online · Live Sync Active' : 'Offline Mode · Serving SQLite Cache & Queuing Actions'}
        </Text>
      </View>

      {tasks.map((c) => (
        <View key={c.id} style={styles.card}>
          <Text style={styles.ticket}>{c.ticket_no} · {c.status} · {c.priority}</Text>
          <Text style={styles.title}>{c.title}</Text>
          <Text style={styles.meta}>{c.ward_name_en} · {c.address}</Text>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.btn} onPress={() => verifyOnSite(c)}>
              <Text style={styles.btnTxt}>GPS Verify</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btn} onPress={() => captureProof(c, 'BEFORE')}>
              <Text style={styles.btnTxt}>Before Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btn} onPress={() => captureProof(c, 'AFTER')}>
              <Text style={styles.btnTxt}>After Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnPrimary} onPress={() => changeStatus(c, c.status === 'IN_PROGRESS' ? 'RESOLVED' : 'IN_PROGRESS')}>
              <Text style={styles.btnPrimaryTxt}>{c.status === 'IN_PROGRESS' ? 'Resolve' : 'Start Work'}</Text>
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
  statusStrip: { padding: 10, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  ticket: { fontSize: 11, fontWeight: '800', color: COLORS.saffron600 },
  title: { fontSize: 15, fontWeight: '800', color: COLORS.navy900 },
  meta: { fontSize: 12, color: COLORS.muted },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  btn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, backgroundColor: COLORS.navy50, borderWidth: 1, borderColor: COLORS.navy100 },
  btnTxt: { fontSize: 11, fontWeight: '700', color: COLORS.navy800 },
  btnPrimary: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: COLORS.emerald700 },
  btnPrimaryTxt: { fontSize: 11, fontWeight: '800', color: '#fff' },
});
