import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Stop } from 'react-native-svg';
import { DAY, fmtTime, startOfDay } from '../lib/date';
import { beadOf, tintKeys } from '../gl/tint';
import { hourOf, skyAt } from '../light';
import { useTheme } from '../theme';
import type { Entry } from '../types';
import { T } from './UI';

const at = (c: number, r: number, h: number) => { const a = (h / 24) * Math.PI * 2 - Math.PI / 2; return [c + Math.cos(a) * r, c + Math.sin(a) * r] as const; };

/**
 * 24時間の文字盤。角度が時刻、外側ほど新しい日。
 * 生活のリズムがそろうほど、玉は1本の線に近づく。
 */
export function Dial24({ entries, now, title, note }: { entries: Entry[]; now: number; title: string; note: string }) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const size = Math.min(w, 340), c = size / 2, ring = c - 24, out = ring - 16, inn = out * 0.53;
  const today = startOfDay(now);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={`24時間の文字盤。${note}${title}。${entries.slice(-7).map((e) => fmtTime(e.at)).join('、')}`} style={{ alignItems: 'center' }}>
      {size > 0 && (
        <View style={{ width: size, height: size, pointerEvents: 'none' }}>
          <Svg width={size} height={size}>
            <Defs>
              {tintKeys.map((k) => { const [lo, mid, hi] = beadOf(k === 'plain' ? undefined : k, t.dark); return <RadialGradient key={k} id={`bead-${k}`} cx="50%" cy="72%" r="70%"><Stop offset="0" stopColor={lo} /><Stop offset="0.55" stopColor={mid} /><Stop offset="1" stopColor={hi} /></RadialGradient>; })}
            </Defs>
            {/* 外の輪は、その時刻の空の色 */}
            {Array.from({ length: 96 }, (_, i) => {
              const [x0, y0] = at(c, ring, i / 4 - 0.02), [x1, y1] = at(c, ring, i / 4 + 0.27);
              return <Path key={i} d={`M${x0} ${y0}A${ring} ${ring} 0 0 1 ${x1} ${y1}`} stroke={t.dark ? lift(skyAt(i / 4, true)) : deepen(skyAt(i / 4, false))} strokeWidth={9} fill="none" />;
            })}
            {Array.from({ length: 24 }, (_, h) => { const [x0, y0] = at(c, out + 3, h), [x1, y1] = at(c, out + (h % 6 ? 0 : -4), h); return <Line key={h} x1={x0} y1={y0} x2={x1} y2={y1} stroke={t.label3} strokeWidth={h % 6 ? 1 : 1.8} strokeLinecap="round" opacity={0.6} />; })}
            {entries.map((e) => {
              const age = Math.min(27, Math.round((today - startOfDay(e.at)) / DAY)), r = 6.4 - (age / 27) * 2.2;
              const [x, y] = at(c, out - 13 - (age / 27) * (out - 13 - inn), hourOf(e.at));
              return [<Circle key={e.id} cx={x} cy={y} r={r} fill={`url(#bead-${e.color ?? 'plain'})`} stroke={t.card} strokeWidth={1} opacity={1 - (age / 27) * 0.45} />, <Circle key={`${e.id}h`} cx={x - r * 0.3} cy={y - r * 0.38} r={r * 0.24} fill="#FFFFFF" opacity={0.85 - (age / 27) * 0.4} />];
            })}
          </Svg>
          {[0, 6, 12, 18].map((h) => { const [x, y] = at(c, c - 9, h); return <T key={h} k="cap" style={{ position: 'absolute', left: x - 16, top: y - 8, width: 32, textAlign: 'center' }}>{h}</T>; })}
          <View style={{ position: 'absolute', left: c - inn + 6, right: c - inn + 6, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}><T k="cap" style={{ textAlign: 'center' }}>{note}</T><T k="title" maxFontSizeMultiplier={1.4} style={{ textAlign: 'center' }}>{title}</T></View>
        </View>
      )}
    </View>
  );
}
const shade = (hex: string, f: (v: number, m: number) => number) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), m = (v[0]! + v[1]! + v[2]!) / 3; return `rgb(${v.map((x) => Math.round(Math.max(0, Math.min(255, f(x, m))))).join(',')})`; };
// 細い輪では色が弱く見えるので、差を広げる
const deepen = (h: string) => shade(h, (x, m) => m - 14 + (x - m) * 2);
const lift = (h: string) => shade(h, (x, m) => m * 2.1 + 20 + (x - m) * 2.6);
