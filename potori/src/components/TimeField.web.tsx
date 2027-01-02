import { createElement } from 'react';
import { dayKey } from '../lib/date';
import { useTheme } from '../theme';

const p2 = (n: number) => String(n).padStart(2, '0');
const local = (t: number) => {
  const d = new Date(t);
  return `${dayKey(t)}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
export function TimeField({ value, onChange }: { value: number; onChange: (t: number) => void }) {
  const t = useTheme();
  return createElement('input', {
    id: 'entry-time', type: 'datetime-local', 'aria-label': '日時', value: local(value), max: local(Date.now()),
    onChange: (e: { target: { value: string } }) => {
      const v = new Date(e.target.value).getTime();
      if (!Number.isNaN(v)) onChange(Math.min(v, Date.now()));
    },
    style: {
      font: 'inherit', fontSize: 16 * Math.min(t.text, 1.25), minHeight: 44, padding: '0 12px', border: 0, borderRadius: 10, minWidth: 0,
      background: t.fill, color: t.label, colorScheme: t.dark ? 'dark' : 'light', fontFamily: 'inherit',
    },
  });
}
