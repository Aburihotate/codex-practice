import type { ColorId } from '../types';

type V = readonly [number, number, number];
/** sig: 厚みのぶん、光の三原色をどれだけ吸うか / glow: 中で集まって下にたまる光の色 */
export type Tint = { sig: V; glow: V };
/** 便の色を、色のついたガラスに置きかえる。塗らずに透かすので、濃い色でも重くならない */
const TINTS: Record<ColorId, Tint> = {
  ochre: { sig: [0.25, 0.95, 3.2], glow: [1, 0.68, 0.18] },
  brown: { sig: [0.75, 1.75, 3.7], glow: [0.86, 0.44, 0.15] },
  dark: { sig: [1.8, 3.1, 4.6], glow: [0.52, 0.24, 0.11] },
  green: { sig: [1.35, 1.05, 3.1], glow: [0.52, 0.53, 0.17] },
  black: { sig: [4.2, 4.4, 4.4], glow: [0.33, 0.32, 0.37] },
  red: { sig: [0.6, 4.2, 3.8], glow: [0.95, 0.13, 0.11] },
  pale: { sig: [0.3, 0.5, 1.15], glow: [0.93, 0.83, 0.63] },
};
/** 色を選んでいないときは、ぽとりの色 */
const PLAIN: Tint = { sig: [2.5, 0.27, 0.3], glow: [0.16, 0.88, 0.83] };
export const tintOf = (c?: ColorId): Tint => (c ? TINTS[c] : PLAIN);
export const tintKeys: (ColorId | 'plain')[] = ['plain', 'ochre', 'brown', 'dark', 'green', 'black', 'red', 'pale'];

/** 文字盤の小さな玉の、下・中・上の色 */
export const beadOf = (c?: ColorId, dark = false) => {
  const g = tintOf(c).glow, rgb = (k: number, a: number) => `rgb(${g.map((v) => Math.round(Math.min(1, v * k + a) * 255)).join(',')})`;
  return dark ? [rgb(1, 0.16), rgb(0.76, 0.06), rgb(0.5, 0.05)] as const : [rgb(1, 0.1), rgb(0.78, 0), rgb(0.55, 0)] as const;
};
