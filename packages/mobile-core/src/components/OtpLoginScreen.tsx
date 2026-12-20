import React, { useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { User } from '@nagpur360/shared';
import { mobileApi } from '../api';
import { useMobile } from '../AuthContext';
import { COLORS } from '../theme';

export function OtpLoginScreen({
  appTitle,
  subtitle,
  demoPhone,
  demoLabel,
}: {
  appTitle: string;
  subtitle: string;
  demoPhone: string;
  demoLabel: string;
}) {
  const { signIn, lang, setLang, languages } = useMobile();
  const [phone, setPhone] = useState(demoPhone);
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [loading, setLoading] = useState(false);

  const requestOtp = async () => {
    const clean = phone.replace(/\D/g, '');
    if (clean.length !== 10) return Alert.alert('Invalid Number', 'Enter a 10-digit mobile number.');
    setLoading(true);
    try {
      const res = await mobileApi<{ devOtp?: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone: clean }),
      });
      setDevOtp(res.devOtp || null);
      if (res.devOtp) setOtp(res.devOtp);
      setStep('OTP');
    } catch (e: any) {
      Alert.alert('OTP Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const verify = async () => {
    setLoading(true);
    try {
      const res = await mobileApi<{ accessToken: string; user: User }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone: phone.replace(/\D/g, ''), otp, preferred_lang: lang }),
      });
      await signIn(res.accessToken, res.user);
    } catch (e: any) {
      Alert.alert('Verification Failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.corp}>Divisional Commissioner Office · Nagpur Division</Text>
        <Text style={styles.title}>{appTitle}</Text>
        <Text style={styles.sub}>{subtitle}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.langRow}>
          {languages.map((l) => (
            <TouchableOpacity
              key={l.code}
              onPress={() => setLang(l.code)}
              style={[styles.langPill, lang === l.code && styles.langPillActive]}
            >
              <Text style={[styles.langText, lang === l.code && styles.langTextActive]}>
                {l.native_name || l.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>10-Digit Mobile Number</Text>
        <TextInput
          style={styles.input}
          keyboardType="phone-pad"
          maxLength={10}
          value={phone}
          onChangeText={(v) => setPhone(v.replace(/\D/g, ''))}
          editable={step === 'PHONE'}
          placeholder="9120xxxxxx"
        />

        {step === 'OTP' && (
          <>
            {devOtp && (
              <View style={styles.devBox}>
                <Text style={styles.devText}>Sandbox OTP: {devOtp}</Text>
              </View>
            )}
            <Text style={styles.label}>6-Digit OTP</Text>
            <TextInput
              style={[styles.input, styles.otpInput]}
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={(v) => setOtp(v.replace(/\D/g, ''))}
              placeholder="••••••"
            />
          </>
        )}

        <TouchableOpacity
          style={styles.primaryBtn}
          disabled={loading}
          onPress={step === 'PHONE' ? requestOtp : verify}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryBtnText}>{step === 'PHONE' ? 'Send 6-Digit OTP' : 'Verify & Sign In'}</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.hint}>Demo: {demoLabel} ({demoPhone})</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.navy900, justifyContent: 'center', padding: 20 },
  header: { marginBottom: 24, gap: 6 },
  corp: { color: '#FCD34D', fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  sub: { color: '#CBD5E1', fontSize: 13 },
  langRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  langPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  langPillActive: { backgroundColor: '#fff', borderColor: '#fff' },
  langText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  langTextActive: { color: COLORS.navy900 },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 20, gap: 10 },
  label: { fontSize: 11, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase' },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 12, fontSize: 15, color: COLORS.text },
  otpInput: { textAlign: 'center', letterSpacing: 8, fontWeight: '800', fontSize: 20 },
  devBox: { backgroundColor: COLORS.amber50, borderWidth: 1, borderColor: '#FDE68A', borderRadius: 8, padding: 10 },
  devText: { color: COLORS.amber700, fontWeight: '700', fontSize: 13, textAlign: 'center' },
  primaryBtn: { backgroundColor: COLORS.saffron600, paddingVertical: 14, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  primaryBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  hint: { fontSize: 11, color: COLORS.muted, textAlign: 'center', marginTop: 4 },
});
