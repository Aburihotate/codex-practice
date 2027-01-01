import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { H, W, tint, type Touch } from '../lib/forms';
import { useStore } from '../store';
import { sp, useTheme } from '../theme';
import { SHAPES, shapeOf, type ShapeId } from '../types';
import { Tsubu } from './Tsubu';
import { T, Tap } from './UI';

const clamp = (v: number) => Math.max(1, Math.min(7, v));
const PULL = 84; // ここまで下げると記録になる

/**
 * つぶを左右にこねて、かたさを決める。左=かたい、右=やわらかい。
 * かたいつぶは小さく速く、やわらかいつぶは大きくゆっくり揺れて止まる。
 * 下へ引いて放すと、そのままうつわへ落ちる。
 */
export function Knead({ value, onChange, onDrop, onArm, width, fallen }: {
  value: ShapeId; onChange: (v: ShapeId) => void; onDrop: () => void; onArm: (v: boolean) => void; width: number; fallen: boolean;
}) {
  const t = useTheme();
  const { tick, hideToast } = useStore();
  const [view, setView] = useState({ s: value as number, wob: 0, touch: null as Touch | null });
  const sim = useRef({ s: value as number, v: 0, to: value as number, wob: 0, wv: 0, tr: 0, tto: 0, tx: 0, ty: 0, raf: 0, held: false }).current;
  const y = useRef(new Animated.Value(0)).current;
  const fall = useRef(new Animated.Value(0)).current;
  const live = useRef({ value, onChange, onDrop, onArm, tick, width, still: t.reduceMotion, start: 1, axis: '' as '' | 'x' | 'y', armed: false });
  Object.assign(live.current, { onChange, onDrop, onArm, tick, width, still: t.reduceMotion });

  const draw = () => setView({ s: sim.s, wob: sim.wob, touch: sim.tr > 1 ? { x: sim.tx, y: sim.ty, r: sim.tr } : null });
  const wake = () => {
    if (sim.raf) return;
    let last = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
      last = now;
      const soft = (sim.s - 1) / 6;
      if (live.current.still) { sim.s = sim.to; sim.v = sim.wob = sim.wv = 0; sim.tr = 0; }
      else {
        for (let i = 0; i < 2; i++) {
          const h = dt / 2;
          sim.v += ((sim.to - sim.s) * 260 - sim.v * 24) * h;
          sim.s += sim.v * h;
          sim.wv += (-sim.wob * (620 - soft * 420) - sim.wv * (16 - soft * 11) + sim.v * (6 + soft * 26)) * h;
          sim.wob += sim.wv * h;
          sim.tr += (sim.tto - sim.tr) * Math.min(1, h * 16);
        }
      }
      draw();
      const calm = Math.abs(sim.to - sim.s) < 0.004 && Math.abs(sim.v) < 0.02 && Math.abs(sim.wob) < 0.05 && Math.abs(sim.wv) < 0.5 && Math.abs(sim.tto - sim.tr) < 0.3;
      if (calm && !sim.held) { sim.s = sim.to; sim.wob = 0; if (!sim.tto) sim.tr = 0; draw(); sim.raf = 0; } else sim.raf = requestAnimationFrame(loop);
    };
    sim.raf = requestAnimationFrame(loop);
  };
  useEffect(() => () => cancelAnimationFrame(sim.raf), [sim]);

  const pick = (v: number) => {
    const n = Math.round(clamp(v)) as ShapeId;
    if (n !== live.current.value) { live.current.value = n; live.current.tick(); hideToast(); live.current.onChange(n); }
    return n;
  };
  const go = (v: number) => { sim.to = pick(v); wake(); };

  useEffect(() => { if (value !== live.current.value) { live.current.value = value; sim.to = value; wake(); } }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  // 記録すると縮みながら落ち、次のつぶが生まれる
  useEffect(() => {
    if (fallen) {
      Animated.timing(fall, { toValue: 1, duration: t.reduceMotion ? 0 : 360, easing: Easing.in(Easing.quad), useNativeDriver: false }).start();
    } else {
      y.setValue(0);
      fall.stopAnimation();
      if (t.reduceMotion) fall.setValue(0);
      else { fall.setValue(-1); Animated.spring(fall, { toValue: 0, speed: 10, bounciness: 10, useNativeDriver: false }).start(); }
      sim.wv += 30; wake();
    }
  }, [fallen]); // eslint-disable-line react-hooks/exhaustive-deps

  const arm = (v: boolean) => { if (v !== live.current.armed) { live.current.armed = v; live.current.onArm(v); if (v) live.current.tick(); } };
  const release = (commit: boolean) => {
    const l = live.current;
    sim.held = false; sim.tto = 0;
    const drop = commit && l.armed;
    arm(false);
    if (drop) l.onDrop();
    else Animated.spring(y, { toValue: 0, speed: 14, bounciness: 10, useNativeDriver: false }).start();
    if (l.axis === 'x') go(sim.to + sim.v * 0.02); else wake();
    l.axis = '';
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      const k = W / live.current.width;
      live.current.start = sim.to; live.current.axis = '';
      sim.held = true; sim.tx = e.nativeEvent.locationX * k; sim.ty = Math.min(H - 50, Math.max(40, e.nativeEvent.locationY * k)); sim.tto = 17;
      wake();
    },
    onPanResponderMove: (_, g) => {
      const l = live.current;
      if (!l.axis && Math.hypot(g.dx, g.dy) > 7) l.axis = Math.abs(g.dx) >= Math.abs(g.dy) ? 'x' : 'y';
      if (l.axis === 'x') { sim.to = clamp(l.start + g.dx / 38); pick(sim.to); }
      if (l.axis === 'y') { sim.tto = 0; const d = Math.max(-14, g.dy); y.setValue(d > PULL ? PULL + (d - PULL) * 0.35 : d); arm(g.dy > PULL); }
    },
    onPanResponderRelease: () => release(true),
    onPanResponderTerminate: () => release(false),
    onPanResponderTerminationRequest: () => false,
  })).current;

  const info = shapeOf(value);
  const keys = Platform.OS === 'web' ? {
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (d) { e.preventDefault(); go(live.current.value + d); }
    },
  } : {};

  return (
    <View style={{ alignItems: 'center', width: '100%' }}>
      <Animated.View style={{ zIndex: 2, transform: [
        { translateY: Animated.add(y, fall.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 0, width * 0.86] })) },
        { scale: fall.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0.12] }) },
      ], opacity: fall.interpolate({ inputRange: [-1, -0.9, 0.86, 1], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }) }}>
        <View
          {...pan.panHandlers} {...(keys as object)}
          accessible focusable tabIndex={0}
          accessibilityRole="adjustable" accessibilityLabel="便のかたさ" accessibilityHint="左がかたい、右がやわらかい"
          accessibilityValue={{ min: 1, max: 7, now: value, text: `7段階の${value}、${info.name}。${info.desc}` }}
          aria-valuemin={1} aria-valuemax={7} aria-valuenow={value} aria-valuetext={`${info.name}。${info.desc}`}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => go(live.current.value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
          style={[{ width, height: (width * H) / W, borderRadius: 40 }, Platform.OS === 'web' && ({ touchAction: 'none', userSelect: 'none', cursor: 'grab' } as unknown as ViewStyle)]}
        >
          <View style={{ pointerEvents: 'none' }}><Tsubu s={view.s} width={width} wob={view.wob} touch={view.touch} /></View>
        </View>
      </Animated.View>

      <Animated.View style={{ alignItems: 'center', opacity: y.interpolate({ inputRange: [0, 56], outputRange: [1, 0], extrapolate: 'clamp' }) }} aria-hidden>
        <T k="title">{info.name}</T>
        <T k="note" style={{ textAlign: 'center' }}>{info.desc}</T>
      </Animated.View>

      <View style={s.scale}>
        <T k="note" style={{ width: 72, textAlign: 'right' }} aria-hidden>かたい</T>
        <View style={{ flexDirection: 'row' }}>
          {SHAPES.map(({ id, name }) => {
            const on = id === value, mid = id >= 3 && id <= 5;
            return (
              <Tap key={id} tabIndex={-1} accessibilityLabel={`${name}を選ぶ`} onPress={() => go(id)} hitSlop={{ top: 4, bottom: 4 }} style={s.hit}>
                <View style={{ width: on ? 16 : mid ? 10 : 6, height: on ? 16 : mid ? 10 : 6, borderRadius: 9, backgroundColor: on ? tint(id, t.dark ? 0.1 : -0.08) : t.ink, opacity: on ? 1 : mid ? 0.42 : 0.3 }} />
              </Tap>
            );
          })}
        </View>
        <T k="note" style={{ width: 72 }} aria-hidden>やわらかい</T>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  scale: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: sp.s, marginTop: sp.xs },
  hit: { width: 26, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 13 },
});
