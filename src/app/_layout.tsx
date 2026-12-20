import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider } from '@/lib/store';
import { C } from '@/lib/theme';

export default function RootLayout() {
  return (
    <StoreProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: C.text,
          headerTitleStyle: { fontSize: 17, fontWeight: '700', color: C.text },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: C.bg },
          contentStyle: { backgroundColor: C.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="stock/[code]" options={{ title: '' }} />
        <Stack.Screen name="post/[id]" options={{ title: '게시글' }} />
        <Stack.Screen name="write" options={{ title: '글쓰기', presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: '설정' }} />
        <Stack.Screen name="blocked" options={{ title: '차단한 작성자' }} />
        <Stack.Screen name="holding" options={{ title: '종목 담기', presentation: 'modal' }} />
      </Stack>
    </StoreProvider>
  );
}
