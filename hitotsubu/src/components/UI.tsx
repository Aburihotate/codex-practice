import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text as RNText, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { os } from '../env';
import { round, sp, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';

/** 文字は5段階だけ。大きいほど軽く、字間を詰める */
const TYPE = {
  display: [44, 54, 400, -1], title: [26, 36, 500, 0], head: [18, 28, 700, 0.3], body: [16, 26, 500, 0.2], note: [13, 20, 500, 0.3],
} as const;
const face = (w: 400 | 500 | 700): TextStyle =>
  Platform.OS === 'web'
    ? { fontFamily: '"Zen Kaku Gothic New","Hiragino Sans",sans-serif', fontWeight: `${w}` }
    : { fontFamily: { 400: 'ZenKakuGothicNew_400Regular', 500: 'ZenKakuGothicNew_500Medium', 700: 'ZenKakuGothicNew_700Bold' }[w] };
export const inputFont = { ...face(500), fontSize: 16, lineHeight: 26 };

export function T({ k = 'body', c, b, style, ...p }: TextProps & { k?: keyof typeof TYPE; c?: string; b?: boolean }) {
  const t = useTheme();
  const [fontSize, lineHeight, w, letterSpacing] = TYPE[k];
  return <RNText {...p} style={[face(b ? 700 : w), { fontSize, lineHeight, letterSpacing, color: c ?? (k === 'note' ? t.ink2 : t.ink) }, style]} />;
}

export function Tap({ style, children, ripple, ...p }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: ReactNode; ripple?: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: ripple ?? (t.dark ? '#FFFFFF22' : '#2C20331A') }}
      {...p}
      style={({ pressed }) => [style, pressed && (os === 'ios' ? { opacity: 0.65, transform: [{ scale: 0.97 }] } : Platform.OS === 'web' ? { opacity: 0.75 } : null)]}
    >
      {children}
    </Pressable>
  );
}

/** 光を通す面。上のふちだけ明るくして、厚みを出す */
export function Glass({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.glass, borderRadius: round.card, borderWidth: 1, borderColor: t.dark ? '#FFFFFF1A' : '#FFFFFF80', borderTopColor: t.glassEdge, overflow: 'hidden' }, style]}>{children}</View>;
}

export function IconButton({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Tap accessibilityLabel={label} onPress={onPress} disabled={disabled} accessibilityState={{ disabled }} style={[s.icon, { opacity: disabled ? 0.25 : 1 }]}>
      <Icon name={icon} color={t.ink} />
    </Tap>
  );
}

export function Choice({ label, on, onPress, role = 'checkbox', grow }: { label: string; on: boolean; onPress: () => void; role?: 'checkbox' | 'radio'; grow?: boolean }) {
  const t = useTheme();
  return (
    <Tap accessibilityRole={role} accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={label} onPress={onPress}
      style={[s.choice, grow && { flex: 1 }, { borderRadius: round.chip, backgroundColor: on ? t.primary : t.card }]}>
      {on && role === 'checkbox' && <Icon name="check" size={16} color={t.onPrimary} />}
      <T b={on} c={on ? t.onPrimary : t.ink} style={{ fontSize: 15, lineHeight: 24 }}>{label}</T>
    </Tap>
  );
}

export function Primary({ label, onPress, icon }: { label: string; onPress: () => void; icon?: IconName }) {
  const t = useTheme();
  return (
    <Tap onPress={onPress} ripple="#FFFFFF33" style={[s.primary, { backgroundColor: t.primary, borderRadius: round.button }]}>
      {icon && <Icon name={icon} color={t.onPrimary} size={22} />}
      <T k="head" c={t.onPrimary}>{label}</T>
    </Tap>
  );
}

/** 空。上からの光と、つぶの後ろの明るみ */
export function Sky({ glow = 0.36 }: { glow?: number }) {
  const t = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: t.bottom, pointerEvents: 'none' }]} aria-hidden>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`sky-${t.light}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={t.top} /><Stop offset="0.85" stopColor={t.bottom} /></LinearGradient>
          <RadialGradient id={`glow-${t.light}`} cx="0.5" cy={glow} rx="0.62" ry="0.3" fx="0.5" fy={glow} gradientUnits="objectBoundingBox"><Stop offset="0" stopColor={t.glow} stopOpacity={0.95} /><Stop offset="1" stopColor={t.glow} stopOpacity={0} /></RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#sky-${t.light})`} />
        <Rect width="100%" height="100%" fill={`url(#glow-${t.light})`} />
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  choice: { minHeight: 48, paddingHorizontal: sp.m, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  primary: { minHeight: 64, flexDirection: 'row', gap: sp.s, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', paddingHorizontal: sp.l },
});
