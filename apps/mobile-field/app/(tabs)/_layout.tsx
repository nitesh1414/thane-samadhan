import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@nagpur360/mobile-core';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.navy900 },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '800' },
        tabBarActiveTintColor: COLORS.saffron600,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'My Tasks', tabBarIcon: ({ color, size }) => <Ionicons name="clipboard" color={typeof color === 'string' ? color : '#0F2D52'} size={size} /> }} />
      <Tabs.Screen name="qr" options={{ title: 'QR Verify', tabBarIcon: ({ color, size }) => <Ionicons name="qr-code" color={typeof color === 'string' ? color : '#0F2D52'} size={size} /> }} />
      <Tabs.Screen name="tankers" options={{ title: 'Tankers', tabBarIcon: ({ color, size }) => <Ionicons name="water" color={typeof color === 'string' ? color : '#0F2D52'} size={size} /> }} />
      <Tabs.Screen name="sync" options={{ title: 'Offline Sync', tabBarIcon: ({ color, size }) => <Ionicons name="cloud-upload" color={typeof color === 'string' ? color : '#0F2D52'} size={size} /> }} />
    </Tabs>
  );
}
