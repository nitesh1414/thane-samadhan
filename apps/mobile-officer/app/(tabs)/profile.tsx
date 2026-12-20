import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, useMobile } from '@nagpur360/mobile-core';

export default function OfficerProfile() {
  const { user, signOut } = useMobile();
  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.full_name}</Text>
        <Text style={styles.meta}>{user?.role} · {user?.designation || 'Nagpur Division Officer'}</Text>
        <Text style={styles.meta}>Phone: {user?.phone}</Text>
      </View>
      <TouchableOpacity style={styles.logout} onPress={signOut}>
        <Text style={styles.logoutTxt}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, padding: 16, gap: 14 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  name: { fontSize: 18, fontWeight: '800', color: COLORS.navy900 },
  meta: { fontSize: 13, color: COLORS.muted },
  logout: { backgroundColor: COLORS.rose50, borderWidth: 1, borderColor: '#FECACA', padding: 14, borderRadius: 10, alignItems: 'center' },
  logoutTxt: { color: COLORS.rose700, fontWeight: '700' },
});
