import { Children, useEffect, useRef, type ReactNode } from 'react';
import { Animated, Image, Platform, Pressable, StyleSheet, Text as RNText, useWindowDimensions, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { os } from '../env';
import { THUMBS } from '../gl/thumbs';
import { R, useTheme } from '../theme';
import type { ColorId, ShapeId } from '../types';
import { Glass } from './Glass';
import { Icon } from './Icon';
import type { IconProps } from './icons';

// iOSの文字スタイルと同じ寸法。太さで階層を作る
const TYPE = {
  large: [34, 41, '700'], title: [22, 28, '700'], title3: [20, 25, '600'], head: [17, 22, '600'], body: [17, 22, '400'], sub: [15, 20, '400'], foot: [13, 18, '400'], cap: [12, 16, '500'],
} as const;
const web = Platform.OS === 'web';
const family = web ? { fontFamily: os === 'ios' ? '-apple-system,"SF Pro Text",Inter,"Hiragino Sans","Noto Sans JP",sans-serif' : 'Roboto,"Noto Sans JP",sans-serif' } : null;
/** 数字は丸い書体。ヘルスケアの数値と同じ約束 */
const rounded: TextStyle | null = os !== 'ios' ? null : { fontFamily: web ? 'ui-rounded,"SF Pro Rounded",Nunito,"Hiragino Maru Gothic ProN","Noto Sans JP",sans-serif' : 'ui-rounded' };

export function T({ k = 'body', c, b, style, ...p }: TextProps & { k?: keyof typeof TYPE; c?: string; b?: boolean }) {
  const t = useTheme();
  const [fontSize, lineHeight, w] = TYPE[k], max = p.maxFontSizeMultiplier ?? (k === 'large' ? 1.5 : k === 'title' ? 2.4 : k === 'cap' ? 1.3 : undefined);
  const base = { fontSize, lineHeight, fontWeight: b ? '600' as const : t.bold && w === '400' ? '600' as const : w, color: c ?? (k === 'foot' || k === 'cap' ? t.label2 : t.label) };
  return <RNText {...p} maxFontSizeMultiplier={max} style={[family, base, style, web && t.text > 1 && grow(StyleSheet.flatten([base, style]) as TextStyle, Math.min(t.text, max || 9))]} />;
}
/** Webには文字の拡大がないので、実機と同じ寸法になるよう自分で掛ける */
const grow = (v: TextStyle, k: number): TextStyle => ({ fontSize: (v.fontSize ?? 17) * k, lineHeight: (v.lineHeight as number) * k });
/** 文字を大きくしている人と、幅の狭い画面では、横並びをやめて縦に積む */
export const useStack = () => { const { width } = useWindowDimensions(), { text } = useTheme(); return text > 1.3 || width < 350; };
/** 数と単位。単位は小さく、色を引く */
export function Num({ parts, size = 32, style }: { parts: [string, string][]; size?: number; style?: StyleProp<TextStyle> }) {
  const t = useTheme(), k = web ? Math.min(t.text, 1.35) : 1;
  return (
    <RNText maxFontSizeMultiplier={1.35} style={[family, { lineHeight: size * 1.2 * k, textAlign: 'center' }, style]}>
      {parts.map(([n, u], i) => (
        <RNText key={i}>
          <RNText style={[rounded, { fontSize: size * k, fontWeight: '600', color: t.label }]}>{n}</RNText>
          <RNText style={{ fontSize: Math.max(15, size * 0.5) * k, fontWeight: '600', color: t.label2 }}>{` ${u}${i < parts.length - 1 ? ' ' : ''}`}</RNText>
        </RNText>
      ))}
    </RNText>
  );
}

export function Tap({ style, children, ripple, dim = 0.5, ...p }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: ReactNode; ripple?: string; dim?: number }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" android_ripple={{ color: ripple ?? t.fill }} {...p} style={({ pressed }) => [style, pressed && (os === 'ios' || web) && { opacity: dim }]}>{children}</Pressable>
  );
}

export function GlassButton({ icon, label, onPress, tint, size = 44 }: { icon: IconProps['name']; label: string; onPress: () => void; tint?: string; size?: number }) {
  const t = useTheme();
  return (
    <Glass tint={tint} style={{ width: size, height: size, borderRadius: size / 2 }}>
      <Tap onPress={onPress} accessibilityLabel={label} dim={0.6} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: size / 2, overflow: 'hidden' }}>
        <Icon name={icon} color={tint ? t.onTint : t.label} size={size * 0.46} bold />
      </Tap>
    </Glass>
  );
}

/** 標準のまとまったリスト。区切り線は文字の頭にそろえる */
export function Group({ title, footer, children, inset = 16 }: { title?: string; footer?: string; children: ReactNode; inset?: number }) {
  const t = useTheme();
  const items = Children.toArray(children);
  return (
    <View>
      {title && <T k="head" c={t.label2} style={s.gtitle} accessibilityRole="header">{title}</T>}
      <View style={{ backgroundColor: t.card, borderRadius: R, overflow: 'hidden' }}>
        {items.map((c, i) => <View key={i}>{i > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.sep, marginLeft: inset, marginRight: os === 'ios' ? 16 : 0 }} />}{c}</View>)}
      </View>
      {footer && <T k="foot" style={s.gfoot}>{footer}</T>}
    </View>
  );
}
export function Row({ label, value, onPress, icon, chevron, color, disabled, wide }: { label: string; value?: ReactNode; onPress?: () => void; icon?: IconProps['name']; chevron?: boolean; color?: string; disabled?: boolean; /** 値の幅が広く、大きい文字では次の行に置く */ wide?: boolean }) {
  const t = useTheme(), stack = useStack() && !!value && (typeof value === 'string' || wide);
  const body = (
    <>
      {icon && <Icon name={icon} color={t.tint} size={21} />}
      <T c={disabled ? t.label3 : color} style={stack ? { width: '100%' } : { flex: 1 }}>{label}</T>
      {typeof value === 'string' ? <T c={t.label2}>{value}</T> : value}
      {chevron && <Icon name="right" color={t.label3} size={14} bold />}
    </>
  );
  return onPress ? <Tap onPress={onPress} disabled={disabled} style={s.row}>{body}</Tap> : <View style={[s.row, stack && { flexDirection: 'column', alignItems: 'flex-start', gap: 2 }]}>{body}</View>;
}

export function Segmented<V extends string | number>({ items, value, onChange, label }: { items: [V, string][]; value: V | undefined; onChange: (v: V) => void; label: string }) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[s.seg, { backgroundColor: t.fill }]}>
      {items.map(([v, l]) => {
        const on = v === value;
        return (
          <Tap key={v} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(v)} style={[s.segi, on && { backgroundColor: t.dark ? '#636366' : '#FFFFFF', boxShadow: '0 2px 6px rgba(0,0,0,.12)' }]}>
            <T k="sub" b={on} maxFontSizeMultiplier={1.4}>{l}</T>
          </Tap>
        );
      })}
    </View>
  );
}

/** 幅いっぱいの主ボタン */
export function Primary({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Glass tint={t.tint} style={{ borderRadius: 27 }}>
      <Tap onPress={onPress} dim={0.7} ripple="#FFFFFF33" style={s.primary}><T k="head" c={t.onTint} maxFontSizeMultiplier={1.6}>{label}</T></Tap>
    </Glass>
  );
}

/** 中身が替わるときに、静かに現れる。keyを変えて使う */
export function Fade({ children, style, rise = 6 }: { children: ReactNode; style?: StyleProp<ViewStyle>; rise?: number }) {
  const t = useTheme();
  const a = useRef(new Animated.Value(t.reduceMotion ? 1 : 0)).current;
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: rise > 10 ? 380 : 220, useNativeDriver: !web }).start(); }, [a, rise]);
  return <Animated.View style={[style, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) }] }]}>{children}</Animated.View>;
}

export const Thumb = ({ id, color, width }: { id: ShapeId; color?: ColorId; width: number }) => <Image source={{ uri: THUMBS[color ?? 'plain'][id - 1] }} style={{ width, height: (width * 2) / 3 }} resizeMode="contain" accessible={false} alt="" />;

const s = StyleSheet.create({
  gtitle: { paddingHorizontal: 16, paddingBottom: 8 }, gfoot: { paddingHorizontal: 16, paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 16, paddingVertical: 8 },
  seg: { flexDirection: 'row', borderRadius: 18, padding: 2 }, segi: { flex: 1, minHeight: 34, borderRadius: 16, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  primary: { minHeight: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 27, overflow: 'hidden' },
});
