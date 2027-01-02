/** 時刻の光。空の色と、ガラスに差す光の色を、0〜24時の連続した値で持つ */
type Key = { h: number; light: string; dark: string; lamp: readonly [number, number, number] };
const KEYS: Key[] = [
  { h: 0, light: '#CBD2EE', dark: '#151A42', lamp: [0.84, 0.9, 1.12] },
  { h: 5, light: '#DCD2EC', dark: '#2A1F45', lamp: [0.98, 0.92, 1.08] },
  { h: 7, light: '#FCE0CD', dark: '#43291F', lamp: [1.12, 0.99, 0.87] },
  { h: 8.6, light: '#F3EED6', dark: '#2C3020', lamp: [1.05, 1, 0.95] },
  { h: 10, light: '#D3ECEA', dark: '#0C2F2D', lamp: [1, 1, 1] },
  { h: 15, light: '#CFE7F2', dark: '#0B2A38', lamp: [0.98, 1, 1.03] },
  { h: 16.4, light: '#F8EBCB', dark: '#37301A', lamp: [1.07, 1, 0.92] },
  { h: 18, light: '#FBCFBC', dark: '#48231D', lamp: [1.16, 0.93, 0.8] },
  { h: 20.5, light: '#DCCBEA', dark: '#2C1B45', lamp: [1, 0.89, 1.08] },
  { h: 24, light: '#CBD2EE', dark: '#151A42', lamp: [0.84, 0.9, 1.12] },
];
export const hourOf = (at: number) => { const d = new Date(at); return d.getHours() + d.getMinutes() / 60; };
const wrap = (h: number) => ((h % 24) + 24) % 24;
const span = (h: number) => { const v = wrap(h), i = Math.max(1, KEYS.findIndex((k) => k.h > v)); return [KEYS[i - 1]!, KEYS[i]!, (v - KEYS[i - 1]!.h) / (KEYS[i]!.h - KEYS[i - 1]!.h)] as const; };

export const lampAt = (h: number): number[] => { const [a, b, t] = span(h); return a.lamp.map((v, i) => v + (b.lamp[i]! - v) * t); };
export const skyAt = (h: number, dark: boolean): string => {
  const [a, b, t] = span(h), p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16), k = dark ? 'dark' : 'light';
  return '#' + [0, 1, 2].map((i) => Math.round(p(a[k], i) + (p(b[k], i) - p(a[k], i)) * t).toString(16).padStart(2, '0')).join('');
};
/** いまの値から、近いほうの回り方で次の時刻へ。23時から1時へは、2時間だけ進む */
export const nearest = (from: number, to: number) => from + wrap(to - from + 12) - 12;

/**
 * 空の光源の場所。朝は左の低いところ、昼は真上、夕方は右の低いところ、夜は高い月。
 * x: 左-1〜右1 / y: 低い0〜高い1。0時をまたいでも途切れない
 */
export const sunAt = (h: number) => ({ x: -Math.sin((h / 12) * Math.PI), y: 0.5 + 0.5 * Math.cos((h / 6) * Math.PI) });
/** ガラスと影に使う、光の来る向き */
export const rayAt = (h: number): number[] => {
  const s = sunAt(h), v = [s.x * 0.82 - 0.1, 0.5 + s.y * 0.42, 0.4], n = Math.hypot(...v);
  return v.map((x) => x / n);
};
/** 夜の深さ。0は昼、1は夜 */
export const nightAt = (h: number) => { const v = wrap(h), d = Math.min(v, 24 - v); return Math.max(0, Math.min(1, (6.2 - d) / 2.4)); };
