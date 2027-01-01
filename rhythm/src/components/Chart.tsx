import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, View, type ViewStyle } from 'react-native';
import { addDays, fmtDay, fmtShort, fmtTime, startOfDay, weekLabels } from '../lib/date';
import { byTime, weeks } from '../lib/insights';
import { buzz } from '../store';
import { useTheme } from '../theme';
import { shapeOf, type Entry } from '../types';
import { T } from './UI';

export type Range = 7 | 30 | 182;
type Mark = { id: string; x: number; top: number; h: number; w: number; mid: boolean; label: string; value: string };
const H = 176, PAD = 14;
const yOf = (shape: number) => PAD + ((shape - 1) / 6) * (H - PAD * 2);

/**
 * リズムのグラフ。横は日、縦はかたさ。点の並びで「いつ、どんな」が、空きで「なかった日」がわかる。
 * なぞると、その記録を読める。
 */
export function Chart({ entries, range, now, fresh, onPick }: { entries: Entry[]; range: Range; now: number; fresh: string | null; onPick: (v: { label: string; value: string } | null) => void }) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const [pick, setPick] = useState<Mark | null>(null);
  const plot = Math.max(1, w - 64);
  const day0 = addDays(startOfDay(now), 1 - range);

  const marks = useMemo<Mark[]>(() => {
    if (range === 182) {
      const slot = plot / 26;
      return weeks(entries, 26, now).flatMap((k, i) => k.count ? [{
        id: `w${i}`, x: slot * (i + 0.5), w: Math.min(8, slot * 0.66), top: yOf(k.min) - 4, h: yOf(k.max) - yOf(k.min) + 8, mid: k.min >= 3 && k.max <= 5,
        label: `${fmtShort(k.from)}からの1週間`, value: `${k.count}回`,
      }] : []);
    }
    const slot = plot / range, mw = range === 7 ? 26 : Math.min(9, slot * 0.86), mh = range === 7 ? 14 : mw;
    const list = byTime(entries).filter((e) => e.at >= day0 && e.at <= now);
    return list.map((e) => {
      const d = Math.round((startOfDay(e.at) - day0) / 864e5);
      // 同じ日の同じ形は、重ねずに並べる
      const twins = list.filter((x) => x.shape === e.shape && startOfDay(x.at) === startOfDay(e.at)), n = twins.length, off = twins.indexOf(e) - (n - 1) / 2;
      const ww = range === 7 ? (mw - (n - 1) * 2) / n : mw;
      return { id: e.id, x: slot * (d + 0.5) + off * (range === 7 ? ww + 2 : mw * 0.7), w: ww, top: yOf(e.shape) - mh / 2, h: mh, mid: e.shape >= 3 && e.shape <= 5, label: `${fmtDay(e.at)} ${fmtTime(e.at)}`, value: shapeOf(e.shape).name };
    });
  }, [entries, range, plot, day0, now]);

  useEffect(() => { setPick(null); onPick(null); }, [range]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = useRef({ marks, pick, set: (_: Mark | null) => {} });
  live.current = { marks, pick, set: (m) => { if (m?.id !== live.current.pick?.id) { live.current.pick = m; setPick(m); onPick(m && { label: m.label, value: m.value }); if (m) buzz('tick'); } } };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: (e) => at(e.nativeEvent.locationX),
    onPanResponderMove: (e, g) => at(start.current + g.dx),
    onPanResponderRelease: () => live.current.set(null), onPanResponderTerminate: () => live.current.set(null),
  })).current;
  const start = useRef(0);
  const at = (x: number) => {
    if (live.current.pick === null) start.current = x;
    const near = live.current.marks.reduce<Mark | null>((a, m) => (!a || Math.abs(m.x - x) < Math.abs(a.x - x) ? m : a), null);
    live.current.set(near);
  };

  const ticks = range === 7 ? Array.from({ length: 7 }, (_, i) => ({ x: (plot / 7) * (i + 0.5), s: weekLabels[new Date(addDays(day0, i)).getDay()]!, on: i === 6 }))
    : range === 30 ? [1, 8, 15, 22, 29].map((i) => { const d = new Date(addDays(day0, i)); return { x: (plot / 30) * (i + 0.5), s: `${d.getMonth() + 1}/${d.getDate()}`, on: false }; })
    : Array.from({ length: 6 }, (_, i) => { const d = new Date(addDays(day0, i * 30 + 15)); return { x: (plot / 6) * (i + 0.5), s: `${d.getMonth() + 1}月`, on: false }; });
  const n = marks.length;
  const summary = `${range === 182 ? '6か月' : range === 30 ? '1か月' : '1週間'}のグラフ。${n ? marks.slice(-10).map((m) => `${m.label}、${m.value}`).join('。') : '記録なし'}`;

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={summary}>
      {w > 0 && (
        <View style={{ flexDirection: 'row' }}>
          <View {...pan.panHandlers} style={[{ width: plot, height: H + 22 }, Platform.OS === 'web' && ({ touchAction: 'pan-y', userSelect: 'none', cursor: 'crosshair' } as unknown as ViewStyle)]}>
            <View style={{ pointerEvents: 'none', height: H }}>
              <View style={{ position: 'absolute', left: 0, right: 0, top: yOf(3) - 12, height: yOf(5) - yOf(3) + 24, borderRadius: 10, backgroundColor: t.band }} />
              {range === 7 && ticks.map((k, i) => i > 0 && <View key={i} style={{ position: 'absolute', left: (plot / 7) * i, top: 0, bottom: 0, width: 1, backgroundColor: t.sep, opacity: 0.6 }} />)}
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: t.sep }} />
              {pick && <View style={{ position: 'absolute', left: pick.x - 0.75, top: 0, bottom: 0, width: 1.5, backgroundColor: t.label3 }} />}
              {marks.map((m) => <Dot key={m.id} m={m} pop={m.id === fresh} dim={!!pick && pick.id !== m.id} />)}
            </View>
            {ticks.map((k, i) => <T key={i} k="cap" b={k.on} c={k.on ? t.label : t.label2} style={{ position: 'absolute', top: H + 5, left: k.x - 24, width: 48, textAlign: 'center', pointerEvents: 'none' }}>{k.s}</T>)}
          </View>
          <View style={{ width: 64, height: H, paddingLeft: 8 }}>
            {([[1, 'かたい'], [4, 'ふつう'], [7, 'やわらかい']] as const).map(([v, l]) => <T key={l} k="cap" style={{ position: 'absolute', left: 8, top: yOf(v) - 8, fontSize: 11 }}>{l}</T>)}
          </View>
        </View>
      )}
    </View>
  );
}
function Dot({ m, pop, dim }: { m: Mark; pop: boolean; dim: boolean }) {
  const t = useTheme();
  const a = useRef(new Animated.Value(pop && !t.reduceMotion ? 0 : 1)).current;
  useEffect(() => {
    if (!pop || t.reduceMotion) return;
    a.setValue(0);
    Animated.sequence([Animated.delay(320), Animated.spring(a, { toValue: 1, speed: 9, bounciness: 15, useNativeDriver: false })]).start();
  }, [pop]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Animated.View style={{ position: 'absolute', left: m.x - m.w / 2, top: m.top, width: m.w, height: m.h, borderRadius: Math.min(m.w, m.h) / 2, backgroundColor: m.mid ? t.mark : t.label3, opacity: dim ? 0.35 : 1, transform: [{ scale: a }] }} />;
}
/** 表示範囲の言い方 */
export const spanText = (range: Range, now: number) => `${fmtShort(addDays(startOfDay(now), 1 - range)).replace(/\(.+/, '')}〜${fmtShort(now).replace(/\(.+/, '')}`;
