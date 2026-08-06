import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { COLORS } from '../../src/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.leaf,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: 68,
          paddingTop: 7,
          paddingBottom: 8,
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.line,
          borderTopWidth: 1
        },
        tabBarItemStyle: { borderRadius: 14 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '800', marginTop: 2 },
        sceneStyle: { backgroundColor: COLORS.paper }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => <Ionicons name="home-outline" size={21} color={color} />
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Finanças',
          tabBarIcon: ({ color }) => <Ionicons name="wallet-outline" size={21} color={color} />
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tarefas',
          tabBarIcon: ({ color }) => <Ionicons name="checkmark-circle-outline" size={22} color={color} />
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ color }) => <Ionicons name="settings-outline" size={21} color={color} />
        }}
      />
    </Tabs>
  );
}
