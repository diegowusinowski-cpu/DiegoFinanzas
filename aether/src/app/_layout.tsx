import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { StoreProvider } from '../data/store';
import { Icon } from '../ui/kit';
import { colors, fonts } from '../ui/theme';

const TABS = [
  { name: 'index', title: 'Flujo', icon: 'pulse' },
  { name: 'registro', title: 'Registro', icon: 'swap-vertical' },
  { name: 'aether', title: 'Aether', icon: 'sparkles' },
  { name: 'espejo', title: 'Espejo', icon: 'pie-chart' },
  { name: 'nucleo', title: 'Núcleo', icon: 'aperture' },
];

function Loading({ error }: { error: string | null }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      {error ? (
        <Text style={{ color: colors.expense, textAlign: 'center' }}>No pude abrir la base de datos: {error}</Text>
      ) : (
        <ActivityIndicator color={colors.accent} />
      )}
    </View>
  );
}

export default function Layout() {
  const [loaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold });
  if (!loaded && !fontError) return <Loading error={null} />;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <StoreProvider fallback={(error) => <Loading error={error} />}>
        <Navigation />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

function Navigation() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.border, height: 64 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 6 },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15 },
        tabBarHideOnKeyboard: true,
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, focused }) => (
              <Icon name={focused ? tab.icon : `${tab.icon}-outline`} color={color as string} size={22} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
