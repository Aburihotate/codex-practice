import type { ColorId, Entry, FlagId, ShapeId } from '../types';
import { addDays, startOfDay, HOUR, MIN } from './date.ts';

// [何日前, 時, 分, 形, 色, 量, 気になること, メモ]
type Row = [number, number, number, ShapeId, ColorId?, (1 | 2 | 3)?, FlagId[]?, string?];
const ROWS: Row[] = [
  [1, 7, 12, 4, 'brown', 2],
  [2, 7, 35, 4, 'brown', 2],
  [3, 8, 5, 3, 'brown', 2],
  [5, 7, 48, 2, 'dark', 1, ['strain'], '出張で水分が少なかった'],
  [6, 21, 10, 3, 'brown', 2],
  [7, 7, 20, 4, 'ochre', 3],
  [8, 7, 31, 4, 'brown', 2],
  [9, 7, 5, 4, 'brown', 2],
  [9, 12, 40, 5, 'ochre', 2],
  [9, 21, 20, 6, 'ochre', 1],
  [10, 7, 15, 4, 'brown', 2],
  [12, 8, 22, 3, 'brown', 2],
  [13, 7, 41, 4, 'brown', 3],
  [14, 13, 2, 6, 'ochre', 2, ['pain'], '辛いものを食べた'],
  [14, 18, 30, 5, 'ochre', 1],
  [15, 7, 28, 4, 'brown', 2],
  [16, 7, 52, 4, 'brown', 2],
  [19, 9, 10, 1, 'dark', 1, ['strain', 'residual']],
  [20, 7, 33, 3, 'brown', 2, ['medicine']],
  [21, 7, 18, 4, 'brown', 2],
  [22, 7, 44, 4, 'brown', 2],
  [23, 22, 5, 5, 'ochre', 2],
  [25, 7, 25, 4, 'brown', 2],
  [26, 8, 1, 3, 'brown', 2],
  [27, 7, 37, 4, 'brown', 2],
  [29, 7, 30, 4, 'brown', 2],
  [30, 7, 55, 3, 'brown', 2],
  [32, 8, 12, 2, 'dark', 1, ['strain']],
  [33, 7, 22, 4, 'brown', 3],
  [35, 7, 40, 4, 'brown', 2],
  [36, 12, 50, 5, 'ochre', 2],
  [38, 7, 29, 4, 'brown', 2],
  [40, 7, 47, 3, 'brown', 2],
  [41, 7, 33, 4, 'brown', 2],
  [43, 8, 9, 4, 'brown', 2],
  [46, 7, 21, 2, 'dark', 1],
  [47, 7, 58, 3, 'brown', 2],
  [49, 7, 36, 4, 'brown', 2],
];

// 半年分の見えを確かめるための、それより前の記録。週4〜6回ほどの、決まった並び
const SHAPES: ShapeId[] = [4, 3, 4, 4, 5, 2, 4, 3, 4, 4, 6, 4, 3];
for (let d = 51, i = 0; d < 178; d += [1, 1, 2, 1, 3, 1, 2][i % 7]!, i++) ROWS.push([d, 7 + (i % 5 === 3 ? 5 : 0), (i * 17) % 60, SHAPES[i % 13]!, 'brown', 2]);

/** プレビュー専用のサンプル。製品版では読み込まない */
export const sampleEntries = (now: number): Entry[] =>
  ROWS.map(([d, h, m, shape, color, amount, flags, note], i) => ({
    id: `sample-${i}`,
    at: addDays(startOfDay(now), -d) + h * HOUR + m * MIN,
    shape,
    color,
    amount,
    flags: flags ?? [],
    note,
  }));
