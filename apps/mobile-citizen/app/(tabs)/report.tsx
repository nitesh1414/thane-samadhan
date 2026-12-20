import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { NAGPUR_CENTER, type Category } from '@nagpur360/shared';
import { COLORS, enqueueOfflineMutation, mobileApi, uploadComplaintPhoto, useMobile } from '@nagpur360/mobile-core';

export default function CitizenReport() {
  const params = useLocalSearchParams<{ assetCode?: string; address?: string; lat?: string; lng?: string }>();
  const { user, lang, isOnline, refreshPending } = useMobile();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryCode, setCategoryCode] = useState<string>('POTHOLE');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState(params.address || '');
  const [lat, setLat] = useState<number>(params.lat ? Number(params.lat) : NAGPUR_CENTER.lat);
  const [lng, setLng] = useState<number>(params.lng ? Number(params.lng) : NAGPUR_CENTER.lng);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    mobileApi<{ categories: Category[] }>('/public/categories').then((r) => setCategories(r.categories || [])).catch(() => {});
  }, []);

  const captureGps = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Permission needed', 'Location permission is required for GPS tagging.');
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    setLat(Number(loc.coords.latitude.toFixed(6)));
    setLng(Number(loc.coords.longitude.toFixed(6)));
  };

  const capturePhoto = async () => {
    const res = await ImagePicker.launchCameraAsync({ quality: 0.75 });
    if (!res.canceled && res.assets[0]) setPhotoUri(res.assets[0].uri);
  };

  const submit = async () => {
    if (!title.trim()) return Alert.alert('Missing title', 'Please describe the issue headline.');
    setSubmitting(true);
    const payload = {
      category_code: categoryCode,
      title: title.trim(),
      description: description.trim() || title.trim(),
      address: address.trim() || 'Nagpur, Maharashtra',
      lat,
      lng,
      channel: params.assetCode ? 'QR' : 'MOBILE',
      qr_asset_code: params.assetCode || undefined,
      citizen_name: user?.full_name || 'Citizen',
      citizen_phone: user?.phone || '9120111222',
      language: lang,
    };

    try {
      if (!isOnline) {
        await enqueueOfflineMutation('CREATE_COMPLAINT', payload);
        await refreshPending();
        Alert.alert('Saved Offline', 'Your complaint is queued in SQLite and will sync automatically when connected.');
      } else {
        const res = await mobileApi<{ complaint: { id: number; ticket_no: string } }>('/complaints', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (photoUri) {
          await uploadComplaintPhoto(res.complaint.id, photoUri, 'CITIZEN', { lat, lng }).catch(() => {});
        }
        Alert.alert('Complaint Registered', `Ticket Number: ${res.complaint.ticket_no}`);
      }
      setTitle('');
      setDescription('');
      setPhotoUri(null);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {params.assetCode && (
        <View style={styles.qrBanner}>
          <Text style={styles.qrTxt}>QR Asset Linked: {params.assetCode}</Text>
        </View>
      )}
      <Text style={styles.lbl}>Category</Text>
      <View style={styles.catWrap}>
        {categories.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={[styles.chip, categoryCode === c.code && styles.chipActive]}
            onPress={() => setCategoryCode(c.code)}
          >
            <Text style={[styles.chipTxt, categoryCode === c.code && styles.chipTxtActive]}>{c.name_en}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.lbl}>Issue Title *</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="e.g., Deep pothole near station gate" />

      <Text style={styles.lbl}>Details</Text>
      <TextInput style={[styles.input, { height: 90, textAlignVertical: 'top' }]} multiline value={description} onChangeText={setDescription} placeholder="Describe severity, landmark, and time..." />

      <Text style={styles.lbl}>Address / Landmark</Text>
      <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="Road name, society, district" />

      <View style={styles.row}>
        <TouchableOpacity style={styles.secBtn} onPress={captureGps}>
          <Text style={styles.secTxt}>GPS: {lat.toFixed(4)}, {lng.toFixed(4)}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secBtn} onPress={capturePhoto}>
          <Text style={styles.secTxt}>{photoUri ? 'Retake Photo' : 'Capture Photo'}</Text>
        </TouchableOpacity>
      </View>

      {photoUri && <Image source={{ uri: photoUri }} style={styles.preview} />}

      <TouchableOpacity style={styles.submitBtn} disabled={submitting} onPress={submit}>
        {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitTxt}>{isOnline ? 'Submit Complaint' : 'Save Offline (SQLite)'}</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 10 },
  qrBanner: { backgroundColor: COLORS.navy50, borderWidth: 1, borderColor: COLORS.navy100, padding: 10, borderRadius: 10 },
  qrTxt: { color: COLORS.navy800, fontWeight: '700', fontSize: 12 },
  lbl: { fontSize: 11, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase' },
  catWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.navy800, borderColor: COLORS.navy800 },
  chipTxt: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  chipTxtActive: { color: '#fff' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 12, fontSize: 14, color: COLORS.text },
  row: { flexDirection: 'row', gap: 8 },
  secBtn: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 12, alignItems: 'center' },
  secTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navy800 },
  preview: { width: '100%', height: 180, borderRadius: 12 },
  submitBtn: { backgroundColor: COLORS.saffron600, padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 6 },
  submitTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
