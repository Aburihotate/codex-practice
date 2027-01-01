import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { tint } from '../lib/forms';
import { radius, seed, settle, step, type Body, type Bowl } from '../lib/physics';
import { useTheme } from '../theme';
import type { Entry, ShapeId } from '../types';

const RIM = 16; // 口の高さ
const bowlOf = (w: number, h: number): Bowl => ({ w, h: h - RIM, corner: Math.min(w * 0.3, (h - RIM) * 0.62), wall: Math.max(3, w * 0.02) });
const sizeOf = (e: Entry) => [0.86, 1, 1.12][(e.amount ?? 2) - 1]!;
const outline = (b: Bowl, i = 0) =>
  `M${i} 0 V${b.h - b.corner} A${b.corner - i} ${b.corner - i} 0 0 0 ${b.corner} ${b.h - i} H${b.w - b.corner} A${b.corner - i} ${b.corner - i} 0 0 0 ${b.w - i} ${b.h - b.corner} V0`;

/** うつわに入った1つ。色はかたさ、模様と透け方は質感 */
const Stone = memo(function Stone({ id, shape, r }: { id: string; shape: ShapeId; r: number }) {
  const t = useTheme();
  const g = `st-${shape}-${t.dark ? 'n' : 'd'}`;
  const k = t.dark ? 0.08 : 0;
  const soft = shape >= 6, hard = shape <= 2;
  const ry = 18.6 - seed(id, 3) * 2.2;
  return (
    <Svg width={r * 2} height={r * 2} viewBox="0 0 40 40">
      <Defs>
        <RadialGradient id={g} cx="0.36" cy="0.28" rx="0.8" ry="0.8" fx="0.36" fy="0.28">
          <Stop offset="0" stopColor={tint(shape, k + (hard ? 0.3 : 0.5))} /><Stop offset="0.5" stopColor={tint(shape, k + 0.04)} /><Stop offset="1" stopColor={tint(shape, k - 0.3)} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={20} cy={20} rx={19.6} ry={ry} fill={`url(#${g})`} opacity={soft ? 0.8 : 1} />
      {hard && [0, 1, 2, 3, 4].map((i) => <Circle key={i} cx={11 + seed(id, 10 + i) * 18} cy={11 + seed(id, 20 + i) * 18} r={1 + seed(id, 30 + i)} fill={tint(shape, -0.4)} opacity={0.55} />)}
      {shape === 3 && <Path d="M7 24 Q16 18 22 23 T34 18" stroke={tint(3, -0.3)} strokeWidth={1.4} fill="none" opacity={0.6} strokeLinecap="round" />}
      {soft && <Path d="M10 27 Q19 36 31 27" stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.5} strokeLinecap="round" />}
    </Svg>
  );
});
/** つやは回転させない。光はいつも左上から */
const Shine = ({ r }: { r: number }) => (
  <View style={{ position: 'absolute', left: r * 0.46, top: r * 0.32, width: r * 0.52, height: r * 0.3, borderRadius: r, backgroundColor: '#FFFFFF', opacity: 0.55, transform: [{ rotate: '-28deg' }] }} />
);

type Node = { x: Animated.Value; y: Animated.Value; a: Animated.Value };

/** ガラスのうつわ。新しいつぶは上から落ち、押すと少し跳ねる。nudgeを増やすと揺れる */
export function Vessel({ entries, width, height, delay = 0, nudge = 0 }: { entries: Entry[]; width: number; height: number; delay?: number; nudge?: number }) {
  const t = useTheme();
  const b = useMemo(() => bowlOf(width, height), [width, height]);
  const r = radius(entries.length, b);
  const bodies = useRef<Body[]>([]);
  const nodes = useRef(new Map<string, Node>()).current;
  const raf = useRef(0);
  const prev = useRef({ b, r });
  const [, redraw] = useState(0);
  const first = useRef(true);

  const paint = () => {
    for (const o of bodies.current) {
      const n = nodes.get(o.id);
      if (!n) { nodes.set(o.id, { x: new Animated.Value(o.x - o.r), y: new Animated.Value(o.y - o.r), a: new Animated.Value(o.a) }); continue; }
      n.x.setValue(o.x - o.r); n.y.setValue(o.y - o.r); n.a.setValue(o.a);
    }
  };
  const run = () => {
    cancelAnimationFrame(raf.current);
    let calm = 0, n = 0, last = 0;
    const loop = (now: number) => {
      // 画面の更新頻度によらず、同じ速さで動かす
      const steps = last ? Math.min(5, Math.max(1, Math.round((now - last) / (1000 / 120)))) : 2;
      last = now;
      let m = 0;
      for (let i = 0; i < steps; i++) m = step(bodies.current, b);
      paint();
      n += steps;
      calm = m < 0.04 ? calm + 1 : 0;
      if (calm < 12 && n < 720) raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    const cur = bodies.current;
    const ids = new Set(entries.map((e) => e.id));
    const fresh = entries.filter((e) => !cur.some((o) => o.id === e.id));
    const resized = prev.current.b !== b;
    if (first.current || resized || fresh.length > 1) {
      bodies.current = settle(entries.map((e) => ({ id: e.id, size: sizeOf(e) })), b, r);
      nodes.clear();
      first.current = false;
      paint();
      redraw((v) => v + 1);
    } else {
      const kept = cur.filter((o) => ids.has(o.id));
      for (const o of kept) o.r = r * sizeOf(entries.find((e) => e.id === o.id)!);
      for (const e of fresh) {
        const size = r * sizeOf(e), x = b.w / 2 + (seed(e.id) - 0.5) * 24;
        kept.push({ id: e.id, x, y: -size - RIM - 30, px: x - (seed(e.id, 2) - 0.5) * 0.6, py: -size - RIM - 33, r: size, a: 0, wait: t.reduceMotion ? 0 : delay / 1000 });
      }
      bodies.current = kept;
      for (const id of nodes.keys()) if (!ids.has(id)) nodes.delete(id);
      paint();
      redraw((v) => v + 1);
      if (t.reduceMotion) { for (let i = 0; i < 400; i++) step(bodies.current, b); paint(); } else run();
    }
    prev.current = { b, r };
  }, [entries, b, r]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!nudge || t.reduceMotion) return;
    bodies.current.forEach((o) => { o.py = o.y + 1.6 + seed(o.id, nudge) * 1.8; o.px = o.x + (seed(o.id, nudge + 9) - 0.5) * 2.4; });
    run();
  }, [nudge]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const g = `gl-${t.light}`;
  return (
    <View style={{ width, height, pointerEvents: 'none' }} aria-hidden>
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={`${g}-in`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={t.dark ? 0.03 : 0.2} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={t.dark ? 0.12 : 0.6} /></LinearGradient>
          <RadialGradient id={`${g}-sh`} cx="0.5" cy="0.5" rx="0.5" ry="0.5"><Stop offset="0" stopColor={t.shade} stopOpacity={0.28} /><Stop offset="1" stopColor={t.shade} stopOpacity={0} /></RadialGradient>
        </Defs>
        <Ellipse cx={width / 2} cy={height - 5} rx={width * 0.42} ry={7} fill={`url(#${g}-sh)`} />
        <G transform={`translate(0 ${RIM / 2})`}><Path d={outline(b)} fill={`url(#${g}-in)`} /><Ellipse cx={width / 2} cy={0} rx={width / 2 - 1} ry={RIM / 2 - 1} fill="#FFFFFF" opacity={t.dark ? 0.05 : 0.3} /></G>
      </Svg>
      <View style={{ position: 'absolute', top: RIM / 2, left: 0 }}>
        {entries.map((e) => {
          const n = nodes.get(e.id), o = bodies.current.find((x) => x.id === e.id);
          if (!n || !o) return null;
          return (
            <Animated.View key={e.id} style={{ position: 'absolute', width: o.r * 2, height: o.r * 2, transform: [{ translateX: n.x }, { translateY: n.y }] }}>
              <Animated.View style={{ transform: [{ rotate: n.a.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] }) }] }}><Stone id={e.id} shape={e.shape} r={o.r} /></Animated.View>
              <Shine r={o.r} />
            </Animated.View>
          );
        })}
      </View>
      <Svg width={width} height={height} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={`${g}-e`} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={t.dark ? 0.55 : 0.95} /><Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={t.dark ? 0.15 : 0.5} /><Stop offset="1" stopColor={t.dark ? '#FFFFFF' : t.ink} stopOpacity={t.dark ? 0.35 : 0.22} /></LinearGradient>
          <LinearGradient id={`${g}-b`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0.72" stopColor={t.shade} stopOpacity={0} /><Stop offset="1" stopColor={t.shade} stopOpacity={0.16} /></LinearGradient>
        </Defs>
        <G transform={`translate(0 ${RIM / 2})`}>
          <Path d={outline(b)} fill={`url(#${g}-b)`} />
          <Path d={outline(b, 1.5)} fill="none" stroke={`url(#${g}-e)`} strokeWidth={3} />
          {/* 左側の細い映り込みと、右下の返し */}
          <Path d={`M${width * 0.045} ${b.h * 0.12} V${b.h - b.corner}`} stroke="#FFFFFF" strokeWidth={Math.max(2, width * 0.014)} strokeLinecap="round" opacity={t.dark ? 0.28 : 0.8} />
          <Path d={`M${b.w - b.corner} ${b.h - 8} A${b.corner - 8} ${b.corner - 8} 0 0 0 ${b.w - 8} ${b.h - b.corner}`} stroke="#FFFFFF" strokeWidth={2} fill="none" strokeLinecap="round" opacity={t.dark ? 0.16 : 0.55} />
          <Path d={`M1.5 0 A${width / 2 - 1.5} ${RIM / 2 - 1} 0 0 0 ${width - 1.5} 0 A${width / 2 - 1.5} ${RIM / 2 - 1} 0 0 0 1.5 0 Z`} fill="none" stroke={`url(#${g}-e)`} strokeWidth={2} />
        </G>
      </Svg>
    </View>
  );
}

/** 棚に並べる小さなうつわ。動かないので1枚の絵で描く */
export const MiniVessel = memo(function MiniVessel({ entries, width, height }: { entries: Entry[]; width: number; height: number }) {
  const t = useTheme();
  const K = 3; // 大きい寸法で積んでから縮める
  const b = useMemo(() => bowlOf(width * K, height * K), [width, height]);
  const bs = useMemo(() => settle(entries.map((e) => ({ id: e.id, size: sizeOf(e) })), b, radius(entries.length, b, 17), 160), [entries, b]);
  const shape = new Map(entries.map((e) => [e.id, e.shape]));
  return (
    <Svg width={width} height={height} viewBox={`-2 -4 ${b.w + 4} ${b.h + RIM}`} aria-hidden>
      <Path d={outline(b)} fill="#FFFFFF" opacity={t.dark ? 0.08 : 0.55} />
      {bs.map((o) => (
        <G key={o.id}><Circle cx={o.x} cy={o.y} r={o.r} fill={tint(shape.get(o.id)!, t.dark ? 0.08 : 0)} /><Circle cx={o.x - o.r * 0.25} cy={o.y - o.r * 0.3} r={o.r * 0.5} fill="#FFFFFF" opacity={0.28} /></G>
      ))}
      <Path d={outline(b, 2)} fill="none" stroke={t.dark ? '#FFFFFF66' : '#FFFFFF'} strokeWidth={5} />
    </Svg>
  );
});
