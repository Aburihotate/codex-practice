import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, BackHandler, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ConfirmHost } from './src/components/Confirm';
import { Glass } from './src/components/Glass';
import { Icon } from './src/components/Icon';
import { GlassButton, T, Tap } from './src/components/UI';
import { os } from './src/env';
import { History } from './src/screens/History';
import { Log, type LogTarget } from './src/screens/Log';
import { Report } from './src/screens/Report';
import { Settings } from './src/screens/Settings';
import { Summary } from './src/screens/Summary';
import { Welcome } from './src/screens/Welcome';
import { StoreProvider, useStore } from './src/store';
import { ThemeProvider, useCovered, useInsets, useTheme } from './src/theme';

export default function App() {
  return <SafeAreaProvider><ThemeProvider><StoreProvider><Shell /></StoreProvider></ThemeProvider></SafeAreaProvider>;
}
const TABS = [['summary', '概要', 'summary'], ['history', '履歴', 'calendar']] as const;

function Shell() {
  const t = useTheme();
  const inset = useInsets();
  const { width } = useWindowDimensions();
  const { ready, welcomed, setWelcomed } = useStore();
  const [tab, setTab] = useState<'summary' | 'history'>('summary');
  const [log, setLog] = useState<LogTarget>(null);
  const [settings, setSettings] = useState(false);
  const [report, setReport] = useState(false);
  const [about, setAbout] = useState(false);
  const covered = useCovered();
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = tab === 'summary' ? 0 : 1;
    if (t.reduceMotion) slide.setValue(to); else Animated.spring(slide, { toValue: to, speed: 18, bounciness: 7, useNativeDriver: false }).start();
  }, [tab, slide, t.reduceMotion]);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const s = BackHandler.addEventListener('hardwareBackPress', () => (tab === 'summary' ? false : (setTab('summary'), true)));
    return () => s.remove();
  }, [tab]);

  if (!ready || width < 200) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  const TW = 92;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      {tab === 'summary'
        ? <Summary onSettings={() => setSettings(true)} onAdd={() => setLog({})} onEdit={(entry) => setLog({ entry })} onReport={() => setReport(true)} />
        : <History onEdit={(entry) => setLog({ entry })} onAdd={(at) => setLog({ at })} />}

      <Pill />
      {/* 操作の層。場所を選ぶ2つと、記録する1つを、形で分ける */}
      <View style={[s.dock, { bottom: inset.bottom - (os === 'ios' ? 4 : -6) }]}>
        <Glass style={{ borderRadius: 31, padding: 4 }}>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row' }}>
            <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: TW, borderRadius: 27, backgroundColor: t.fill, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, TW] }) }] }} />
            {TABS.map(([id, label, icon]) => {
              const on = tab === id;
              return (
                <Tap key={id} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }} aria-selected={on} onPress={() => setTab(id)} dim={0.6} style={{ width: TW, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', gap: 2, overflow: 'hidden' }}>
                  <Icon name={icon} color={on ? t.tint : t.label} size={23} bold={on} /><T k="cap" c={on ? t.tint : t.label} b style={{ fontSize: 11, lineHeight: 13 }}>{label}</T>
                </Tap>
              );
            })}
          </View>
        </Glass>
        <GlassButton icon="plus" label="記録を追加" tint={t.tint} size={62} onPress={() => setLog({})} />
      </View>

      <Log target={log} onClose={() => setLog(null)} />
      <Report open={report} onClose={() => setReport(false)} />
      <Settings open={settings} onClose={() => setSettings(false)} onWelcome={() => { setSettings(false); setTimeout(() => setAbout(true), 600); }} />
      <Welcome open={!welcomed || about} onDone={() => { setWelcomed(true); setAbout(false); }} />
      <ConfirmHost />
      {covered && <View style={[StyleSheet.absoluteFill, { backgroundColor: t.bg }]} />}
    </View>
  );
}

/** 結果と取り消しを伝える、短い知らせ */
function Pill() {
  const t = useTheme();
  const inset = useInsets();
  const { notice, hush } = useStore();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!notice) return;
    a.setValue(t.reduceMotion ? 1 : 0);
    Animated.spring(a, { toValue: 1, speed: 14, bounciness: 7, useNativeDriver: false }).start();
    AccessibilityInfo.announceForAccessibility?.(notice.text);
    const id = setTimeout(hush, 7000);
    return () => clearTimeout(id);
  }, [notice, a, hush, t.reduceMotion]);
  if (!notice) return null;
  return (
    <Animated.View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 0, right: 0, bottom: inset.bottom + 74, alignItems: 'center', pointerEvents: 'box-none', opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }}>
      <Glass style={{ borderRadius: 24, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: notice.undo ? 4 : 18, minHeight: 48, gap: 6 }}>
        <Icon name="check" color={t.tint} size={18} bold /><T k="sub" b>{notice.text}</T>
        {notice.undo && <Tap onPress={() => { notice.undo!(); hush(); }} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 22 }}><T k="sub" b c={t.tint}>取り消す</T></Tap>}
      </Glass>
    </Animated.View>
  );
}
const s = StyleSheet.create({ dock: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', maxWidth: 600, alignSelf: 'center', pointerEvents: 'box-none' } });
