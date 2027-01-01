import { AMOUNTS, FLAGS, SHAPES, colorOf, shapeOf, type Entry } from '../types.ts';
import { dayKey, fmtShort, fmtTime } from './date.ts';
import type { Stats } from './insights';

export const detailText = (e: Entry) =>
  [
    colorOf(e.color)?.name,
    e.amount && `量は${AMOUNTS[e.amount - 1]!.name}`,
    ...FLAGS.filter((f) => e.flags.includes(f.id)).map((f) => f.name),
  ]
    .filter(Boolean)
    .join('、');

export function reportText(s: Stats): string {
  const lines = [
    `排便の記録(直近${s.days}日間)`,
    `回数: ${s.count}回(週あたり約${s.perWeek.toFixed(1)}回)`,
    `最も長い間隔: 約${s.longestGapDays.toFixed(1)}日`,
    '',
    '形(ブリストル便形状スケール)',
    ...SHAPES.map((x) => `  ${x.id} ${x.name}: ${s.byShape[x.id - 1]}回`),
  ];
  const fl = FLAGS.filter((f) => s.flags[f.id]);
  if (fl.length) lines.push('', '気になること', ...fl.map((f) => `  ${f.name}: ${s.flags[f.id]}回`));
  lines.push('', '日ごとの記録');
  for (const e of [...s.entries].reverse()) {
    const d = detailText(e);
    lines.push(
      `  ${fmtShort(e.at)} ${fmtTime(e.at)} 形${e.shape} ${shapeOf(e.shape).name}${d ? ` / ${d}` : ''}${e.note ? ` / ${e.note}` : ''}`,
    );
  }
  return lines.join('\n');
}

// 表計算ソフトで式として実行されないよう、先頭記号を無効にする
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
export const toCsv = (entries: Entry[]) =>
  [
    '日付,時刻,形,形の名前,色,量,気になること,メモ',
    ...[...entries]
      .sort((a, b) => a.at - b.at)
      .map((e) =>
        [
          dayKey(e.at),
          fmtTime(e.at),
          String(e.shape),
          shapeOf(e.shape).name,
          colorOf(e.color)?.name ?? '',
          e.amount ? AMOUNTS[e.amount - 1]!.name : '',
          FLAGS.filter((f) => e.flags.includes(f.id)).map((f) => f.name).join('・'),
          e.note ?? '',
        ]
          .map(cell)
          .join(','),
      ),
  ].join('\n');
