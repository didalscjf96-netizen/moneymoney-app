import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { C } from '@/lib/theme';
import { SettingsButton } from '@/components/ui';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const icon = (on: IconName, off: IconName) => ({ focused, color }: { focused: boolean; color: any }) => <Ionicons name={focused ? on : off} size={24} color={color} />;
const tap = () => ({ tabPress: () => { try { Haptics.selectionAsync(); } catch {} } });

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.text,
        tabBarInactiveTintColor: C.faint,
        tabBarLabelStyle: { fontSize: 10.5, fontWeight: '600', marginTop: 1 },
        tabBarStyle: { backgroundColor: C.bg, borderTopColor: C.line, borderTopWidth: 0.5, height: 52 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 4 },
        headerShadowVisible: false,
        headerTitleAlign: 'left',
        headerTitleStyle: { fontSize: 22, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
        headerStyle: { backgroundColor: C.bg },
        sceneStyle: { backgroundColor: C.bg },
        headerRight: () => <SettingsButton />,
        headerRightContainerStyle: { paddingRight: 16 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '홈', headerTitle: '머니머니', tabBarIcon: icon('home', 'home-outline') }} listeners={tap} />
      <Tabs.Screen name="market" options={{ title: '시세', tabBarIcon: icon('stats-chart', 'stats-chart-outline') }} listeners={tap} />
      <Tabs.Screen name="finance" options={{ title: '예금·카드', tabBarIcon: icon('wallet', 'wallet-outline') }} listeners={tap} />
      <Tabs.Screen name="portfolio" options={{ title: '내 투자', tabBarIcon: icon('pie-chart', 'pie-chart-outline') }} listeners={tap} />
      <Tabs.Screen name="community" options={{ title: '커뮤니티', tabBarIcon: icon('chatbubbles', 'chatbubbles-outline') }} listeners={tap} />
    </Tabs>
  );
}
