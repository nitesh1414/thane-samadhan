import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { COLORS, MobileProvider, OtpLoginScreen, useMobile } from '@ts360/mobile-core';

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
        appTitle="TS360 Officer"
        subtitle="Ward & Dept Supervision · Triage, Auto-Assign, SLA & Closure"
        demoPhone="9820555601"
        demoLabel="Anjali Sawant (Ward Officer)"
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
