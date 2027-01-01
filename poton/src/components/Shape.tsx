import { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { useTheme } from '../theme';
import type { ShapeId } from '../types';

/** 明るさを変えた色。k<0で暗く、k>0で明るく */
const tone = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

const lift = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = (c[0]! * 0.3 + c[1]! * 0.59 + c[2]! * 0.11) / 255;
  const k = Math.max(0, 0.42 - lum);
  return `#${c.map((v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join('')}`;
};

type Blob = [x: number, y: number, r: number];
const LUMPS: Blob[] = [[62, 92, 19], [100, 98, 21], [140, 93, 18], [82, 62, 19], [120, 62, 20], [168, 104, 11], [34, 104, 11]];
const BUMPS: Blob[] = [[42, 82, 21], [68, 70, 25], [96, 79, 27], [126, 69, 26], [154, 78, 22]];
const SOFT: [number, number, number, number, number][] = [[58, 90, 30, 19, -12], [106, 98, 31, 18, 6], [148, 84, 26, 17, -8], [88, 60, 27, 17, 8], [130, 55, 20, 14, -10]];
const SNAKE = 'M36 92 C58 52 84 54 102 74 S148 96 166 54';
const LOG = 'M44 84 C76 66 124 66 156 80';
const MUSH = 'M26 102 C18 90 30 80 40 82 C38 66 56 60 66 66 C70 48 94 44 104 56 C114 42 138 48 138 62 C152 56 168 66 162 80 C176 80 184 94 174 104 C168 114 150 108 140 113 C126 120 112 110 98 115 C82 121 70 110 56 114 C42 117 30 112 26 102 Z';
const PUDDLE = 'M20 92 C24 74 54 78 74 70 C98 60 124 64 142 74 C162 72 184 82 180 96 C176 110 148 106 130 112 C104 120 74 116 58 110 C38 112 18 106 20 92 Z';

/** 形1〜7の絵。光は左上から */
export const Shape = memo(function Shape({ id, color: raw = '#8E5A2C', width }: { id: ShapeId; color?: string; width: number }) {
  const { dark } = useTheme();
  // 暗い画面では、濃い色の絵が地に沈まないよう少し明るくする
  const color = dark ? lift(raw) : raw;
  const dk = tone(color, -0.32), hi = tone(color, 0.38), mid = tone(color, 0.1);
  const small = width < 60;
  const round = ([x, y, r]: Blob, i: number) => (
    <G key={i}>
      <Circle cx={x} cy={y} r={r} fill={dk} />
      <Circle cx={x - r * 0.07} cy={y - r * 0.1} r={r * 0.88} fill={color} />
      {!small && <Ellipse cx={x - r * 0.34} cy={y - r * 0.42} rx={r * 0.3} ry={r * 0.17} fill={hi} opacity={0.75} transform={`rotate(-28 ${x - r * 0.34} ${y - r * 0.42})`} />}
    </G>
  );
  const tube = (d: string, w: number) => (
    <G fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} stroke={dk} strokeWidth={w} />
      <Path d={d} stroke={color} strokeWidth={w * 0.84} transform="translate(-1 -3)" />
      <Path d={d} stroke={mid} strokeWidth={w * 0.42} transform="translate(-2 -7)" />
      {!small && <Path d={d} stroke={hi} strokeWidth={w * 0.1} opacity={0.75} transform={`translate(-3 ${-w * 0.28})`} />}
    </G>
  );
  return (
    <Svg width={width} height={width * 0.7} viewBox="0 0 200 140">
      {!small && <Ellipse cx={102} cy={118} rx={id === 7 ? 84 : 76} ry={9} fill="#000" opacity={0.13} />}
      {id === 1 && LUMPS.map(round)}
      {id === 2 && (<G>{BUMPS.map(round)}<Path d="M52 92 Q98 104 148 90" stroke={dk} strokeWidth={3} opacity={0.35} fill="none" strokeLinecap="round" /></G>)}
      {id === 3 && (
        <G>
          {tube(LOG, 48)}
          <G stroke={dk} strokeWidth={small ? 7 : 4} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Path d="M66 54 L71 66 L64 76" /><Path d="M92 51 L88 63 L97 73 L92 84" />
            <Path d="M122 53 L126 66 L118 76" /><Path d="M146 62 L142 74 L149 84" />
          </G>
        </G>
      )}
      {id === 4 && tube(SNAKE, 36)}
      {id === 5 && SOFT.map(([x, y, rx, ry, a], i) => (
        <G key={i} transform={`rotate(${a} ${x} ${y})`}>
          <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill={dk} />
          <Ellipse cx={x - 1} cy={y - 2.5} rx={rx * 0.93} ry={ry * 0.84} fill={color} />
          {!small && <Ellipse cx={x - rx * 0.3} cy={y - ry * 0.45} rx={rx * 0.34} ry={ry * 0.15} fill={hi} opacity={0.75} />}
        </G>
      ))}
      {id === 6 && (
        <G>
          <Path d={MUSH} fill={dk} />
          <Path d={MUSH} fill={color} transform="translate(3 0) scale(.965 .94)" />
          {!small && (
            <G fill="none" stroke={dk} strokeWidth={3.5} strokeLinecap="round" opacity={0.5}>
              <Path d="M58 86 q10 -9 20 0 q9 8 18 0" /><Path d="M112 78 q9 -8 18 0 q8 7 15 1" /><Path d="M88 102 q10 -6 20 0" />
            </G>
          )}
          {!small && <Path d="M52 72 q8 -8 16 -3 M80 60 q9 -9 19 -3 M116 56 q9 -4 14 3" stroke={hi} strokeWidth={4} opacity={0.7} strokeLinecap="round" fill="none" />}
        </G>
      )}
      {id === 7 && (
        <G>
          <Path d={PUDDLE} fill={dk} />
          <Path d={PUDDLE} fill={color} transform="translate(2 -1) scale(.98 .96)" />
          <Path d={PUDDLE} fill={mid} transform="translate(36 28) scale(.64 .62)" opacity={0.8} />
          <Path d="M52 84 Q82 72 112 75" stroke={hi} strokeWidth={small ? 8 : 5} opacity={0.75} strokeLinecap="round" fill="none" />
          <Path d="M100 24 C108 36 112 41 112 47 A12 12 0 0 1 88 47 C88 41 92 36 100 24 Z" fill={color} />
          <Path d="M150 42 C154 48 156 51 156 54 A6 6 0 0 1 144 54 C144 51 146 48 150 42 Z" fill={color} />
        </G>
      )}
    </Svg>
  );
});
