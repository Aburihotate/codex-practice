import { type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text as RNText, View, type PressableProps, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { os } from '../env';
import { ui, useTheme } from '../theme';
import { Icon, type IconName } from './Icon';

type Kind = 'hero' | 'title' | 'head' | 'body' | 'sub' | 'note';
const SIZE: Record<Kind, [number, number, '400' | '500' | '600' | '700']> = {
  hero: [36, 44, '700'], title: [30, 38, '700'], head: [18, 26, '600'], body: [16, 24, '400'], sub: [15, 22, '400'], note: [13, 19, '400'],
};
const font = Platform.OS === 'web'
  ? { fontFamily: os === 'ios' ? '-apple-system,"SF Pro Text","Hiragino Sans","Noto Sans JP",sans-serif' : 'Roboto,"Noto Sans JP",sans-serif' }
  : null;

export function T({ k = 'body', c, b, style, ...p }: TextProps & { k?: Kind; c?: string; b?: boolean }) {
  const t = useTheme();
  const [fontSize, lineHeight, w] = SIZE[k];
  const big = k === 'hero' || k === 'title';
  return (
    <RNText
      {...p}
      style={[font, { fontSize, lineHeight, color: c ?? (k === 'note' || k === 'sub' ? t.ink2 : t.ink), fontWeight: b ? '600' : big ? ui.title : w }, style]}
    />
  );
}

/** 押した反応を、iOSは沈み込み、Androidは波紋で返す */
export function Tap({ style, children, ripple, ...p }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: ReactNode; ripple?: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: ripple ?? (t.dark ? '#FFFFFF22' : '#2A1A0E1A') }}
      {...p}
      style={({ pressed }) => [
        style,
        pressed && (os === 'ios' ? { opacity: 0.6, transform: [{ scale: 0.98 }] } : Platform.OS === 'web' ? { opacity: 0.75 } : null),
      ]}
    >
      {children}
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, color, disabled, bg }: { icon: IconName; label: string; onPress: () => void; color?: string; disabled?: boolean; bg?: string }) {
  const t = useTheme();
  return (
    <Tap accessibilityLabel={label} onPress={onPress} disabled={disabled} accessibilityState={{ disabled }} style={[s.icon, { backgroundColor: bg, opacity: disabled ? 0.3 : 1 }]}>
      <Icon name={icon} color={color ?? t.ink} />
    </Tap>
  );
}

export function Chip({ label, on, onPress, left, role = 'checkbox' }: { label: string; on: boolean; onPress: () => void; left?: ReactNode; role?: 'checkbox' | 'radio' }) {
  const t = useTheme();
  return (
    <Tap
      accessibilityRole={role}
      accessibilityState={{ checked: on }}
      aria-checked={on}
      accessibilityLabel={label}
      onPress={onPress}
      style={[s.chip, { borderRadius: ui.chip, backgroundColor: on ? t.primary : t.fill }]}
    >
      {left}
      {on && !left && <Icon name="check" size={17} color={t.onPrimary} />}
      <T k="sub" c={on ? t.onPrimary : t.ink} b={on}>{label}</T>
    </Tap>
  );
}

export function Segmented<V extends string | number>({ items, value, onChange, label }: { items: { v: V; label: string }[]; value: V; onChange: (v: V) => void; label: string }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[s.seg, { backgroundColor: t.fill, borderRadius: os === 'ios' ? 11 : 24 }]}>
      {items.map((i) => {
        const on = i.v === value;
        return (
          <Tap
            key={i.v}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            aria-checked={on}
            onPress={() => onChange(i.v)}
            style={[s.segItem, { borderRadius: os === 'ios' ? 8 : 20 }, on && { backgroundColor: os === 'ios' ? (t.dark ? '#5A4A3A' : '#FFFFFF') : t.primary }]}
          >
            <T k="sub" b={on} c={on && os === 'android' ? t.onPrimary : t.ink}>{i.label}</T>
          </Tap>
        );
      })}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return <View style={[{ backgroundColor: t.card, borderRadius: ui.radius, overflow: 'hidden' }, style]}>{children}</View>;
}

const s = StyleSheet.create({
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  chip: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', gap: 6, alignItems: 'center', overflow: 'hidden' },
  seg: { flexDirection: 'row', padding: 3 },
  segItem: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
