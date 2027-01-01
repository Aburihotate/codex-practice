import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, Platform, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inFrame, initialTheme, isPreview, os } from './env';

const light = {
  dark: false,
  bg: '#FFFFFF', card: '#F6F4F1', field: '#FFC93C', fieldDeep: '#F3B51F',
  ink: '#2A1A0E', ink2: '#6F6056', onField: '#2A1A0E', onField2: '#5E410F',
  line: '#E4DED7', fill: '#EAE5DF',
  primary: '#2A1A0E', onPrimary: '#FFFFFF',
  link: '#8A5200', bar: '#C27414', barDim: '#DDB67C',
  alert: '#B3261E', alertBg: '#FCEBE8', thumb: '#FFFFFF', toast: '#2A1A0E', onToast: '#FFFFFF', toastLink: '#FFC93C',
};
const dark: typeof light = {
  dark: true,
  bg: '#15100B', card: '#241C14', field: '#46320F', fieldDeep: '#5B4214',
  ink: '#FBF4EA', ink2: '#BBAC9C', onField: '#FFF3D6', onField2: '#E2C78D',
  line: '#3A2F24', fill: '#362B20',
  primary: '#FFC93C', onPrimary: '#2A1A0E',
  link: '#FFC93C', bar: '#D98A2B', barDim: '#5A4023',
  alert: '#FFB4A8', alertBg: '#42201A', thumb: '#FFE9B5', toast: '#F3E9DC', onToast: '#2A1A0E', toastLink: '#8A5200',
};
export type Theme = typeof light & { reduceMotion: boolean };

const Ctx = createContext<Theme>({ ...light, reduceMotion: false });
export const useTheme = () => useContext(Ctx);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [forced, setForced] = useState(initialTheme);
  const [reduceMotion, setReduce] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce, () => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!isPreview) return;
    // プレビューの外枠から、明暗の切り替えだけを受け取る
    const on = (e: MessageEvent) => {
      if (e.source === window.parent && (e.data?.theme === 'light' || e.data?.theme === 'dark')) setForced(e.data.theme);
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, []);

  const base = (forced ?? system) === 'dark' ? dark : light;
  return <Ctx.Provider value={{ ...base, reduceMotion }}>{children}</Ctx.Provider>;
}

export function useInsets() {
  const i = useSafeAreaInsets();
  if (inFrame) return os === 'ios' ? { top: 54, bottom: 26 } : { top: 40, bottom: 20 };
  return { top: i.top, bottom: i.bottom };
}

/** iOSのアプリ切り替え画面に内容を残さないための目隠しが必要か */
export function useCovered() {
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const s = AppState.addEventListener('change', (v) => setCovered(v !== 'active'));
    return () => s.remove();
  }, []);
  return covered;
}

/** iOSとAndroidで変える形の決まり */
export const ui = os === 'ios'
  ? { radius: 14, button: 18, sheet: 28, chip: 12, tabH: 52, title: '700' as const }
  : { radius: 16, button: 30, sheet: 28, chip: 10, tabH: 72, title: '500' as const };
