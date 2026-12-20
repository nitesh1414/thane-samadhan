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
        headerTitleStyle: { fontWeight: '800', fontSize: 16 },
        tabBarActiveTintColor: COLORS.saffron600,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: { backgroundColor: '#fff', borderTopColor: COLORS.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, size }) => <Ionicons name="home" color={typeof color === 'string' ? color : '#0F2D52'} size={size} /> }} />
      <Tabs.Screen name="report" options={{ title: 'Report', tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" color={typeof color === 'string' ? color : '#0F2D52'} size={size} /> }} />
      <Tabs.Screen name="qr" options={{ title: 'QR Scan', tabBarIcon: ({ color, size }) => <Ionicons name="qr-code" color={typeof color === 'string' ? color : '#0F2D52'} size={size} /> }} />
      <Tabs.Screen name="track" options={{ title: 'Track', tabBarIcon: ({ color, size }) => <Ionicons name="search" color={typeof color === 'string' ? color : '#0F2D52'} size={size} /> }} />
      <Tabs.Screen name="services" options={{ title: 'Services', tabBarIcon: ({ color, size }) => <Ionicons name="grid" color={typeof color === 'string' ? color : '#0F2D52'} size={size} /> }} />
    </Tabs>
  );
}
