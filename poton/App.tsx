import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EntrySheet } from './src/components/EntrySheet';
import { Icon, type IconName } from './src/components/Icon';
import { ToastHost } from './src/components/Toast';
import { T, Tap } from './src/components/UI';
import { os } from './src/env';
import { Calendar } from './src/screens/Calendar';
import { Home } from './src/screens/Home';
import { Insights } from './src/screens/Insights';
import { Report } from './src/screens/Report';
import { Settings } from './src/screens/Settings';
import { StoreProvider, useStore } from './src/store';
import { ThemeProvider, ui, useCovered, useInsets, useTheme } from './src/theme';

type Tab = 'home' | 'calendar' | 'insights';
const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: '記録', icon: 'drop' },
  { id: 'calendar', label: 'カレンダー', icon: 'calendar' },
  { id: 'insights', label: 'ふりかえり', icon: 'chart' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StoreProvider><Shell /></StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Shell() {
  const t = useTheme();
  const inset = useInsets();
  const { ready } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [settings, setSettings] = useState(false);
  const [report, setReport] = useState({ open: false, days: 28 });
  const covered = useCovered();

  // Androidの戻る操作: ほかのタブからは、まず記録へ戻る
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const s = BackHandler.addEventListener('hardwareBackPress', () => (tab === 'home' ? false : (setTab('home'), true)));
    return () => s.remove();
  }, [tab]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: t.field }} />;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        {tab === 'home' && <Home onSettings={() => setSettings(true)} />}
        {tab === 'calendar' && <Calendar />}
        {tab === 'insights' && <Insights onReport={(days) => setReport({ open: true, days })} />}
      </View>

      <View accessibilityRole="tablist" style={[s.tabs, { paddingBottom: inset.bottom, backgroundColor: os === 'ios' ? t.bg : t.card, borderTopWidth: os === 'ios' ? StyleSheet.hairlineWidth : 0, borderColor: t.line }]}>
        {TABS.map((x) => {
          const on = x.id === tab;
          const c = on ? t.ink : t.ink2;
          return (
            <Tap key={x.id} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} accessibilityLabel={x.label} onPress={() => setTab(x.id)} style={[s.tab, { minHeight: ui.tabH }]}>
              <View style={os === 'android' ? [s.pill, on && { backgroundColor: t.field }] : null}>
                <Icon name={x.icon} color={os === 'android' && on ? t.onField : c} filled={on && x.icon === 'drop'} />
              </View>
              <T k="note" b={on} c={c} style={os === 'ios' ? { fontSize: 11, lineHeight: 14 } : { fontSize: 12, lineHeight: 16 }}>{x.label}</T>
            </Tap>
          );
        })}
      </View>

      <ToastHost />
      <EntrySheet />
      <Settings open={settings} onClose={() => setSettings(false)} />
      <Report {...report} onClose={() => setReport((r) => ({ ...r, open: false }))} />
      {covered && <View style={[StyleSheet.absoluteFill, { backgroundColor: t.field }]} />}
    </View>
  );
}
const s = StyleSheet.create({
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 16 },
  pill: { width: 64, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
