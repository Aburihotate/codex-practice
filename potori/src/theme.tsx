import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, Platform, useColorScheme, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inFrame, initialText, initialTheme, isPreview, os } from './env';

// 色はシステムの役割名で持つ。独自の色は、差し色の1色だけ
const light = {
  dark: false, deep: '#00605C', bg: '#F2F2F7', card: '#FFFFFF', elevated: '#F2F2F7', label: '#000000', label2: '#54545B', label3: '#8A8A8E', sep: '#3C3C4329', fill: '#7676801F',
  tint: '#007F7A', onTint: '#FFFFFF', mark: '#00A39B', band: '#00A39B1F', dim: '#C7C7CC', red: '#D70015', glass: '#FFFFFFB8',
};
const dark: typeof light = {
  dark: true, deep: '#5FE3D9', bg: '#000000', card: '#1C1C1E', elevated: '#1C1C1E', label: '#FFFFFF', label2: '#AEAEB2', label3: '#8E8E93', sep: '#54545899', fill: '#7676803D',
  tint: '#4CD9CF', onTint: '#00302D', mark: '#40CBC1', band: '#40CBC12B', dim: '#48484A', red: '#FF6961', glass: '#2C2C2EB8',
};
// 「コントラストを上げる」のときの濃さ
const strong = { light: { deep: '#004340', label2: '#3A3A3F', label3: '#5C5C61', sep: '#3C3C4399', tint: '#005F5B', mark: '#006F69', band: '#00A39B33', dim: '#8E8E93', red: '#B0000F' }, dark: { deep: '#8FF2EA', label2: '#D6D6DB', label3: '#B8B8BE', sep: '#8E8E93', tint: '#7CF0E7', mark: '#6FE6DC', band: '#40CBC14D', dim: '#8E8E93', red: '#FF9A94' } };
type Access = { reduceMotion: boolean; /** 透明度を下げる */ solid: boolean; /** 文字を太くする */ bold: boolean; /** 読み上げ中 */ spoken: boolean; /** 文字の拡大率 */ text: number };
export type Theme = typeof light & Access;
const Ctx = createContext<Theme>({ ...light, reduceMotion: false, solid: false, bold: false, spoken: false, text: 1 });
// 端末のアクセシビリティ設定。名前、読む関数、変わったときの合図
const WATCH = [
  ['reduceMotion', 'isReduceMotionEnabled', 'reduceMotionChanged'], ['solid', 'isReduceTransparencyEnabled', 'reduceTransparencyChanged'], ['bold', 'isBoldTextEnabled', 'boldTextChanged'], ['spoken', 'isScreenReaderEnabled', 'screenReaderChanged'],
  ['strong', ...(Platform.OS === 'android' ? ['isHighTextContrastEnabled', 'highTextContrastChanged'] as const : ['isDarkerSystemColorsEnabled', 'darkerSystemColorsChanged'] as const)],
] as const;
export const useTheme = () => useContext(Ctx);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [forced, setForced] = useState(initialTheme);
  const [forcedText, setText] = useState(initialText);
  const { fontScale } = useWindowDimensions();
  const [a, setA] = useState({ reduceMotion: false, solid: false, bold: false, spoken: false, strong: false });
  useEffect(() => {
    if (Platform.OS === 'web') {
      const off = ([['reduceMotion', '(prefers-reduced-motion: reduce)'], ['solid', '(prefers-reduced-transparency: reduce)'], ['strong', '(prefers-contrast: more)']] as const).map(([k, q]) => {
        const m = window.matchMedia(q), on = () => setA((v) => ({ ...v, [k]: m.matches }));
        on(); m.addEventListener('change', on);
        return () => m.removeEventListener('change', on);
      });
      return () => off.forEach((f) => f());
    }
    const subs = WATCH.map(([k, read, event]) => {
      const on = (v: boolean) => setA((p) => ({ ...p, [k]: v }));
      AccessibilityInfo[read]().then(on, () => {});
      return AccessibilityInfo.addEventListener(event, on);
    });
    return () => subs.forEach((s) => s.remove());
  }, []);
  useEffect(() => {
    if (!isPreview) return;
    const on = (e: MessageEvent) => {
      if (e.source !== window.parent) return;
      if (e.data?.theme === 'light' || e.data?.theme === 'dark') setForced(e.data.theme);
      if (e.data?.text === 1 || e.data?.text === 3.1) setText(e.data.text);
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, []);
  const { strong: more, ...access } = a, mode = (forced ?? system) === 'dark' ? 'dark' : 'light';
  return <Ctx.Provider value={{ ...(mode === 'dark' ? dark : light), ...(more && strong[mode]), ...access, text: Platform.OS === 'web' ? forcedText : fontScale }}>{children}</Ctx.Provider>;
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
