import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, View, type ViewStyle } from 'react-native';
import { addDays, fmtDay, fmtShort, fmtTime, startOfDay, weekLabels } from '../lib/date';
import { between, byTime, weeks } from '../lib/insights';
import { buzz } from '../store';
import { useTheme } from '../theme';
import { shapeOf, type Entry } from '../types';
import { T } from './UI';

export type Range = 7 | 30 | 182;
type Mark = { ids: string[]; x: number; top: number; h: number; w: number; mid: boolean; label: string };
const H = 138, PAD = 24;
const yOf = (shape: number) => PAD + ((shape - 1) / 6) * (H - PAD * 2);

/**
 * リズムのグラフ。横は日、縦はかたさ。点の並びで「いつ、どんな」が、空きで「なかった日」がわかる。
 * 上の舞台の地図でもある。なぞると、舞台がその記録まで動く。
 */
export function Chart({ entries, range, end, fresh, focus, onFocus }: { entries: Entry[]; range: Range; /** 右端の時刻 */ end: number; fresh: string | null; focus: string | null; onFocus: (id: string) => void }) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const plot = Math.max(1, w);
  const day0 = addDays(startOfDay(end), 1 - range);

  const marks = useMemo<Mark[]>(() => {
    if (range === 182) {
      const slot = plot / 26;
      return weeks(entries, 26, end).flatMap((k, i) => k.count ? [{
        ids: byTime(between(entries, k.from, k.to)).map((e) => e.id), x: slot * (i + 0.5), w: Math.min(8, slot * 0.66), top: yOf(k.min) - 4, h: yOf(k.max) - yOf(k.min) + 8, mid: k.min >= 3 && k.max <= 5,
        label: `${fmtShort(k.from)}からの1週間、${k.count}回`,
      }] : []);
    }
    const slot = plot / range, mw = range === 7 ? 28 : Math.min(10, slot * 0.92), mh = range === 7 ? 13 : mw;
    const list = byTime(entries).filter((e) => e.at >= day0 && e.at < addDays(startOfDay(end), 1));
    return list.map((e) => {
      const d = Math.round((startOfDay(e.at) - day0) / 864e5);
      // 同じ日の同じ形は、重ねずに並べる
      const twins = list.filter((x) => x.shape === e.shape && startOfDay(x.at) === startOfDay(e.at)), n = twins.length, off = twins.indexOf(e) - (n - 1) / 2;
      const ww = range === 7 ? Math.max(2, (mw - (n - 1) * 2) / n) : mw;
      // 回数が多い日は間を詰めて、その日の列と枠の中におさめる
      const step = range === 7 ? ww + 2 : Math.min(mw * 0.7, (slot * 1.2) / Math.max(1, n - 1)), x = Math.min(plot - ww / 2, Math.max(ww / 2, slot * (d + 0.5) + off * step));
      return { ids: [e.id], x, w: ww, top: yOf(e.shape) - mh / 2, h: mh, mid: e.shape >= 3 && e.shape <= 5, label: `${fmtDay(e.at)} ${fmtTime(e.at)}、${shapeOf(e.shape).name}` };
    });
  }, [entries, range, plot, day0, end]);
  const on = marks.find((m) => focus !== null && m.ids.includes(focus));

  const live = useRef({ marks, on, onFocus });
  live.current = { marks, on, onFocus };
  const start = useRef([0, 0]);
  // 横の近さで選ぶ。同じ日に並んだときだけ、縦の近さで決まる
  const at = (x: number, y: number) => {
    const far = (m: Mark) => Math.abs(m.x - x) + Math.abs(m.top + m.h / 2 - y) * 0.06;
    const near = live.current.marks.reduce<Mark | null>((a, m) => (!a || far(m) < far(a) ? m : a), null);
    if (near && near !== live.current.on) { live.current.on = near; buzz('tick'); live.current.onFocus(near.ids[near.ids.length - 1]!); }
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: (e) => { start.current = [e.nativeEvent.locationX, e.nativeEvent.locationY]; at(start.current[0]!, start.current[1]!); },
    onPanResponderMove: (_, g) => at(start.current[0]! + g.dx, start.current[1]! + g.dy),
  })).current;

  const ticks = range === 7 ? Array.from({ length: 7 }, (_, i) => ({ x: (plot / 7) * (i + 0.5), s: weekLabels[new Date(addDays(day0, i)).getDay()]! }))
    : range === 30 ? [2, 9, 16, 23, 28].map((i) => { const d = new Date(addDays(day0, i)); return { x: (plot / 30) * (i + 0.5), s: `${d.getMonth() + 1}/${d.getDate()}` }; })
    : Array.from({ length: 6 }, (_, i) => ({ x: (plot / 6) * (i + 0.5), s: `${new Date(addDays(day0, i * 30 + 15)).getMonth() + 1}月` }));
  const summary = `${range === 182 ? '6か月' : range === 30 ? '1か月' : '1週間'}のグラフ。${marks.length ? marks.slice(-10).map((m) => m.label).join('。') : '記録なし'}`;

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={summary} {...pan.panHandlers}
      style={[{ height: H + 20 }, Platform.OS === 'web' && ({ touchAction: 'pan-y', userSelect: 'none', cursor: 'pointer' } as unknown as ViewStyle)]}>
      {w > 0 && (
        <View style={{ pointerEvents: 'none', height: H }}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: yOf(3) - 11, height: yOf(5) - yOf(3) + 22, borderRadius: 11, backgroundColor: t.band }} />
          {on && <View style={{ position: 'absolute', left: on.x - 0.75, top: 18, bottom: 0, width: 1.5, borderRadius: 1, backgroundColor: t.tint, opacity: 0.35 }} />}
          {marks.map((m) => <Dot key={m.ids[0]} m={m} pop={fresh !== null && m.ids.includes(fresh)} on={m === on} />)}
          <T k="cap" style={{ position: 'absolute', left: 0, top: 0, fontSize: 11 }}>かたい</T><T k="cap" style={{ position: 'absolute', left: 0, bottom: -2, fontSize: 11 }}>やわらかい</T>
          <View style={{ position: 'absolute', right: 0, top: 0, flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 14, height: 8, borderRadius: 4, backgroundColor: t.mark, opacity: 0.35 }} /><T k="cap" style={{ fontSize: 11 }}>ふつう</T></View>
        </View>
      )}
      {w > 0 && ticks.map((k, i) => <T key={i} k="cap" style={{ position: 'absolute', top: H + 4, left: k.x - 24, width: 48, textAlign: 'center', pointerEvents: 'none' }}>{k.s}</T>)}
    </View>
  );
}
function Dot({ m, pop, on }: { m: Mark; pop: boolean; on: boolean }) {
  const t = useTheme();
  const a = useRef(new Animated.Value(pop && !t.reduceMotion ? 0 : 1)).current;
  useEffect(() => {
    if (!pop || t.reduceMotion) return;
    a.setValue(0);
    Animated.sequence([Animated.delay(420), Animated.spring(a, { toValue: 1, speed: 9, bounciness: 16, useNativeDriver: false })]).start();
  }, [pop]); // eslint-disable-line react-hooks/exhaustive-deps
  const p = on ? 3 : 0;
  return <Animated.View style={{ position: 'absolute', left: m.x - m.w / 2 - p, top: m.top - p, width: m.w + p * 2, height: m.h + p * 2, borderRadius: (Math.min(m.w, m.h) + p * 2) / 2, backgroundColor: on ? t.tint : m.mid ? t.mark : t.label3, borderWidth: on ? 2.5 : 0, borderColor: t.card, boxShadow: on ? `0 0 0 2px ${t.tint}` : undefined, zIndex: on ? 1 : 0, transform: [{ scale: a }] }} />;
}
/** 表示範囲の言い方 */
export const spanText = (range: Range, end: number) => `${fmtShort(addDays(startOfDay(end), 1 - range)).replace(/\(.+/, '')}〜${fmtShort(end).replace(/\(.+/, '')}`;
