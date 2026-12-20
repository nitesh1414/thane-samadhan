import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, useMobile } from '@nagpur360/mobile-core';

export default function FieldSync() {
  const { isOnline, pendingCount, runSync, signOut, user } = useMobile();

  const handleSync = async () => {
    try {
      const res = await runSync();
      Alert.alert('Sync Complete', `${res.synced} actions, ${res.photosSynced} photos synced (${res.failed} failed).`);
    } catch (e: any) {
      Alert.alert('Sync Error', e.message);
    }
  };

  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <Text style={styles.h2}>SQLite Offline Engine</Text>
        <Text style={styles.meta}>Network: {isOnline ? 'Connected' : 'Offline'}</Text>
        <Text style={styles.meta}>Pending Queued Mutations & Photos: {pendingCount}</Text>
        <TouchableOpacity style={styles.btn} onPress={handleSync} disabled={!isOnline}>
          <Text style={styles.btnTxt}>Sync Now ({pendingCount})</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logout} onPress={signOut}>
        <Text style={styles.logoutTxt}>Sign Out ({user?.full_name})</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, padding: 16, gap: 14 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 8 },
  h2: { fontSize: 16, fontWeight: '800', color: COLORS.navy900 },
  meta: { fontSize: 13, color: COLORS.muted },
  btn: { backgroundColor: COLORS.navy800, padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  btnTxt: { color: '#fff', fontWeight: '800' },
  logout: { backgroundColor: COLORS.rose50, borderWidth: 1, borderColor: '#FECACA', padding: 14, borderRadius: 10, alignItems: 'center' },
  logoutTxt: { color: COLORS.rose700, fontWeight: '700' },
});
