import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EntrySheet } from './src/components/EntrySheet';
import { ToastHost } from './src/components/Toast';
import { useAppFonts } from './src/fonts';
import { Now } from './src/screens/Now';
import { Past } from './src/screens/Past';
import { Report } from './src/screens/Report';
import { Settings } from './src/screens/Settings';
import { StoreProvider, useStore } from './src/store';
import { ThemeProvider, useCovered, useTheme } from './src/theme';

export default function App() {
  return <SafeAreaProvider><ThemeProvider><StoreProvider><Shell /></StoreProvider></ThemeProvider></SafeAreaProvider>;
}

function Shell() {
  const t = useTheme();
  const { ready } = useStore();
  const { width, height } = useWindowDimensions();
  const fonts = useAppFonts();
  const [past, setPast] = useState(false);
  const [shown, setShown] = useState(false);
  const [settings, setSettings] = useState(false);
  const [report, setReport] = useState(false);
  const covered = useCovered();
  const a = useRef(new Animated.Value(0)).current;

  // うつわを押すと、うつわのある下側から「これまで」が開く
  const open = (v: boolean) => {
    setPast(v);
    if (v) setShown(true);
    Animated.timing(a, { toValue: v ? 1 : 0, duration: t.reduceMotion ? 0 : v ? 420 : 280, easing: Easing.bezier(0.2, 0.9, 0.2, 1), useNativeDriver: Platform.OS !== 'web' })
      .start(({ finished }) => finished && !v && setShown(false));
  };
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const s = BackHandler.addEventListener('hardwareBackPress', () => (past ? (open(false), true) : false));
    return () => s.remove();
  }, [past]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready || !fonts || width < 200) return <View style={{ flex: 1, backgroundColor: t.top }} />;
  return (
    <View style={{ flex: 1, backgroundColor: t.bottom, overflow: 'hidden' }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }} aria-hidden={past} importantForAccessibility={past ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={past} {...(Platform.OS === 'web' ? ({ inert: past } as object) : {})}>
        <Now onHistory={() => open(true)} onSettings={() => setSettings(true)} />
      </View>
      {shown && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: a.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [height * 0.3, 0] }) }] }]}>
          <Past onBack={() => open(false)} onReport={() => setReport(true)} />
        </Animated.View>
      )}
      <ToastHost />
      <EntrySheet />
      <Settings open={settings} onClose={() => setSettings(false)} />
      <Report open={report} onClose={() => setReport(false)} />
      {covered && <View style={[StyleSheet.absoluteFill, { backgroundColor: t.top }]} />}
    </View>
  );
}
