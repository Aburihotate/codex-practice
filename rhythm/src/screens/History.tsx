import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';
import { T, Tap, Thumb, Group } from '../components/UI';
import { HOUR, dayKey, fmtDay, fmtRelativeDay, fmtTime, monthGrid, weekLabels } from '../lib/date';
import { byTime } from '../lib/insights';
import { detailText } from '../lib/report';
import { useStore } from '../store';
import { R, useTheme } from '../theme';
import { shapeOf, type Entry } from '../types';

export function History({ onEdit, onAdd }: { onEdit: (e: Entry) => void; onAdd: (at?: number) => void }) {
  const t = useTheme();
  const { entries, now } = useStore();
  const n = new Date(now), cur = n.getFullYear() * 12 + n.getMonth();
  const last = byTime(entries.filter((e) => e.at <= now)).pop();
  const [month, setMonth] = useState(() => { if (!last) return cur; const d = new Date(last.at); return d.getFullYear() * 12 + d.getMonth(); });
  const [sel, setSel] = useState<number | null>(null);
  const y = Math.floor(month / 12), mo = month % 12;
  const days = useMemo(() => {
    const m = new Map<string, Entry[]>();
    for (const e of byTime(entries)) { const d = new Date(e.at); if (d.getFullYear() === y && d.getMonth() === mo) m.set(dayKey(e.at), [...(m.get(dayKey(e.at)) ?? []), e]); }
    return m;
  }, [entries, y, mo]);
  const cells = monthGrid(y, mo);
  const go = (d: number) => { setMonth(month + d); setSel(null); };
  const shown = (sel !== null ? days.get(dayKey(sel)) ?? [] : month === cur ? byTime(entries.filter((e) => e.at <= now)).slice(-30) : [...days.values()].flat()).slice().reverse();
  const arrow = (d: -1 | 1, label: string, off = false) => <Tap onPress={() => go(d)} disabled={off} accessibilityLabel={label} accessibilityState={{ disabled: off }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.3 : 1, borderRadius: 22 }}><Icon name={d < 0 ? 'left' : 'right'} color={t.tint} size={20} bold /></Tap>;

  return (
    <Page title="履歴">
      <View style={{ backgroundColor: t.card, borderRadius: R, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 6 }}><T k="title3" accessibilityRole="header" style={{ flex: 1 }}>{y}年{mo + 1}月</T>{arrow(-1, '前の月')}{arrow(1, '次の月', month >= cur)}</View>
        <View style={{ flexDirection: 'row', marginVertical: 6 }} aria-hidden>{weekLabels.map((w) => <T key={w} k="cap" c={t.label3} style={{ flex: 1, textAlign: 'center' }}>{w}</T>)}</View>
        {Array.from({ length: cells.length / 7 }, (_, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
              if (d === null) return <View key={i} style={{ flex: 1 }} />;
              const l = days.get(dayKey(d)) ?? [], on = sel !== null && dayKey(sel) === dayKey(d), today = dayKey(d) === dayKey(now), future = d > now;
              return (
                <Tap key={i} disabled={future} onPress={() => setSel(on ? null : d)} aria-pressed={on} accessibilityState={{ selected: on, disabled: future }} accessibilityLabel={`${fmtDay(d)}、${l.length ? l.map((x) => shapeOf(x.shape).name).join('、') : '記録なし'}`} style={{ flex: 1, height: 50, alignItems: 'center', borderRadius: 14 }}>
                  <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.tint : l.length ? t.band : 'transparent' }}>
                    <T b={today || on || !!l.length} c={on ? t.onTint : future ? t.dim : today || l.length ? t.tint : t.label}>{new Date(d).getDate()}</T>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 3, marginTop: 3 }}>{l.length > 1 && l.map((x) => <View key={x.id} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.mark }} />)}</View>
                </Tap>
              );
            })}
          </View>
        ))}
      </View>
      {sel !== null && !shown.length && <View style={{ alignItems: 'center', gap: 4 }}><T c={t.label2}>{fmtRelativeDay(sel, now)}の記録はありません。</T></View>}
      {sel === null && !shown.length && <T c={t.label2} style={{ textAlign: 'center' }}>この月の記録はありません。</T>}
      {shown.length > 0 && (
        <Group title={sel === null ? (month === cur ? '最近の記録' : undefined) : fmtRelativeDay(sel, now)} inset={84}>
          {shown.map((e) => {
            const d = [detailText(e), e.note].filter(Boolean).join('、');
            return (
              <Tap key={e.id} onPress={() => onEdit(e)} accessibilityLabel={`${fmtRelativeDay(e.at, now)} ${fmtTime(e.at)}、${shapeOf(e.shape).name}${d ? `、${d}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingRight: 16, paddingVertical: 9, minHeight: 62 }}>
                <Thumb id={e.shape} width={60} />
                <View style={{ flex: 1 }}><T k="head">{shapeOf(e.shape).name}</T>{!!d && <T k="sub" c={t.label2} numberOfLines={1}>{d}</T>}</View>
                <View style={{ alignItems: 'flex-end' }}><T k="sub" c={t.label2}>{sel === null ? fmtRelativeDay(e.at, now).replace(/ .曜日/, '') : ''}</T><T k="sub" c={t.label2} style={{ fontVariant: ['tabular-nums'] }}>{fmtTime(e.at)}</T></View>
              </Tap>
            );
          })}
        </Group>
      )}
      {sel !== null && <Group><Tap onPress={() => onAdd(dayKey(sel) === dayKey(now) ? undefined : sel + 8 * HOUR)} style={{ minHeight: 52, paddingHorizontal: 16, justifyContent: 'center' }}><T c={t.tint}>{fmtRelativeDay(sel, now)}に記録を追加</T></Tap></Group>}
    </Page>
  );
}
