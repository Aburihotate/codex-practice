export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;
const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
const p2 = (n: number) => String(n).padStart(2, '0');

/** 端末のローカル日付でのキー。toISOStringはUTCになるため使わない */
export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
};
export const startOfDay = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
/** 夏時間でもずれない日数の加算 */
export const addDays = (t: number, n: number) => {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return d.getTime();
};
export const fmtTime = (t: number) => {
  const d = new Date(t);
  return `${d.getHours()}:${p2(d.getMinutes())}`;
};
export const fmtDay = (t: number) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]}曜日`;
};
export const fmtShort = (t: number) => {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()}(${WEEK[d.getDay()]})`;
};
export const fmtRelativeDay = (t: number, now: number) => {
  const k = dayKey(t);
  if (k === dayKey(now)) return '今日';
  if (k === dayKey(addDays(now, -1))) return '昨日';
  return fmtDay(t);
};
/** 「前回から」の経過。1日を超えたら日+時間 */
export const fmtElapsed = (ms: number) => {
  if (ms < 5 * MIN) return 'たった今';
  if (ms < HOUR) return `${Math.floor(ms / MIN)}分`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)}時間`;
  const d = Math.floor(ms / DAY);
  const h = Math.floor((ms % DAY) / HOUR);
  return h ? `${d}日と${h}時間` : `${d}日`;
};
export const weekLabels = WEEK;

/** 日曜はじまりの月表示。前後の空きはnull */
export const monthGrid = (year: number, month: number): (number | null)[] => {
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array(first.getDay()).fill(null);
  for (let i = 1; i <= days; i++) cells.push(new Date(year, month, i).getTime());
  while (cells.length % 7) cells.push(null);
  return cells;
};
