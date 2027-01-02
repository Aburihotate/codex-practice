import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { Animated, Image, Platform, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { GRAIN } from '../gl/grain';
import { hourOf, lampAt, nearest, nightAt, skyAt, sunAt } from '../light';
import { useInsets, useTheme } from '../theme';
import { T } from './UI';

/** 大きいタイトルの画面。heroなら、タイトルの代わりに中身が上端から始まる。スクロールすると、小さなタイトルが現れる */
export function Page({ title, action, children, hero, scroll, hour }: { title: string; action?: ReactNode; children: ReactNode; hero?: boolean; scroll?: Ref<ScrollViewInstance>; /** 空の時刻。なければ、いま */ hour?: number }) {
  const t = useTheme();
  const inset = useInsets();
  const y = useRef(new Animated.Value(0)).current;
  const show = y.interpolate({ inputRange: hero ? [60, 110] : [34, 58], outputRange: [0, 1], extrapolate: 'clamp' });
  const bar = Platform.OS === 'web' ? ({ backgroundColor: t.bg + 'B3', backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' } as object) : { backgroundColor: t.bg + 'F2' };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Sky hour={hour ?? hourOf(Date.now())} />
      <Animated.ScrollView ref={scroll as never} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: Platform.OS !== 'web' })}
        contentContainerStyle={{ paddingTop: inset.top + (hero ? 10 : 52), paddingBottom: inset.bottom + 110, paddingHorizontal: 16, gap: hero ? 0 : 28, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        {!hero && <T k="large" accessibilityRole="header" style={{ marginBottom: -12, paddingHorizontal: 4 }}>{title}</T>}
        {children}
      </Animated.ScrollView>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: inset.top + 50, pointerEvents: 'box-none' }}>
        <Animated.View style={[StyleSheet.absoluteFill, bar, { opacity: show, pointerEvents: 'none', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 }]} aria-hidden><T k="head" maxFontSizeMultiplier={1.4}>{title}</T></Animated.View>
        {action && <View style={{ position: 'absolute', right: 16, bottom: 3 }}>{action}</View>}
      </View>
    </View>
  );
}

// 星の場所。毎回同じ空になるよう、決まった並びから作る
const scatter = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const STARS = Array.from({ length: 38 }, (_, i) => ({ x: scatter(i, 1) * 100, y: scatter(i, 2) * 62, r: 0.5 + ((i * 7) % 5) * 0.17, o: 0.3 + ((i * 11) % 7) * 0.09 }));
const GLOW = 620;
const HOURS = Array.from({ length: 145 }, (_, i) => i / 2 - 24);
/** 時刻の空。色を混ぜ替えるのではなく、時刻そのものが進む。だから間の夜明けや夕暮れも通る */
function Sky({ hour }: { hour: number }) {
  const t = useTheme();
  const now = useRef(hour), v = useRef(new Animated.Value(hour)).current;
  useEffect(() => {
    const to = nearest(now.current, hour);
    now.current = to;
    const done = () => { const h = ((to % 24) + 24) % 24; now.current = h; v.setValue(h); };
    if (t.reduceMotion) { done(); return; }
    const a = Animated.timing(v, { toValue: to, duration: 700, useNativeDriver: false });
    a.start(({ finished }) => finished && done());
    return () => a.stop();
  }, [hour, t.reduceMotion, v]);
  const { width } = useWindowDimensions();
  const by = (f: (h: number) => number) => v.interpolate({ inputRange: HOURS, outputRange: HOURS.map(f), extrapolate: 'clamp' });
  const warm = (h: number) => Math.max(0, Math.min(1, (lampAt(h)[0]! - 0.96) / 0.14));
  const glow = (id: string, color: string, o: (h: number) => number) => (
    <Animated.View style={{ position: 'absolute', left: -GLOW / 2, top: -GLOW / 2, width: GLOW, height: GLOW, opacity: by(o), transform: [{ translateX: by((h) => width * (0.5 + sunAt(h).x * 0.4)) }, { translateY: by((h) => 300 - sunAt(h).y * 230) }] }}>
      <Svg width={GLOW} height={GLOW}><Defs><RadialGradient id={id} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={color} stopOpacity={1} /><Stop offset="0.16" stopColor={color} stopOpacity={0.72} /><Stop offset="0.42" stopColor={color} stopOpacity={0.24} /><Stop offset="0.7" stopColor={color} stopOpacity={0.06} /><Stop offset="1" stopColor={color} stopOpacity={0} /></RadialGradient></Defs><Rect width={GLOW} height={GLOW} fill={`url(#${id})`} /></Svg>
    </Animated.View>
  );
  return (
    <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 640, overflow: 'hidden', pointerEvents: 'none', backgroundColor: v.interpolate({ inputRange: HOURS, outputRange: HOURS.map((h) => skyAt(h, t.dark)), extrapolate: 'clamp' }) }}>
      {/* 空に光源を1つ置く。ガラスの照りと影は、ここから差す光にそろえてある */}
      {t.dark && <Animated.View style={[StyleSheet.absoluteFill, { opacity: by(nightAt) }]}><Svg width="100%" height="100%">{STARS.map((s, i) => <Circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="#FFFFFF" opacity={s.o * (1 - s.y / 75)} />)}</Svg></Animated.View>}
      {glow('sunw', t.dark ? '#FF9A57' : '#FFF6E6', (h) => warm(h) * (t.dark ? 0.42 : 1))}
      {glow('sunc', t.dark ? '#8FB6FF' : '#FFFFFF', (h) => (1 - warm(h)) * (t.dark ? 0.26 : 0.9))}
      <Svg width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs><LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={t.bg} stopOpacity={0} /><Stop offset="0.45" stopColor={t.bg} stopOpacity={0.42} /><Stop offset="1" stopColor={t.bg} stopOpacity={1} /></LinearGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#sky)" />
      </Svg>
      <Image source={{ uri: GRAIN }} resizeMode="repeat" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} accessible={false} alt="" />
    </Animated.View>
  );
}
