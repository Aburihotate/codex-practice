import { memo } from 'react';
import Svg, { Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { H, W, field, loops, pieces, tint, toPath, type Touch } from '../lib/forms';
import { useTheme } from '../theme';
import type { ShapeId } from '../types';

// 凹凸のある形だけに重ねる、やわらかな起伏。[しきい値, 光の方へのずれ]
const RELIEF: [number, number][] = [[1.5, 1.5], [2.2, 3], [3.4, 4.5], [5.4, 5.6], [9, 6.6]];
const near = (s: number, c: number, w: number) => Math.max(0, 1 - Math.abs(s - c) / w);

/** こねられる大きなつぶ。sは連続値。塊ごとに、うつわの中のつぶと同じ光を当てる */
export function Tsubu({ s, width, wob = 0, touch }: { s: number; width: number; wob?: number; touch?: Touch | null }) {
  const t = useTheme();
  const f = field(s, wob, touch);
  const ps = pieces(loops(f, 1));
  const soft = Math.max(0, Math.min(1, (s - 4.8) / 2));
  const hard = Math.max(0, Math.min(1, (3 - s) / 1.6));
  const relief = 0.2 * Math.max(near(s, 2, 1.3), near(s, 3, 0.9) * 0.5, near(s, 6, 1.1) * 0.9);
  const crack = near(s, 3, 0.8);
  const calm = 1 - Math.min(1, (touch?.r ?? 0) / 17) * soft; // 指で押している水面では、映り込みが消える
  const k = t.dark ? 0.1 * (1 + hard) : 0;
  const left = Math.min(...ps.map((p) => p.x)), right = Math.max(...ps.map((p) => p.x + p.w));
  return (
    <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <RadialGradient id="tsubu" cx="0.34" cy="0.24" rx="0.86" ry="0.92" fx="0.34" fy="0.24">
          <Stop offset="0" stopColor={tint(s, k + 0.44 - hard * 0.14)} /><Stop offset="0.3" stopColor={tint(s, k + 0.2 - hard * 0.06)} /><Stop offset="0.66" stopColor={tint(s, k)} /><Stop offset="1" stopColor={tint(s, k - 0.27)} />
        </RadialGradient>
        {/* 下のふちに回り込む、床からの照り返し */}
        <RadialGradient id="tsubu-b" cx="0.64" cy="0.86" rx="0.5" ry="0.3" fx="0.64" fy="0.86"><Stop offset="0" stopColor={tint(s, 0.55)} stopOpacity={0.34 + soft * 0.3} /><Stop offset="1" stopColor={tint(s, 0.4)} stopOpacity={0} /></RadialGradient>
        <RadialGradient id="tsubu-g" cx="0.5" cy="0.5" rx="0.5" ry="0.5"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} /><Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.5} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></RadialGradient>
        <RadialGradient id="tsubu-sh" cx="0.5" cy="0.5" rx="0.5" ry="0.5"><Stop offset="0" stopColor={t.dark ? t.shade : tint(s, -0.5)} stopOpacity={t.dark ? 0.6 : 0.42} /><Stop offset="0.55" stopColor={t.dark ? t.shade : tint(s, -0.3)} stopOpacity={0.16} /><Stop offset="1" stopColor={t.shade} stopOpacity={0} /></RadialGradient>
      </Defs>
      <Ellipse cx={(left + right) / 2 + 6} cy={185} rx={(right - left) * 0.52} ry={13} fill="url(#tsubu-sh)" />
      {ps.map((p, i) => <Path key={i} d={p.d} fill="url(#tsubu)" opacity={1 - soft * 0.1} />)}
      {relief > 0.01 && RELIEF.map(([th, off]) => <Path key={th} d={toPath(loops(f, th))} fill={tint(s, k + 0.4)} opacity={relief} transform={`translate(${-off} ${-off})`} />)}
      {crack > 0.02 && (
        <G stroke={tint(3, k - 0.34)} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={crack * 0.62}>
          <Path d="M108 84 L117 96 L112 109 L121 121" /><Path d="M166 72 L160 85 L169 97 L163 108" /><Path d="M196 104 L188 116 L195 128" /><Path d="M138 128 L146 138 L142 147" />
        </G>
      )}
      {ps.map((p, i) => {
        const gw = Math.min(p.w * 0.42, 70), gh = Math.min(p.h * 0.26, 26), cx = p.x + p.w * 0.34, cy = p.y + p.h * 0.24;
        return (
          <G key={i}>
            <Path d={p.d} fill="url(#tsubu-b)" />
            {p.w > 14 && <Ellipse cx={cx} cy={cy} rx={gw / 2} ry={gh / 2} fill="url(#tsubu-g)" opacity={(0.78 - hard * 0.34 + soft * 0.2) * calm} transform={`rotate(${p.w > p.h * 2.2 ? -3 : -24} ${cx} ${cy})`} />}
          </G>
        );
      })}
    </Svg>
  );
}

const cache = new Map<number, [string, string]>();
const paths = (id: number) => {
  if (!cache.has(id)) { const f = field(id); cache.set(id, [toPath(loops(f, 1)), toPath(loops(f, 2.6))]); }
  return cache.get(id)!;
};
/** 一覧やカレンダー用の小さな姿。大きなつぶと同じ輪郭を使う */
export const Mini = memo(function Mini({ id, width }: { id: ShapeId; width: number }) {
  const t = useTheme();
  const [a, b] = paths(id);
  const k = t.dark ? 0.16 : 0;
  return (
    <Svg width={width} height={width * 0.64} viewBox="30 30 240 154">
      <Path d={a} fill={tint(id, k - 0.06 * +!t.dark)} /><Path d={b} fill={tint(id, k + 0.24)} transform="translate(-4 -5)" opacity={0.75} />
    </Svg>
  );
});
