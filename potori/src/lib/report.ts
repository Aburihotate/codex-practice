import { AMOUNTS, COLORS, FLAGS, SHAPES, colorOf, shapeOf, type Entry } from '../types.ts';
import { addDays, dayKey, fmtShort, fmtTime, startOfDay } from './date.ts';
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

/** 書き出したCSVを読む。形式が違えばnull。読めない行は飛ばす */
export function fromCsv(text: string): { entries: Omit<Entry, 'id'>[]; skipped: number } | null {
  const rows: string[][] = [[]];
  let v = '', quoted = false;
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) { if (c !== '"') v += c; else if (src[i + 1] === '"') { v += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') { rows[rows.length - 1]!.push(v); v = ''; if (c === '\n') rows.push([]); }
    else v += c;
  }
  rows[rows.length - 1]!.push(v);
  const head = rows.shift()!;
  if (head.slice(0, 3).join() !== '日付,時刻,形') return null;
  const entries: Omit<Entry, 'id'>[] = [];
  let skipped = 0;
  for (const r of rows) {
    if (r.every((x) => !x)) continue;
    const d = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(r[0]!), h = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(r[1] ?? ''), shape = Number(r[2]);
    const at = d && h ? new Date(+d[1]!, +d[2]! - 1, +d[3]!, +h[1]!, +h[2]!) : null;
    // 2月30日のような日付は、別の日にずらさずに飛ばす
    if (!at || at.getMonth() !== +d![2]! - 1 || at.getDate() !== +d![3]! || at.getHours() > 23 || +h![1]! > 23 || +h![2]! > 59 || !Number.isInteger(shape) || shape < 1 || shape > 7) { skipped++; continue; }
    const flags = (r[6] ?? '').split('・'), note = (r[7] ?? '').replace(/^'(?=[=+\-@\t])/, '').slice(0, 200);
    const color = COLORS.find((c) => c.name === r[4])?.id, amount = AMOUNTS.find((a) => a.name === r[5])?.id;
    entries.push({ at: at.getTime(), shape: shape as Entry['shape'], ...(color && { color }), ...(amount && { amount }), flags: FLAGS.filter((f) => flags.includes(f.name)).map((f) => f.id), ...(note && { note }) });
  }
  return { entries, skipped };
}
/** いまの記録にないものだけを選ぶ。同じ分の同じ形は、同じ記録とみなす */
export function missing(now: Entry[], more: Omit<Entry, 'id'>[]): Entry[] {
  const key = (e: Omit<Entry, 'id'>) => `${Math.floor(e.at / 60000)}-${e.shape}`, left = new Map<string, number>(), seen = new Map<string, number>();
  for (const e of now) left.set(key(e), (left.get(key(e)) ?? 0) + 1);
  return more.flatMap((e) => {
    const k = key(e), n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return n <= (left.get(k) ?? 0) ? [] : [{ ...e, id: `in-${k}-${n}` }];
  });
}

const safe = (v: string) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** 診察で渡す紙。1枚目だけで、回数、間隔、形の移り変わりがわかるようにする */
export function reportHtml(s: Stats, now: number): string {
  const day = (t: number) => { const d = new Date(t); return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`; };
  const from = addDays(startOfDay(now), 1 - Math.max(1, s.days)), n = Math.max(1, s.days), W = 515, H = 126, x = (t: number) => ((Math.round((startOfDay(t) - from) / 864e5) + 0.5) / n) * W, y = (k: number) => 9 + (k - 1) * 18;
  const ticks = Array.from({ length: 5 }, (_, i) => addDays(from, Math.round(((n - 1) * i) / 4))), max = Math.max(1, ...s.byShape);
  const fl = FLAGS.filter((f) => s.flags[f.id]);
  const big = (l: string, v: string, u: string) => `<div><p>${l}</p><b>${v}</b> ${u}</div>`;
  return `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><title>排便の記録</title><style>
@page{size:A4;margin:40px}*{box-sizing:border-box;margin:0}body{font:10.5px/1.6 -apple-system,"Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",Roboto,sans-serif;color:#000;width:515px;margin:0 auto;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font-size:22px;line-height:1.3}h2{font-size:13px;margin:20px 0 8px}p,.sub{color:#54545b}.top{display:flex;gap:36px;margin-top:16px;padding:12px 0;border-top:1px solid #000;border-bottom:1px solid #c7c7cc}.top b{font-size:24px;line-height:1.2;font-variant-numeric:tabular-nums}
.bar{display:flex;align-items:center;gap:8px;height:18px}.bar span:first-child{width:86px}.bar i{display:block;height:9px;border-radius:2px}
table{width:100%;border-collapse:collapse}th{text-align:left;font-weight:600;border-bottom:1px solid #000}td,th{padding:4px 10px 4px 0;vertical-align:top}td{border-bottom:1px solid #e5e5ea;overflow-wrap:anywhere}td:nth-child(-n+3){white-space:nowrap}tr{break-inside:avoid}thead{display:table-header-group}svg{display:block}footer{margin-top:16px;color:#54545b}</style></head><body>
<h1>排便の記録</h1><p>${day(from)}〜${day(now)}(${s.days}日間)</p>
<div class="top">${big('回数', String(s.count), '回')}${big('1週間の平均', s.perWeek.toFixed(1), '回')}${big('最も長い間隔', `約${s.longestGapDays.toFixed(1)}`, '日')}</div>
<h2>形の移り変わり</h2><svg width="${W}" height="${H + 18}" viewBox="0 0 ${W} ${H + 18}"><rect x="0" y="${y(3) - 9}" width="${W}" height="54" fill="#e0f3f2"/>${SHAPES.map((k) => `<line x1="0" x2="${W}" y1="${y(k.id)}" y2="${y(k.id)}" stroke="#d1d1d6" stroke-width=".5"/>`).join('')}${s.entries.map((e) => `<circle cx="${x(e.at).toFixed(1)}" cy="${y(e.shape)}" r="${n > 120 ? 2 : 3.2}" fill="${e.shape >= 3 && e.shape <= 5 ? '#007f7a' : '#54545b'}"/>`).join('')}${ticks.map((t, i) => `<text x="${Math.min(W, Math.max(0, x(t)))}" y="${H + 13}" font-size="9" fill="#54545b" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${new Date(t).getMonth() + 1}/${new Date(t).getDate()}</text>`).join('')}</svg>
<p>縦は形。上がかたい(1)、下がやわらかい(7)。色のついた帯は3〜5。</p>
<h2>形(ブリストル便形状スケール)</h2>${SHAPES.map((k) => { const c = s.byShape[k.id - 1]!; return `<div class="bar"><span>${k.id} ${k.name}</span><i style="width:${Math.round((c / max) * 300)}px;background:${k.id >= 3 && k.id <= 5 ? '#007f7a' : '#8a8a8e'}"></i><span>${c}回</span></div>`; }).join('')}
${fl.length ? `<h2>症状</h2><p style="color:#000">${fl.map((f) => `${f.name} ${s.flags[f.id]}回`).join('、')}</p>` : ''}
<h2>すべての記録</h2><table><thead><tr><th>日付</th><th>時刻</th><th>形</th><th>色、量、症状、メモ</th></tr></thead><tbody>${[...s.entries].reverse().map((e) => `<tr><td>${dayKey(e.at).replace(/-/g, '/')}</td><td>${fmtTime(e.at)}</td><td>${e.shape} ${shapeOf(e.shape).name}</td><td>${safe([detailText(e), e.note].filter(Boolean).join('、'))}</td></tr>`).join('')}</tbody></table>
<footer>本人がアプリ「ぽとり」でつけた記録です。診断ではありません。</footer></body></html>`;
}
