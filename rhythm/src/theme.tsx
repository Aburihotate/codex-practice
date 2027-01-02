import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, Platform, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inFrame, initialTheme, isPreview, os } from './env';

// 色はシステムの役割名で持つ。独自の色は、差し色の1色だけ
const light = {
  dark: false, deep: '#00605C', bg: '#F2F2F7', card: '#FFFFFF', elevated: '#F2F2F7', label: '#000000', label2: '#54545B', label3: '#8A8A8E', sep: '#3C3C4329', fill: '#7676801F',
  tint: '#007F7A', onTint: '#FFFFFF', mark: '#00A39B', band: '#00A39B1F', dim: '#C7C7CC', red: '#D70015', glass: '#FFFFFFB8',
};
const dark: typeof light = {
  dark: true, deep: '#5FE3D9', bg: '#000000', card: '#1C1C1E', elevated: '#1C1C1E', label: '#FFFFFF', label2: '#AEAEB2', label3: '#8E8E93', sep: '#54545899', fill: '#7676803D',
  tint: '#4CD9CF', onTint: '#00302D', mark: '#40CBC1', band: '#40CBC12B', dim: '#48484A', red: '#FF6961', glass: '#2C2C2EB8',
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
    const s = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => s.remove();
  }, []);
  useEffect(() => {
    if (!isPreview) return;
    const on = (e: MessageEvent) => { if (e.source === window.parent && (e.data?.theme === 'light' || e.data?.theme === 'dark')) setForced(e.data.theme); };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, []);
  return <Ctx.Provider value={{ ...((forced ?? system) === 'dark' ? dark : light), reduceMotion }}>{children}</Ctx.Provider>;
}
/** シートの上では、面を一段明るくする(ダークの標準の重なり方) */
export function Elevated({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Ctx.Provider value={t.dark ? { ...t, card: '#2C2C2E' } : t}>{children}</Ctx.Provider>;
}
export function useInsets() {
  const i = useSafeAreaInsets();
  if (inFrame) return os === 'ios' ? { top: 56, bottom: 28 } : { top: 42, bottom: 22 };
  return { top: i.top, bottom: Math.max(i.bottom, 12) };
}
export function useCovered() {
  const [covered, set] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const s = AppState.addEventListener('change', (v) => set(v !== 'active'));
    return () => s.remove();
  }, []);
  return covered;
}
export const R = os === 'ios' ? 24 : 20;
