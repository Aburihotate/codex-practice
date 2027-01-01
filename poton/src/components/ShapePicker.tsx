import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { SHAPES, shapeOf, type ShapeId } from '../types';
import { Shape } from './Shape';
import { T, Tap } from './UI';

const clamp = (v: number) => Math.max(1, Math.min(7, v));
const noSelect = (Platform.OS === 'web' ? { touchAction: 'pan-y', userSelect: 'none', cursor: 'grab' } : {}) as ViewStyle;
const KNOB = 34;

/**
 * 絵そのものを横に送るか、下のつまみを動かして形を選ぶ。
 * 左がかたい、右がやわらかい。絵とつまみは同じ位置の値(pos)で動く。
 */
export function ShapePicker({ value, onChange, size, drop }: { value: ShapeId; onChange: (v: ShapeId) => void; size: number; drop: Animated.Value }) {
  const t = useTheme();
  const { tick } = useStore();
  const pos = useRef(new Animated.Value(value)).current;
  const [rail, setRail] = useState(1);
  const live = useRef({ value, onChange, tick, rail, size, reduce: t.reduceMotion, start: 1, at: value as number });
  Object.assign(live.current, { onChange, tick, rail, size, reduce: t.reduceMotion });

  const settle = (v: number) => {
    live.current.at = v;
    if (live.current.reduce) pos.setValue(v);
    else Animated.spring(pos, { toValue: v, speed: 16, bounciness: 7, useNativeDriver: false }).start();
  };
  const pick = (v: number) => {
    const n = Math.round(clamp(v)) as ShapeId;
    if (n !== live.current.value) {
      live.current.value = n;
      live.current.tick();
      live.current.onChange(n);
    }
    return n;
  };
  const go = (v: number) => settle(pick(v));

  // 外から値が変わったとき(記録後のリセットなど)
  useEffect(() => {
    if (value !== live.current.value) { live.current.value = value; settle(value); }
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const moveTo = (v: number) => { live.current.at = clamp(v); pos.setValue(live.current.at); pick(v); };
  const hero = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => { pos.stopAnimation(); live.current.start = live.current.at; },
    onPanResponderMove: (_, g) => moveTo(live.current.start - g.dx / (live.current.size * 0.62)),
    onPanResponderRelease: (_, g) => go(live.current.at - g.vx * 0.5),
    onPanResponderTerminationRequest: () => false,
    onPanResponderTerminate: () => go(live.current.at),
  })).current;
  const railPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      const v = clamp(1 + ((e.nativeEvent.locationX - KNOB / 2) / (live.current.rail - KNOB)) * 6);
      live.current.start = v;
      settle(v); pick(v);
    },
    onPanResponderMove: (_, g) => { if (Math.abs(g.dx) > 2) moveTo(live.current.start + (g.dx / (live.current.rail - KNOB)) * 6); },
    onPanResponderRelease: () => go(live.current.at),
    onPanResponderTerminationRequest: () => false,
    onPanResponderTerminate: () => go(live.current.at),
  })).current;

  const info = shapeOf(value);
  const step = (rail - KNOB) / 6;
  const onKey = Platform.OS === 'web' ? {
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (d) { e.preventDefault(); go(live.current.value + d); }
    },
  } : {};

  return (
    <View style={{ width: '100%', alignItems: 'center' }}>
      <View {...hero.panHandlers} style={[{ height: size * 0.72, width: '100%', alignItems: 'center' }, noSelect]} accessible={false} aria-hidden>
        {SHAPES.map(({ id }) => {
          const r = [id - 2, id - 1, id, id + 1, id + 2];
          const d = id === value ? drop : null;
          return (
            <Animated.View
              key={id}
              pointerEvents="none"
              style={{
                position: 'absolute',
                opacity: Animated.multiply(
                  pos.interpolate({ inputRange: r, outputRange: [0, 0.3, 1, 0.3, 0], extrapolate: 'clamp' }),
                  d ? d.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }) : 1,
                ),
                transform: [
                  { translateX: pos.interpolate({ inputRange: r, outputRange: [size * 1.1, size * 0.68, 0, -size * 0.68, -size * 1.1], extrapolate: 'clamp' }) },
                  { translateY: d ? d.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, -size * 0.08, size * 1.15] }) : 0 },
                  { scale: pos.interpolate({ inputRange: r, outputRange: [0.4, 0.5, 1, 0.5, 0.4], extrapolate: 'clamp' }) },
                ],
              }}
            >
              <Shape id={id} width={size} color={t.dark ? '#A86E38' : '#8E5A2C'} />
            </Animated.View>
          );
        })}
      </View>

      <View style={{ alignItems: 'center', minHeight: 62, paddingHorizontal: 16 }} aria-hidden>
        <T k="title" c={t.onField} style={{ fontSize: 28, lineHeight: 36 }}>{info.name}</T>
        <T k="sub" c={t.onField2} style={{ textAlign: 'center' }}>{info.desc}</T>
      </View>

      <View style={s.railWrap}>
        <View
          {...railPan.panHandlers}
          {...(onKey as object)}
          accessible
          focusable
          tabIndex={0}
          accessibilityRole="adjustable"
          accessibilityLabel="便の形"
          accessibilityHint="左がかたい、右がやわらかい"
          accessibilityValue={{ min: 1, max: 7, now: value, text: `7段階の${value}、${info.name}。${info.desc}` }}
          aria-valuemin={1} aria-valuemax={7} aria-valuenow={value} aria-valuetext={`${info.name}。${info.desc}`}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => go(live.current.value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
          onLayout={(e) => setRail(e.nativeEvent.layout.width)}
          style={[s.rail, noSelect, Platform.OS === 'web' && ({ touchAction: 'none' } as ViewStyle)]}
        >
          <View pointerEvents="none" style={[s.track, { backgroundColor: t.fieldDeep }]} />
          <View pointerEvents="none" style={[s.track, { left: KNOB / 2 + step * 2 - 13, right: undefined, width: step * 2 + 26, backgroundColor: t.onField, opacity: 0.2 }]} />
          {SHAPES.map(({ id }) => (
            <View key={id} pointerEvents="none" style={[s.dot, { left: KNOB / 2 + step * (id - 1) - 3, backgroundColor: t.onField, opacity: 0.55 }]} />
          ))}
          <Animated.View
            pointerEvents="none"
            style={[s.knob, { backgroundColor: t.thumb, transform: [{ translateX: pos.interpolate({ inputRange: [1, 7], outputRange: [0, Math.max(1, rail - KNOB)], extrapolate: 'clamp' }) }] }]}
          />
        </View>
        <View style={s.ends} aria-hidden>
          <Tap tabIndex={-1} style={s.end} onPress={() => go(live.current.value - 1)}><T k="note" c={t.onField2} b>かたい</T></Tap>
          <T k="note" c={t.onField2} style={{ alignSelf: 'center' }}>このあたりが、ふつう</T>
          <Tap tabIndex={-1} style={[s.end, { alignItems: 'flex-end' }]} onPress={() => go(live.current.value + 1)}><T k="note" c={t.onField2} b>やわらかい</T></Tap>
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  railWrap: { width: '100%', paddingHorizontal: 24, marginTop: 8 },
  rail: { height: 44, justifyContent: 'center' },
  track: { position: 'absolute', left: 0, right: 0, height: 26, borderRadius: 13 },
  dot: { position: 'absolute', width: 6, height: 6, borderRadius: 3 },
  knob: { position: 'absolute', left: 0, width: KNOB, height: KNOB, borderRadius: KNOB / 2, boxShadow: '0 2px 6px rgba(42,26,14,.35)' },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
  end: { minHeight: 32, width: 76, justifyContent: 'center', borderRadius: 8 },
});
