import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { buzz } from '../store';
import { useTheme } from '../theme';
import { shapeOf, type ShapeId } from '../types';
import { Glass } from './Glass';
import { T } from './UI';

const KW = 42, KH = 30;
const clamp = (v: number) => Math.max(1, Math.min(7, v));
/** 7段の標準的なスライダー。つまみだけがガラスで、段ごとに手応えを返す */
export function Dial({ value, onChange }: { value: ShapeId; onChange: (v: ShapeId) => void }) {
  const t = useTheme();
  const [w, setW] = useState(300);
  const x = useRef(new Animated.Value(value)).current, grow = useRef(new Animated.Value(1)).current;
  const live = useRef({ value, onChange, w, from: 1, still: t.reduceMotion });
  Object.assign(live.current, { value, onChange, w, still: t.reduceMotion });
  const snap = (v: number) => live.current.still ? x.setValue(v) : Animated.spring(x, { toValue: v, speed: 22, bounciness: 5, useNativeDriver: false }).start();
  useEffect(() => { snap(value); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (v: number) => {
    const n = Math.round(clamp(v)) as ShapeId;
    if (n !== live.current.value) { live.current.value = n; buzz('tick'); live.current.onChange(n); } else snap(n);
  };
  const hold = (v: boolean) => Animated.spring(grow, { toValue: v ? 1.22 : 1, speed: 24, bounciness: 8, useNativeDriver: false }).start();
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => { const l = live.current; l.from = clamp(1 + ((e.nativeEvent.locationX - KW / 2) / (l.w - KW)) * 6); hold(true); pick(l.from); },
    onPanResponderMove: (_, g) => pick(live.current.from + (g.dx / (live.current.w - KW)) * 6),
    onPanResponderRelease: () => hold(false), onPanResponderTerminate: () => hold(false), onPanResponderTerminationRequest: () => false,
  })).current;
  const i = shapeOf(value), step = (w - KW) / 6;
  const keys = Platform.OS === 'web' ? { onKeyDown: (e: { key: string; preventDefault: () => void }) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); pick(value + d); } } } : {};
  return (
    <View style={{ gap: 2 }}>
      <View {...pan.panHandlers} {...(keys as object)} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible focusable tabIndex={0}
        accessibilityRole="adjustable" accessibilityLabel="便の形" accessibilityHint="左がかたい、右がやわらかい"
        accessibilityValue={{ min: 1, max: 7, now: value, text: `7段階の${value}、${i.name}。${i.desc}` }} aria-valuemin={1} aria-valuemax={7} aria-valuenow={value} aria-valuetext={`${i.name}。${i.desc}`}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => pick(value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
        style={[{ height: 48, justifyContent: 'center', borderRadius: 24 }, Platform.OS === 'web' && ({ touchAction: 'none', userSelect: 'none', cursor: 'pointer' } as unknown as ViewStyle)]}>
        <View style={[s.track, { backgroundColor: t.fill }]} />
        <View style={[s.track, { left: KW / 2 + step * 2 - 6, right: undefined, width: step * 2 + 12, backgroundColor: t.mark, opacity: 0.42 }]} />
        {[0, 1, 2, 3, 4, 5, 6].map((n) => <View key={n} style={[s.dot, { left: KW / 2 + step * n - 2, backgroundColor: t.label3 }]} />)}
        <Animated.View style={[s.knob, { transform: [{ translateX: x.interpolate({ inputRange: [1, 7], outputRange: [0, Math.max(1, w - KW)], extrapolate: 'clamp' }) }, { scale: grow }] }]}>
          <Glass style={{ flex: 1, borderRadius: KH / 2 }} tint={t.dark ? '#E5E5EA' : '#FFFFFF'} />
        </Animated.View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} aria-hidden><T k="foot">かたい</T><T k="foot">ふつう</T><T k="foot">やわらかい</T></View>
    </View>
  );
}
const s = StyleSheet.create({
  track: { position: 'absolute', left: 0, right: 0, height: 6, borderRadius: 3, pointerEvents: 'none' },
  dot: { position: 'absolute', width: 4, height: 4, borderRadius: 2, top: 34, pointerEvents: 'none' },
  knob: { position: 'absolute', left: 0, width: KW, height: KH, pointerEvents: 'none' },
});
