import { useRef, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { useInsets, useTheme } from '../theme';
import { T } from './UI';

/** 大きいタイトルの画面。スクロールすると、上の帯に小さなタイトルが現れる */
export function Page({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const t = useTheme();
  const inset = useInsets();
  const y = useRef(new Animated.Value(0)).current;
  const show = y.interpolate({ inputRange: [34, 58], outputRange: [0, 1], extrapolate: 'clamp' });
  const bar = Platform.OS === 'web' ? ({ backgroundColor: t.bg + 'B3', backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' } as object) : { backgroundColor: t.bg + 'F2' };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <Animated.ScrollView scrollEventThrottle={16} onScroll={Animated.event([{ nativeEvent: { contentOffset: { y } } }], { useNativeDriver: Platform.OS !== 'web' })}
        contentContainerStyle={{ paddingTop: inset.top + 52, paddingBottom: inset.bottom + 110, paddingHorizontal: 16, gap: 28, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <T k="large" accessibilityRole="header" style={{ marginBottom: -12, paddingHorizontal: 4 }}>{title}</T>
        {children}
      </Animated.ScrollView>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: inset.top + 50, pointerEvents: 'box-none' }}>
        <Animated.View style={[StyleSheet.absoluteFill, bar, { opacity: show, pointerEvents: 'none', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 }]} aria-hidden><T k="head">{title}</T></Animated.View>
        {action && <View style={{ position: 'absolute', right: 16, bottom: 3 }}>{action}</View>}
      </View>
    </View>
  );
}
