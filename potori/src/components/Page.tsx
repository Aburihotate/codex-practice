import { useEffect, useRef, type ReactNode, type Ref } from 'react';
import { Animated, Platform, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { hourOf, nearest, skyAt } from '../light';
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
        <Animated.View style={[StyleSheet.absoluteFill, bar, { opacity: show, pointerEvents: 'none', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 }]} aria-hidden><T k="head">{title}</T></Animated.View>
        {action && <View style={{ position: 'absolute', right: 16, bottom: 3 }}>{action}</View>}
      </View>
    </View>
  );
}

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
  return (
    <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 640, pointerEvents: 'none', backgroundColor: v.interpolate({ inputRange: HOURS, outputRange: HOURS.map((h) => skyAt(h, t.dark)), extrapolate: 'clamp' }) }}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs><LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={t.bg} stopOpacity={0} /><Stop offset="0.45" stopColor={t.bg} stopOpacity={0.42} /><Stop offset="1" stopColor={t.bg} stopOpacity={1} /></LinearGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#sky)" />
      </Svg>
    </Animated.View>
  );
}
