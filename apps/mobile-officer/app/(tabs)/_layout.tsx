import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@ts360/mobile-core';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy900 },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '800' },
        tabBarActiveTintColor: COLORS.navy800,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Ward Queue', tabBarIcon: ({ color, size }) => <Ionicons name="list" color={color} size={size} /> }} />
      <Tabs.Screen name="sla" options={{ title: 'SLA Alerts', tabBarIcon: ({ color, size }) => <Ionicons name="alert-circle" color={color} size={size} /> }} />
      <Tabs.Screen name="qr" options={{ title: 'Inspect QR', tabBarIcon: ({ color, size }) => <Ionicons name="qr-code" color={color} size={size} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color, size }) => <Ionicons name="person" color={color} size={size} /> }} />
    </Tabs>
  );
}
