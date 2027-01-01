import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, Platform, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inFrame, initialTheme, isPreview, os } from './env';

/** 光。1日のうちで空の色が変わる。文字の濃さはどの光でも読める値にそろえる */
export type Light = 'morning' | 'day' | 'evening' | 'night';
const base = {
  dark: false, ink: '#2C2033', ink2: '#56425A', link: '#8A2F3A', line: '#2C20331F', alert: '#A3241E', alertBg: '#FBE3DD',
  primary: '#2C2033', onPrimary: '#FFFFFF', glass: '#FFFFFF73', glassEdge: '#FFFFFFD9', shade: '#2C2033',
};
const LIGHTS = {
  morning: { ...base, top: '#F6CDBF', bottom: '#FDF0EA', glow: '#FFF4E8', paper: '#FFF9F6', card: '#F9EAE4' },
  day: { ...base, top: '#BFDCE3', bottom: '#F1F6F3', glow: '#FFFFFF', paper: '#F9FCFC', card: '#E6F0F2' },
  evening: { ...base, ink2: '#4A3650', link: '#6E1F30', top: '#E0A3A4', bottom: '#F8D8C2', glow: '#FFE6BC', paper: '#FFF8F4', card: '#F9E7DF' },
  night: {
    dark: true, ink: '#F7EFF3', ink2: '#BFB0C6', link: '#F6CDBF', line: '#FFFFFF1F', alert: '#FFB5A6', alertBg: '#4A2530',
    primary: '#F6CDBF', onPrimary: '#2C2033', glass: '#FFFFFF12', glassEdge: '#FFFFFF4D', shade: '#05040B',
    top: '#221C3A', bottom: '#100E1D', glow: '#54406E', paper: '#1C182C', card: '#2A243D',
  },
};
export type Theme = typeof base & { top: string; bottom: string; glow: string; paper: string; card: string; light: Light; reduceMotion: boolean };

const isLight = (v: unknown): v is Light => typeof v === 'string' && v in LIGHTS;
export const lightAt = (hour: number): Light => (hour < 5 || hour >= 20 ? 'night' : hour < 10 ? 'morning' : hour < 16 ? 'day' : 'evening');

const Ctx = createContext<Theme>({ ...LIGHTS.day, light: 'day', reduceMotion: false });
export const useTheme = () => useContext(Ctx);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [forced, setForced] = useState<Light | null>(isLight(initialTheme) ? initialTheme : null);
  const [hour, setHour] = useState(() => new Date().getHours());
  const [reduceMotion, setReduce] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce, () => {});
    const a = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    const up = () => setHour(new Date().getHours());
    const t = setInterval(up, 60_000);
    const b = AppState.addEventListener('change', (v) => v === 'active' && up());
    return () => { a.remove(); b.remove(); clearInterval(t); };
  }, []);

  useEffect(() => {
    if (!isPreview) return;
    const on = (e: MessageEvent) => { if (e.source === window.parent && isLight(e.data?.light)) setForced(e.data.light); };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, []);

  // 端末がダークなら常に夜。ライトのときは、暗くしすぎないよう夜も夕方の光にとどめる
  const now = lightAt(hour);
  const light = forced ?? (system === 'dark' ? 'night' : now === 'night' ? 'evening' : now);
  return <Ctx.Provider value={{ ...LIGHTS[light], light, reduceMotion }}>{children}</Ctx.Provider>;
}

export function useInsets() {
  const i = useSafeAreaInsets();
  if (inFrame) return os === 'ios' ? { top: 54, bottom: 26 } : { top: 42, bottom: 22 };
  return { top: i.top, bottom: i.bottom };
}

/** iOSのアプリ切り替え画面に内容を残さない */
export function useCovered() {
  const [covered, set] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const s = AppState.addEventListener('change', (v) => set(v !== 'active'));
    return () => s.remove();
  }, []);
  return covered;
}

/** 余白は8の倍数だけを使う */
export const sp = { xs: 4, s: 8, m: 16, l: 24, xl: 40 };
export const round = { card: 24, button: os === 'ios' ? 22 : 32, chip: os === 'ios' ? 16 : 12 };
