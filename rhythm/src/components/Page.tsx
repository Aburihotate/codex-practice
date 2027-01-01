import { useRef, type ReactNode, type Ref } from 'react';
import { Animated, Platform, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useInsets, useTheme } from '../theme';
import { T } from './UI';

/** 大きいタイトルの画面。heroなら、タイトルの代わりに中身が上端から始まる。スクロールすると、小さなタイトルが現れる */
export function Page({ title, action, children, hero, scroll }: { title: string; action?: ReactNode; children: ReactNode; hero?: boolean; scroll?: Ref<ScrollViewInstance> }) {
  const t = useTheme();
  const inset = useInsets();
  const y = useRef(new Animated.Value(0)).current;
  const show = y.interpolate({ inputRange: hero ? [60, 110] : [34, 58], outputRange: [0, 1], extrapolate: 'clamp' });
  const bar = Platform.OS === 'web' ? ({ backgroundColor: t.bg + 'B3', backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' } as object) : { backgroundColor: t.bg + 'F2' };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {/* 立体に落ちる光の、もとになる空 */}
      <Svg width="100%" height={620} style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }} preserveAspectRatio="none">
        <Defs><LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={t.sky} /><Stop offset="1" stopColor={t.bg} /></LinearGradient></Defs>
        <Rect width="100%" height="100%" fill="url(#sky)" />
      </Svg>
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
