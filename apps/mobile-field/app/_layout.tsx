import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { COLORS, MobileProvider, OtpLoginScreen, useMobile } from '@nagpur360/mobile-core';
import { ActivityIndicator, View } from 'react-native';

function Gate() {
  const { user, ready } = useMobile();
  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.navy900 }}>
        <ActivityIndicator color={COLORS.saffron500} size="large" />
      </View>
    );
  }
  if (!user) {
    return (
      <OtpLoginScreen
        appTitle="Nagpur Samadhan 360 Field Staff"
        subtitle="Offline-First SQLite App · GPS Verify, Before/After Photos & QR"
        demoPhone="9120333401"
        demoLabel="Aarav Deshpande (Field Staff)"
      />
    );
  }
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <MobileProvider>
      <StatusBar style="light" />
      <Gate />
    </MobileProvider>
  );
}
