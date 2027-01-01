import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { EntryList } from '../components/EntryList';
import { Icon } from '../components/Icon';
import { Mini } from '../components/Tsubu';
import { Glass, IconButton, Sky, T, Tap } from '../components/UI';
import { MiniVessel, Vessel } from '../components/Vessel';
import { os } from '../env';
import { HOUR, dayKey, fmtDay, fmtRelativeDay, monthGrid, startOfDay, weekLabels } from '../lib/date';
import { tint } from '../lib/forms';
import { MIN_FOR_TREND, computeStats, headline, peakHour } from '../lib/stats';
import { useStore } from '../store';
import { sp, useInsets, useTheme } from '../theme';
import { FLAGS, SHAPES, shapeOf, type Entry } from '../types';

const ym = (t: number) => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
const start = (m: number) => new Date(Math.floor(m / 12), m % 12, 1).getTime();

export function Past({ onBack, onReport }: { onBack: () => void; onReport: () => void }) {
  const t = useTheme();
  const inset = useInsets();
  const { width } = useWindowDimensions();
  const { entries, now, add, setEditing } = useStore();
  const cur = ym(now);
  const byMonth = useMemo(() => {
    const m = new Map<number, Entry[]>();
    for (const e of [...entries].sort((a, b) => a.at - b.at)) m.set(ym(e.at), [...(m.get(ym(e.at)) ?? []), e]);
    return m;
  }, [entries]);
  const latest = (m: number) => { const l = byMonth.get(m); return l?.length ? startOfDay(l[l.length - 1]!.at) : m === cur ? startOfDay(now) : start(m); };
  const firstOpen = byMonth.get(cur)?.length || !byMonth.size ? cur : Math.max(...byMonth.keys());
  const [month, setMonth] = useState(firstOpen);
  const [sel, setSel] = useState(() => latest(firstOpen));
  const [nudge, setNudge] = useState(0);
  const shelf = useRef<ScrollViewInstance>(null);
  const oldest = Math.min(cur - 2, ...byMonth.keys());
  const months = Array.from({ length: cur - oldest + 1 }, (_, i) => oldest + i);
  const list = byMonth.get(month) ?? [];
  const st = useMemo(() => computeStats(entries, start(month), start(month + 1), now), [entries, month, now]);
  const go = (m: number) => { setMonth(m); setSel(latest(m)); };
  useEffect(() => setNudge(0), [month]);

  const col = Math.min(width, 520), inner = col - sp.l * 2;
  const byDay = new Map<string, Entry[]>();
  for (const e of list) byDay.set(dayKey(e.at), [...(byDay.get(dayKey(e.at)) ?? []), e]);
  const cells = monthGrid(Math.floor(month / 12), month % 12);
  const selected = byDay.get(dayKey(sel)) ?? [];
  const peak = peakHour(st.entries);
  const flags = FLAGS.filter((f) => st.flags[f.id]);
  const enough = st.count >= MIN_FOR_TREND;
  const addHere = () => setEditing(add(4, dayKey(sel) === dayKey(now) ? undefined : sel + 8 * HOUR).id);

  return (
    <View style={{ flex: 1 }}>
      <Sky glow={0.22} />
      <ScrollView contentContainerStyle={{ width: col, paddingTop: inset.top + 56, alignSelf: 'center', paddingBottom: inset.bottom + sp.xl, gap: sp.xl }}>
        <View style={{ paddingHorizontal: sp.l, gap: sp.m }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }} accessible accessibilityRole="header"><T k="note">{Math.floor(month / 12)}年</T><T k="display">{(month % 12) + 1}月</T></View>
            <IconButton icon="left" label="前の月" onPress={() => go(month - 1)} disabled={month <= oldest} />
            <IconButton icon="right" label="次の月" onPress={() => go(month + 1)} disabled={month >= cur} />
          </View>
          <Tap onPress={() => setNudge((v) => v + 1)} accessibilityLabel={`${(month % 12) + 1}月のうつわ、${list.length}つぶ`} style={{ borderRadius: 32 }}>
            <Vessel key={month} entries={list} width={inner} height={170} nudge={nudge} />
          </Tap>
          <T k="title">{headline(st)}</T>
          {enough && (
            <View style={{ flexDirection: 'row', gap: sp.m }}>
              {[['記録', `${st.count}`, 'つぶ'], ['最も長い間隔', st.longestGapDays.toFixed(1), '日'], ['ふつうのかたさ', `${Math.round(st.midRatio * 100)}`, '%']].map(([l, v, u]) => (
                <View key={l} style={{ flex: 1 }} accessible accessibilityLabel={`${l} ${v}${u}`}>
                  <T style={{ fontSize: 30, lineHeight: 40 }}>{v}<T k="note"> {u}</T></T><T k="note">{l}</T>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={{ paddingHorizontal: sp.m, gap: sp.s }}>
          <View style={{ flexDirection: 'row' }} aria-hidden>{weekLabels.map((w) => <T key={w} k="note" style={{ flex: 1, textAlign: 'center' }}>{w}</T>)}</View>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                if (d === null) return <View key={i} style={{ flex: 1 }} />;
                const l = byDay.get(dayKey(d)) ?? [], on = dayKey(d) === dayKey(sel), future = d > now, e = l[l.length - 1];
                return (
                  <Tap key={i} disabled={future} onPress={() => setSel(d)} aria-pressed={on} accessibilityState={{ selected: on, disabled: future }}
                    accessibilityLabel={`${fmtDay(d)}、${l.length ? l.map((x) => shapeOf(x.shape).name).join('、') : '記録なし'}`}
                    style={[s.day, { backgroundColor: on ? t.glass : 'transparent', borderColor: on ? t.ink : 'transparent', opacity: future ? 0.3 : 1 }]}>
                    <T k="note" b={on || dayKey(d) === dayKey(now)} c={on ? t.ink : t.ink2}>{new Date(d).getDate()}</T>
                    <View style={{ height: 24, justifyContent: 'center' }}>{e && <Mini id={e.shape} width={36} />}</View>
                    <View style={{ height: 6, flexDirection: 'row', gap: 3 }}>{l.length > 1 && l.map((x) => <View key={x.id} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.ink }} />)}</View>
                  </Tap>
                );
              })}
            </View>
          ))}
          <View style={{ paddingHorizontal: sp.s, paddingTop: sp.s, gap: sp.s }}>
            <View style={s.between}>
              <T k="head" accessibilityRole="header">{fmtRelativeDay(sel, now)}</T>
              <Tap onPress={addHere} accessibilityLabel={`${fmtDay(sel)}に追加`} style={s.add}><Icon name="plus" size={18} color={t.link} /><T b c={t.link}>追加</T></Tap>
            </View>
            {selected.length ? <EntryList entries={selected} /> : <T>記録はありません。</T>}
          </View>
        </View>

        {enough && (
          <View style={{ paddingHorizontal: sp.l, gap: sp.xl }}>
            <View style={{ gap: sp.m }}>
              <T k="head" accessibilityRole="header">かたさの内わけ</T>
              <Piles values={st.byShape} width={inner} />
            </View>
            <View style={{ gap: sp.m }}>
              <T k="head" accessibilityRole="header">{peak}時台が、いちばん多めです</T>
              <Hours entries={st.entries} width={inner} />
            </View>
            {flags.length > 0 && (
              <View style={{ gap: sp.s }}>
                <T k="head" accessibilityRole="header">気になること</T>
                {flags.map((f) => <View key={f.id} style={[s.between, { minHeight: 40, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}><T>{f.name}</T><T>{st.flags[f.id]}回</T></View>)}
              </View>
            )}
          </View>
        )}

        <View style={{ gap: sp.m }}>
          <T k="head" accessibilityRole="header" style={{ paddingHorizontal: sp.l }}>うつわの棚</T>
          <ScrollView ref={shelf} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => shelf.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ paddingHorizontal: sp.l, gap: sp.m, flexGrow: 1 }}>
            {months.map((m) => (
              <Tap key={m} onPress={() => go(m)} aria-pressed={m === month} accessibilityState={{ selected: m === month }} accessibilityLabel={`${Math.floor(m / 12)}年${(m % 12) + 1}月、${byMonth.get(m)?.length ?? 0}つぶ`} style={{ alignItems: 'center', gap: sp.s, borderRadius: 16 }}>
                <MiniVessel entries={byMonth.get(m) ?? EMPTY} width={96} height={64} />
                <T k="note" b={m === month} c={m === month ? t.ink : t.ink2}>{(m % 12) + 1}月</T>
              </Tap>
            ))}
          </ScrollView>
        </View>

        {entries.length > 0 && (
          <View style={{ paddingHorizontal: sp.l }}>
            <Glass><Tap onPress={onReport} style={s.report}><View style={{ flex: 1 }}><T k="head">医師に見せるまとめ</T><T k="note">回数、かたさ、気になることを1枚に</T></View><Icon name="right" color={t.ink} /></Tap></Glass>
          </View>
        )}
      </ScrollView>
      {/* 上端は空の色に溶かして、時計や戻るボタンと重ねない */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: inset.top + 64, pointerEvents: 'none' }} aria-hidden>
        <Svg width="100%" height="100%" preserveAspectRatio="none"><Defs><LinearGradient id={`fade-${t.light}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0.6" stopColor={t.top} /><Stop offset="1" stopColor={t.top} stopOpacity={0} /></LinearGradient></Defs><Rect width="100%" height="100%" fill={`url(#fade-${t.light})`} /></Svg>
      </View>
      <View style={[s.bar, { top: inset.top, width: col }]}>
        <Tap onPress={onBack} accessibilityLabel="いまに戻る" style={s.back}><Icon name={os === 'ios' ? 'left' : 'back'} color={t.ink} /><T>いま</T></Tap>
      </View>
    </View>
  );
}
const EMPTY: Entry[] = [];

/** 1回を1つぶで積む。数は下に出す */
function Piles({ values, width }: { values: number[]; width: number }) {
  const t = useTheme();
  const max = Math.max(...values), w = width / 7, d = Math.min(20, w * 0.5, 190 / max);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      {values.map((n, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center' }} accessible accessibilityLabel={`${SHAPES[i]!.name} ${n}回`}>
          <View style={{ flexDirection: 'column-reverse', gap: 2, marginBottom: sp.s }}>
            {Array.from({ length: n }, (_, k) => <View key={k} style={{ width: d, height: d, borderRadius: d, backgroundColor: tint(i + 1, t.dark ? 0.08 : 0) }}><View style={{ width: d * 0.34, height: d * 0.2, borderRadius: d, backgroundColor: '#FFFFFF', opacity: 0.5, marginLeft: d * 0.22, marginTop: d * 0.2 }} /></View>)}
          </View>
          <View style={{ height: 1, alignSelf: 'stretch', backgroundColor: t.line, marginBottom: sp.s }} />
          <Mini id={SHAPES[i]!.id} width={Math.min(40, w - 4)} />
          <T c={n ? t.ink : t.ink2}>{n}</T>
        </View>
      ))}
    </View>
  );
}

/** 0時から24時の帯に、記録した時刻のつぶを置く */
function Hours({ entries, width }: { entries: Entry[]; width: number }) {
  const t = useTheme();
  const D = 10, rows = new Map<number, number>();
  const dots = entries.map((e) => {
    const h = new Date(e.at).getHours(), k = rows.get(h) ?? 0;
    rows.set(h, k + 1);
    return { e, h, k };
  });
  const H = Math.max(40, Math.max(...rows.values()) * (D + 1) + 4);
  return (
    <View accessible accessibilityLabel={`時間帯。${[...rows].sort((a, b) => a[0] - b[0]).map(([h, n]) => `${h}時台${n}回`).join('、')}`}>
      <View style={{ height: H }}>
        {dots.map(({ e, h, k }) => <View key={e.id} style={{ position: 'absolute', left: ((h + 0.5) / 24) * width - D / 2, bottom: 3 + k * (D + 1), width: D, height: D, borderRadius: D, backgroundColor: tint(e.shape, t.dark ? 0.08 : 0) }} />)}
      </View>
      <View style={{ height: 1, backgroundColor: t.line }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: sp.xs }}>{[0, 6, 12, 18, 24].map((h) => <T key={h} k="note">{h}時</T>)}</View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { position: 'absolute', pointerEvents: 'box-none', alignSelf: 'center', flexDirection: 'row', paddingHorizontal: sp.s },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 48, paddingRight: sp.m, paddingLeft: sp.xs, borderRadius: 24, overflow: 'hidden' },
  day: { flex: 1, alignItems: 'center', minHeight: 58, paddingTop: sp.xs, borderRadius: 16, borderWidth: 1.5 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  add: { flexDirection: 'row', alignItems: 'center', gap: sp.xs, minHeight: 48, paddingHorizontal: sp.s, borderRadius: 16 },
  report: { flexDirection: 'row', alignItems: 'center', padding: 20, minHeight: 80 },
});
