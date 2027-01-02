import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { Chart, spanText, type Range } from '../components/Chart';
import { Editor } from '../components/Editor';
import { Care, Highlights } from '../components/Highlights';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';
import { Fade, GlassButton, Num, Segmented, T, Tap, useStack } from '../components/UI';
import { Stage, type Item } from '../gl/Stage';
import { DAY, HOUR, MIN, addDays, fmtDay, fmtRelativeDay, fmtTime, startOfDay } from '../lib/date';
import { hourOf } from '../light';
import { byTime, nthOfDay, stats } from '../lib/insights';
import { detailText } from '../lib/report';
import { buzz, land, useStore } from '../store';
import { R, useTheme } from '../theme';
import { shapeOf, type Entry } from '../types';

const elapsed = (ms: number): [string, string][] => {
  if (ms < MIN) return [['たった今', '']];
  if (ms < HOUR) return [[`${Math.max(0, Math.floor(ms / MIN))}`, '分']];
  if (ms < DAY) return [[`${Math.floor(ms / HOUR)}`, '時間']];
  const h = Math.floor((ms % DAY) / HOUR);
  return [[`${Math.floor(ms / DAY)}`, '日'], ...(h ? [[`${h}`, '時間'] as [string, string]] : [])];
};
type Props = {
  draft: Entry | null; isNew: boolean; setDraft: (p: Partial<Entry>) => void; focus: string | null; setFocus: (id: string | null) => void; pulse: number;
  onEdit: (e: Entry) => void; onDelete: () => void; onSettings: () => void; onReport: () => void;
};

/**
 * 1つの舞台で、見ることと記録することの両方をする。
 * 中央の立体は「いま見ている記録」。なでれば過去へ、＋を押せば新しい立体がここに生まれる。
 */
export function Home({ draft, isNew, setDraft, focus, setFocus, pulse, onEdit, onDelete, onSettings, onReport }: Props) {
  const t = useTheme();
  const stack = useStack();
  const { entries, now, fresh, saveFailed, veil } = useStore();
  const { width: ww, height: wh } = useWindowDimensions();
  // 背の低い画面では、立体の下の余白を詰めて、グラフの日付まで見せる
  const tuck = Math.max(0, Math.min(30, 852 - wh));
  const width = Math.min(ww, 640), stageH = Math.round(Math.min(width, 460) * 0.57);
  const [range, setRange] = useState<Range>(30);
  const scroll = useRef<ScrollViewInstance>(null);
  const list = useMemo(() => byTime(entries.filter((e) => e.at <= now)), [entries, now]);
  const last = list[list.length - 1];
  const cur = list.find((e) => e.id === focus) ?? last;

  // 取りやめた立体は、退場し終わるまで舞台に残す
  const [ghost, setGhost] = useState<Entry | null>(null);
  const placed = useRef(0);
  useEffect(() => {
    if (draft) { setGhost(draft); return; }
    const id = setTimeout(() => setGhost(null), 700);
    return () => clearTimeout(id);
  }, [draft]);
  const extra = draft ?? ghost, started = useRef<string | null>(null);
  if (draft && started.current !== draft.id) { started.current = draft.id; placed.current = draft.at; }
  if (!draft && !ghost) started.current = null;
  const items = useMemo<Item[]>(() => {
    const l: Item[] = list.map((e) => ({ id: e.id, shape: e.id === draft?.id ? draft.shape : e.shape, color: e.id === draft?.id ? draft.color : veil(e).color }));
    if (extra && !l.some((i) => i.id === extra.id)) l.splice(list.filter((e) => e.at <= placed.current).length, 0, { id: extra.id, shape: extra.shape, color: draft ? extra.color : veil(extra).color });
    if (!l.length) l.push({ id: 'first', shape: 4 });
    return l;
  }, [list, draft?.id, draft?.shape, draft?.color, extra?.id, extra?.shape, extra?.color, !draft, veil]); // eslint-disable-line react-hooks/exhaustive-deps

  const editing = !!draft;
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: !t.reduceMotion }); }, [editing]); // eslint-disable-line react-hooks/exhaustive-deps

  // 古い記録を見ているときは、グラフの窓もそこへ動く
  const ago = cur ? Math.round((startOfDay(now) - startOfDay(cur.at)) / DAY) : 0, shift = Math.floor(ago / range) * range;
  const end = shift ? addDays(startOfDay(now), 1 - shift) - 1 : now;
  const s = useMemo(() => stats(entries, range, now, shift), [entries, range, now, shift]);
  const step = (d: number) => { const i = list.findIndex((e) => e.id === cur?.id) + d; if (list[i]) { buzz('tick'); setFocus(list[i]!.id); } };
  const info = shapeOf(draft?.shape ?? cur?.shape ?? 4), isLast = cur?.id === last?.id;
  // 1日に2回以上あった日だけ、何回目かを添える
  const nth = cur ? nthOfDay(list, cur) : null, ago0 = ago === 0 ? '今日' : ago === 1 ? '昨日' : 'この日', times = nth ? `${ago0} ${nth.n}回目` : '';
  const detail = cur ? [isLast ? (times ? fmtTime(cur.at) : `${fmtRelativeDay(cur.at, now)} ${fmtTime(cur.at)}`) : '', detailText(veil(cur)), cur.note].filter(Boolean).join('、') : '';

  // 空もガラスも、見ている記録の時刻の光になる
  const hour = draft || cur ? hourOf((draft ?? cur!).at) : hourOf(now);

  return (
    <Page hero hour={hour} title={editing ? (isNew ? '記録' : '編集') : '概要'} scroll={scroll} action={editing ? undefined : <GlassButton icon="more" label="設定" onPress={onSettings} />}>
      <View style={{ minHeight: 102, alignItems: 'center' }}>
        {editing ? (
          <Fade key={`e${info.id}`} style={{ alignItems: 'center', gap: 2 }}>
            <T k="sub" b c={t.deep} maxFontSizeMultiplier={1.8}>{isNew ? '記録' : '編集'}</T><T maxFontSizeMultiplier={1.3} style={{ fontSize: 40, lineHeight: 50, fontWeight: '700', letterSpacing: 0.5 }}>{info.name}</T><T k="sub" c={t.label2} maxFontSizeMultiplier={2.2} style={{ textAlign: 'center' }}>{info.desc}</T>
          </Fade>
        ) : !cur ? (
          <Fade key="none" style={{ alignItems: 'center', gap: 4, paddingTop: 44 }}><T k="title" accessibilityRole="header">最初の記録をつけましょう</T><T c={t.label2}>数日つけると、リズムが見えてきます。</T></Fade>
        ) : (
          <Fade key={isLast ? 'last' : cur.id} style={{ alignItems: 'center', gap: 0 }}>
            <T k="sub" b c={t.deep} maxFontSizeMultiplier={1.8}>{isLast ? '前回から' : fmtDay(cur.at)}</T>
            <Num parts={isLast ? elapsed(now - cur.at) : [[fmtTime(cur.at), '']]} size={isLast && now - cur.at < MIN ? 44 : 56} />
          </Fade>
        )}
      </View>
      <View style={{ marginHorizontal: -16, alignItems: 'center', marginBottom: editing ? 0 : -tuck }}>
        <Stage items={items} focus={draft?.id ?? cur?.id ?? 'first'} width={width} height={stageH} mode={editing ? 'shape' : cur ? 'browse' : 'still'} pulse={pulse} onLand={() => land(cur?.shape ?? 4)} hour={hour}
          onFocus={(id) => { if (id !== cur?.id) { buzz('tick'); setFocus(id); } }} onShape={(shape) => { buzz('tick'); setDraft({ shape }); }} />
      </View>

      {editing ? <Fade key="edit" rise={40} style={{ marginTop: 4 }}><Editor d={draft} set={setDraft} onDelete={isNew ? undefined : onDelete} /></Fade> : cur && (
        <Fade key="view" rise={40} style={{ gap: 20 }}>
          <Tap onPress={() => onEdit(cur)} dim={0.6} accessibilityLabel={`${fmtRelativeDay(cur.at, now)} ${fmtTime(cur.at)}、${times ? `${times}、` : ''}${info.name}。編集`} accessibilityHint="左右の矢印で、前後の記録に移ります"
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]} onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'activate' ? onEdit(cur) : step(e.nativeEvent.actionName === 'increment' ? 1 : -1))}
            {...(Platform.OS === 'web' ? ({ onKeyDown: (e: { key: string }) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); } } as object) : {})}
            style={{ alignSelf: 'center', alignItems: 'center', maxWidth: '100%', minHeight: 50, paddingHorizontal: 20, borderRadius: 25, marginTop: 2 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 6 }}><T k="title3" maxFontSizeMultiplier={1.8}>{info.name}</T>{!!times && <View style={{ backgroundColor: t.band, borderRadius: 11, paddingHorizontal: 9, paddingVertical: 2 }}><T k="foot" b c={t.deep}>{times}</T></View>}<Icon name="edit" color={t.tint} size={17} text /></View>
            <T k="sub" c={t.label2} numberOfLines={stack ? undefined : 1} maxFontSizeMultiplier={2.4} style={{ textAlign: 'center' }}>{detail || ' '}</T>
          </Tap>
          {saveFailed && <T k="sub" c={t.red} accessibilityRole="alert">保存できませんでした。空き容量を確認して、アプリを開き直してください。</T>}
          <Care entries={list} now={now} />
          <View style={{ backgroundColor: t.card, borderRadius: R, padding: 16, gap: 12 }}>
            <View style={stack ? { gap: 12 } : { flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={stack ? { alignItems: 'flex-start' } : { flex: 1, alignItems: 'flex-start' }}><Num parts={range === 7 ? [[`${s.count}`, '回']] : [[s.perWeek.toFixed(1), '回/週']]} size={28} /><T k="foot">{spanText(range, end)}</T></View>
              <View style={stack ? undefined : { width: 176 }}><Segmented label="期間" value={range} onChange={setRange} items={[[7, '週'], [30, '月'], [182, '6か月']]} /></View>
            </View>
            <Chart entries={list} range={range} end={end} fresh={fresh} focus={cur.id} onFocus={setFocus} />
          </View>
          <Highlights entries={list} now={now} />
          <Tap onPress={onReport} dim={0.7} style={{ backgroundColor: t.card, borderRadius: R, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' }}>
            <Icon name="share" color={t.tint} size={26} text />
            <View style={{ flex: 1 }}><T k="head">医師と共有</T><T k="sub" c={t.label2}>診察用のまとめを作ります。</T></View>
            <Icon name="right" color={t.label3} size={14} bold />
          </Tap>
        </Fade>
      )}
    </Page>
  );
}
