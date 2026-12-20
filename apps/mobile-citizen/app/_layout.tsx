import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { COLORS, MobileProvider, OtpLoginScreen, useMobile } from '@nagpur360/mobile-core';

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
        appTitle="Nagpur Samadhan 360"
        subtitle="Citizen Portal · Report Issues, Track SLA, Tankers & Setu"
        demoPhone="9120111222"
        demoLabel="Priya Kulkarni (Citizen)"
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
