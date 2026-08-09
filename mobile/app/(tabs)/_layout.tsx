import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../src/theme';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const isAndroid = Platform.OS === 'android';
  // A barra de navegação pode ocupar a borda inferior no Android. O rodapé
  // precisa reservar esse espaço, em vez de desenhar seus controles por baixo dela.
  const bottomPadding = Math.max(insets.bottom, isAndroid ? 16 : 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.leaf,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          height: 62 + bottomPadding,
          paddingTop: 8,
          paddingBottom: bottomPadding,
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.line,
          borderTopWidth: 1
        },
        tabBarItemStyle: { minHeight: 50, paddingTop: 1 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginTop: 3 },
        sceneStyle: { backgroundColor: COLORS.paper }
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color, focused }) => <TabIcon name="home-outline" color={color} focused={focused} />
        }}
      />
      <Tabs.Screen
        name="finance"
        options={{
          title: 'Finanças',
          tabBarIcon: ({ color, focused }) => <TabIcon name="wallet-outline" color={color} focused={focused} />
        }}
      />
      <Tabs.Screen
        name="agenda"
        options={{
          title: 'Agenda',
          tabBarIcon: ({ color, focused }) => <TabIcon name="calendar-outline" color={color} focused={focused} />
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tarefas',
          tabBarIcon: ({ color, focused }) => <TabIcon name="checkmark-circle-outline" color={color} focused={focused} />
        }}
      />
      <Tabs.Screen
        name="journal"
        options={{
          title: 'Notas',
          tabBarIcon: ({ color, focused }) => <TabIcon name="checkbox-outline" color={color} focused={focused} />
        }}
      />
      <Tabs.Screen
        name="reviews"
        options={{
          title: 'Resenhas',
          tabBarIcon: ({ color, focused }) => <TabIcon name="star-outline" color={color} focused={focused} />
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ color, focused }) => <TabIcon name="settings-outline" color={color} focused={focused} />
        }}
      />
    </Tabs>
  );
}

function TabIcon({
  name,
  color,
  focused
}: {
  name: keyof typeof Ionicons.glyphMap;
  color: ColorValue;
  focused: boolean;
}) {
  return (
    <View style={[styles.iconDock, focused && styles.iconDockActive]}>
      <Ionicons name={name} size={21} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  iconDock: {
    width: 46,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16
  },
  iconDockActive: { backgroundColor: 'rgba(120,87,242,0.14)' }
});
