import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, BackHandler, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { confirm, ConfirmHost } from './src/components/Confirm';
import { Glass } from './src/components/Glass';
import { Icon } from './src/components/Icon';
import { Fade, Primary, T, Tap } from './src/components/UI';
import { os } from './src/env';
import { usualShape } from './src/lib/insights';
import { History, type HistoryView } from './src/screens/History';
import { Home } from './src/screens/Home';
import { Report } from './src/screens/Report';
import { Settings } from './src/screens/Settings';

import { Welcome } from './src/screens/Welcome';
import { buzz, StoreProvider, useStore } from './src/store';
import { ThemeProvider, useCovered, useInsets, useTheme } from './src/theme';
import type { Entry } from './src/types';

// 記録を読み終えるまで起動画面を残し、空の画面を見せない
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  return <SafeAreaProvider><ThemeProvider><StoreProvider><Shell /></StoreProvider></ThemeProvider></SafeAreaProvider>;
}
const TABS = [['home', '概要', 'summary'], ['history', '履歴', 'calendar']] as const;
type Tab = (typeof TABS)[number][0];

function Shell() {
  const t = useTheme();
  const inset = useInsets();
  const { width } = useWindowDimensions();
  const { ready, loadFailed, retry, startOver, entries, welcomed, setWelcomed, save, remove } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [draft, setDraft] = useState<Entry | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [hist, setHist] = useState<HistoryView | null>(null);
  const [pulse, setPulse] = useState(0);
  const first = useRef<Entry | null>(null), timed = useRef(false), from = useRef<Tab>('home');
  const [settings, setSettings] = useState(false);
  const [report, setReport] = useState(false);
  const [about, setAbout] = useState(false);
  const covered = useCovered();
  const isNew = !!draft && !entries.some((e) => e.id === draft.id);

  const begin = (entry?: Entry, at?: number) => {
    const d = entry ?? { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, at: at ?? Date.now(), shape: usualShape(entries), flags: [] };
    first.current = d; timed.current = !!entry || at !== undefined; from.current = tab;
    buzz('tick'); setDraft(d); setTab('home');
    if (entry) setFocus(entry.id);
  };
  const leave = () => { setDraft(null); setTab(from.current); };
  const close = () => {
    // 新しい立体の形を動かしただけなら、確認せずに閉じる
    const key = (e: Entry | null) => JSON.stringify({ ...e, shape: isNew ? 0 : e?.shape });
    if (key(draft) === key(first.current)) leave(); else confirm({ title: '変更を破棄しますか?', yes: '破棄', onYes: leave });
  };
  const done = () => {
    if (!draft) return;
    save(timed.current ? draft : { ...draft, at: Date.now() });
    setFocus(draft.id); setPulse((n) => n + 1); leave();
  };

  const slide = useRef(new Animated.Value(0)).current, wide = useRef(new Animated.Value(0)).current;
  const spring = (v: Animated.Value, to: number) => (t.reduceMotion ? v.setValue(to) : Animated.spring(v, { toValue: to, speed: 16, bounciness: 6, useNativeDriver: false }).start());
  useEffect(() => { spring(slide, tab === 'home' ? 0 : 1); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const editing = !!draft;
  useEffect(() => { spring(wide, editing ? 1 : 0); }, [editing]); // eslint-disable-line react-hooks/exhaustive-deps
  const back = useRef((): boolean => false);
  back.current = () => { if (draft) close(); else if (tab !== 'home') setTab('home'); else return false; return true; };
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const s = BackHandler.addEventListener('hardwareBackPress', () => back.current());
    return () => s.remove();
  }, []);

  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);

  if (!ready || width < 200) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  if (loadFailed)
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 24 }}>
        <StatusBar style={t.dark ? 'light' : 'dark'} />
        <View accessibilityRole="alert" style={{ gap: 8, maxWidth: 420 }}><T k="title" style={{ textAlign: 'center' }}>記録を読み込めませんでした</T><T c={t.label2} style={{ textAlign: 'center' }}>保存した記録には、手を加えていません。もう一度試すか、端末を再起動してから開いてください。</T></View>
        <View style={{ width: '100%', maxWidth: 360, gap: 8 }}><Primary label="もう一度試す" onPress={retry} />
          <Tap onPress={() => confirm({ title: '新しく始めますか?', message: '読み込めない記録は、表示されなくなります。', yes: '新しく始める', onYes: startOver })} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24 }}><T c={t.tint}>新しく始める</T></Tap></View>
        <ConfirmHost />
      </View>
    );
  const TW = 92, BIG = 62, D = Math.min(width - 40, 600), away = tab !== 'home';
  const w = (a: number, b: number) => ({ height: BIG, width: wide.interpolate({ inputRange: [0, 1], outputRange: [a, b] }) });
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      {/* 舞台は、履歴を見ているあいだも片づけない */}
      <View style={[{ flex: 1 }, away && (Platform.OS === 'web' ? ({ visibility: 'hidden' } as object) : { opacity: 0, pointerEvents: 'none' })]} accessibilityElementsHidden={away} importantForAccessibility={away ? 'no-hide-descendants' : 'auto'}>
        <Home draft={draft} isNew={isNew} setDraft={(p) => { if (p.at !== undefined) timed.current = true; setDraft((v) => v && { ...v, ...p }); }} focus={focus} setFocus={setFocus} pulse={pulse}
          onEdit={(e) => begin(e)} onDelete={() => { if (draft) { const id = draft.id; setFocus(null); leave(); remove(id); } }} onSettings={() => setSettings(true)} onReport={() => setReport(true)} />
      </View>
      {away && <View style={StyleSheet.absoluteFill}><History view={hist} setView={setHist} onEdit={(e) => begin(e)} onAdd={(at) => begin(undefined, at)} /></View>}

      {/* 操作の層の裏では、中身を静かに溶かす */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: inset.bottom + 102, pointerEvents: 'none' }} aria-hidden>
        <Svg width="100%" height="100%" preserveAspectRatio="none"><Defs><LinearGradient id="dock" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={t.bg} stopOpacity={0} /><Stop offset="0.26" stopColor={t.bg} stopOpacity={0.88} /><Stop offset="0.45" stopColor={t.bg} stopOpacity={0.98} /><Stop offset="1" stopColor={t.bg} stopOpacity={1} /></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#dock)" /></Svg>
      </View>
      {!editing && <Pill />}
      {/* 操作の層。＋はそのまま「記録」ボタンに育ち、タブは「閉じる」に縮む */}
      <View style={[s.dock, { width: D, bottom: inset.bottom - (os === 'ios' ? 4 : -6) }]}>
        <Animated.View style={w(TW * 2 + 8, BIG)}>
          <Glass style={{ flex: 1, borderRadius: BIG / 2, padding: 4, overflow: 'hidden' }}>
            {editing ? (
              <Fade key="x" style={{ flex: 1 }}><Tap onPress={close} accessibilityLabel="閉じる" dim={0.6} style={{ flex: 1, borderRadius: 27, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" color={t.label} size={25} bold /></Tap></Fade>
            ) : (
              <Fade key="tabs"><View accessibilityRole="tablist" style={{ flexDirection: 'row', width: TW * 2 }}>
                <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: TW, borderRadius: 27, backgroundColor: t.fill, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, TW] }) }] }} />
                {TABS.map(([id, label, icon]) => {
                  const on = tab === id;
                  return (
                    <Tap key={id} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }} aria-selected={on} onPress={() => { if (on) { setFocus(null); setHist(null); } setTab(id); }} dim={0.6} style={{ width: TW, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', gap: 2, overflow: 'hidden' }}>
                      <Icon name={icon} color={on ? t.tint : t.label} size={23} bold={on} /><T k="cap" c={on ? t.tint : t.label} b style={{ fontSize: 11, lineHeight: 13 }}>{label}</T>
                    </Tap>
                  );
                })}
              </View></Fade>
            )}
          </Glass>
        </Animated.View>
        <Animated.View style={w(BIG, D - BIG - 12)}>
          <Glass tint={t.tint} style={{ flex: 1, borderRadius: BIG / 2 }}>
            <Tap onPress={() => (editing ? done() : begin())} accessibilityLabel={editing ? (isNew ? '記録' : '保存') : '記録を追加'} dim={0.7} ripple="#FFFFFF33" style={{ flex: 1, borderRadius: BIG / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {editing ? <Fade key="t"><T k="head" c={t.onTint} maxFontSizeMultiplier={1.5} style={{ fontSize: 19 }}>{isNew ? '記録' : '保存'}</T></Fade> : <Fade key="p"><Icon name="plus" color={t.onTint} size={29} bold /></Fade>}
            </Tap>
          </Glass>
        </Animated.View>
      </View>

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
    // 読み上げ中は、取り消すまでの時間を切らない
    if (t.spoken && notice.undo) return;
    const id = setTimeout(hush, 10000);
    return () => clearTimeout(id);
  }, [notice, a, hush, t.reduceMotion, t.spoken]);
  if (!notice) return null;
  return (
    <Animated.View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 0, right: 0, bottom: inset.bottom + 74, alignItems: 'center', pointerEvents: 'box-none', opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }, { scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }}>
      <Glass style={{ ...(Platform.OS === 'web' && { backgroundColor: (t.dark ? '#2C2C2E' : '#FFFFFF') + 'F5' }), maxWidth: '92%', borderRadius: 24, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: notice.undo ? 4 : 18, minHeight: 48, gap: 6 }}>
        <Icon name={notice.ok ? 'check' : 'alert'} color={notice.ok ? t.tint : t.red} size={18} bold /><T k="sub" b maxFontSizeMultiplier={1.6} style={{ flexShrink: 1 }}>{notice.text}</T>
        {notice.undo && <Tap onPress={() => { notice.undo!(); hush(); }} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 22 }}><T k="sub" b c={t.tint} maxFontSizeMultiplier={1.6}>取り消す</T></Tap>}
      </Glass>
    </Animated.View>
  );
}
const s = StyleSheet.create({ dock: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', alignSelf: 'center', pointerEvents: 'box-none' } });
