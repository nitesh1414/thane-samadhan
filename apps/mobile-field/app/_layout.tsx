import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { COLORS, MobileProvider, OtpLoginScreen, useMobile } from '@ts360/mobile-core';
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
        appTitle="TS360 Field Staff"
        subtitle="Offline-First SQLite App · GPS Verify, Before/After Photos & QR"
        demoPhone="9820333401"
        demoLabel="Suresh Patil (Field Staff)"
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
