import React, { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { WHATSAPP_LINK_NUMBER } from '@nagpur360/shared';
import { COLORS, mobileApi, useMobile } from '@nagpur360/mobile-core';

export default function CitizenHome() {
  const router = useRouter();
  const { user, lang, setLang, languages, isOnline, pendingCount, runSync } = useMobile();
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    mobileApi('/public/stats').then(setStats).catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.banner}>
        <Text style={styles.greet}>Nagpur Samadhan 360</Text>
        <Text style={styles.sub}>Namaste, {user?.full_name} · {isOnline ? 'Online' : 'Offline (SQLite ready)'}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.langRow}>
          {languages.map((l) => (
            <TouchableOpacity key={l.code} onPress={() => setLang(l.code)} style={[styles.pill, lang === l.code && styles.pillActive]}>
              <Text style={[styles.pillTxt, lang === l.code && styles.pillTxtActive]}>
                {l.native_name || l.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {pendingCount > 0 && (
        <TouchableOpacity style={styles.syncBar} onPress={() => runSync()}>
          <Text style={styles.syncTxt}>{pendingCount} offline draft(s) queued — tap to sync</Text>
        </TouchableOpacity>
      )}

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statVal}>{stats ? `${stats.resolved_complaints}/${stats.total_complaints}` : '—'}</Text>
          <Text style={styles.statLbl}>Resolved Cases</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statVal}>{stats ? `${stats.sla_compliance_pct}%` : '—'}</Text>
          <Text style={styles.statLbl}>SLA Compliance</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statVal}>{stats ? `${stats.active_tankers}` : '—'}</Text>
          <Text style={styles.statLbl}>Active Water Tankers</Text>
        </View>
      </View>

      <Text style={styles.section}>Quick Actions</Text>
      <View style={styles.grid}>
        {[
          { label: 'Report Issue', sub: 'GPS + Photo', route: '/(tabs)/report', bg: COLORS.saffron50, fg: COLORS.saffron600 },
          { label: 'QR Report', sub: 'Street Sticker', route: '/(tabs)/qr', bg: COLORS.navy50, fg: COLORS.navy800 },
          { label: 'Track', sub: 'Live SLA', route: '/(tabs)/track', bg: '#EFF6FF', fg: '#1D4ED8' },
          { label: 'Water Tankers', sub: 'Live GPS & OTP', route: '/(tabs)/services', bg: COLORS.teal50, fg: COLORS.teal700 },
        ].map((item) => (
          <TouchableOpacity key={item.label} style={styles.actionCard} onPress={() => router.push(item.route as any)}>
            <View style={[styles.dot, { backgroundColor: item.bg }]}>
              <Text style={{ color: item.fg, fontWeight: '800' }}>→</Text>
            </View>
            <Text style={styles.actionTitle}>{item.label}</Text>
            <Text style={styles.actionSub}>{item.sub}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={styles.waBtn}
        onPress={() => Linking.openURL(WHATSAPP_LINK_NUMBER ? `https://wa.me/${WHATSAPP_LINK_NUMBER}?text=HI` : 'https://divcomnagpur.maharashtra.gov.in/en/contact-us/')}
      >
        <Text style={styles.waTxt}>{WHATSAPP_LINK_NUMBER ? 'Report via Official WhatsApp Cloud Bot' : 'Official contact & WhatsApp guidance'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14 },
  banner: { backgroundColor: COLORS.navy900, borderRadius: 16, padding: 18, gap: 4 },
  greet: { color: '#fff', fontSize: 22, fontWeight: '800' },
  sub: { color: '#CBD5E1', fontSize: 12 },
  langRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  pillActive: { backgroundColor: '#fff', borderColor: '#fff' },
  pillTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  pillTxtActive: { color: COLORS.navy900 },
  syncBar: { backgroundColor: COLORS.amber50, borderWidth: 1, borderColor: '#FDE68A', borderRadius: 10, padding: 12 },
  syncTxt: { color: COLORS.amber700, fontWeight: '700', fontSize: 12, textAlign: 'center' },
  statsGrid: { flexDirection: 'row', gap: 8 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: COLORS.border },
  statVal: { fontSize: 18, fontWeight: '800', color: COLORS.navy900 },
  statLbl: { fontSize: 10, color: COLORS.muted, fontWeight: '600', marginTop: 2 },
  section: { fontSize: 14, fontWeight: '800', color: COLORS.navy900, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionCard: { width: '48%', backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  dot: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  actionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy900 },
  actionSub: { fontSize: 11, color: COLORS.muted },
  waBtn: { backgroundColor: '#075E54', borderRadius: 12, padding: 14, alignItems: 'center' },
  waTxt: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
