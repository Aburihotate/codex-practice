import { useRef } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { notice } from '../lib/stats';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { AMOUNTS, COLORS, FLAGS, SHAPES, colorOf, shapeOf, type Entry } from '../types';
import { Icon } from './Icon';
import { Shape } from './Shape';
import { Sheet } from './Sheet';
import { TimeField } from './TimeField';
import { Chip, Segmented, T, Tap } from './UI';

/** 記録の詳細。変更はその場で保存される。すべて任意 */
export function EntrySheet() {
  const t = useTheme();
  const { entries, editing, setEditing, update, remove } = useStore();
  const found = entries.find((e) => e.id === editing);
  const shapes = useRef<ScrollViewInstance>(null);
  const last = useRef<Entry | null>(null); // 閉じるアニメーション中も中身を保つ
  if (found) last.current = found;
  const e = found ?? last.current;
  if (!e) return null;
  const set = (p: Partial<Entry>) => update(e.id, p);
  const warn = notice(e);

  return (
    <Sheet open={!!found} onClose={() => setEditing(null)} title={shapeOf(e.shape).name}>
      <View style={s.time}>
        <T b>日時</T>
        <TimeField value={e.at} onChange={(at) => set({ at })} />
      </View>

      <View style={{ gap: 8 }}>
        <T b>形</T>
        <ScrollView ref={shapes} onLayout={() => shapes.current?.scrollTo({ x: Math.max(0, (e.shape - 2.6) * 82), animated: false })} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 4, gap: 6 }}>
          {SHAPES.map((x) => {
            const on = e.shape === x.id;
            return (
              <Tap key={x.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={x.name} onPress={() => set({ shape: x.id })}
                style={[s.shape, { backgroundColor: on ? t.field : t.card }]}>
                <Shape id={x.id} width={56} color={colorOf(e.color)?.hex} />
                <T k="note" b={on} c={on ? t.onField : t.ink2}>{x.name}</T>
              </Tap>
            );
          })}
        </ScrollView>
      </View>

      <View style={{ gap: 8 }}>
        <View style={s.time}><T b>色</T><T k="sub">{colorOf(e.color)?.name ?? '未選択'}</T></View>
        <View style={s.colors}>
          {COLORS.map((c) => {
            const on = e.color === c.id;
            return (
              <Tap key={c.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={c.name} onPress={() => set({ color: on ? undefined : c.id })}
                style={[s.swatch, { borderColor: on ? t.ink : 'transparent' }]}>
                <View style={[s.swatchIn, { backgroundColor: c.hex, borderColor: t.line }]}>
                  {on && <Icon name="check" size={20} color={c.id === 'pale' || c.id === 'ochre' ? '#2A1A0E' : '#FFFFFF'} />}
                </View>
              </Tap>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <T b>量</T>
        <Segmented label="量" value={e.amount ?? 0} onChange={(v) => set({ amount: v === 0 ? undefined : v })} items={AMOUNTS.map((a) => ({ v: a.id as 0 | 1 | 2 | 3, label: a.name }))} />
      </View>

      <View style={{ gap: 8 }}>
        <T b>気になること</T>
        <View style={s.chips}>
          {FLAGS.map((f) => {
            const on = e.flags.includes(f.id);
            return <Chip key={f.id} label={f.name} on={on} onPress={() => set({ flags: on ? e.flags.filter((x) => x !== f.id) : [...e.flags, f.id] })} />;
          })}
        </View>
      </View>

      {warn && (
        <View accessibilityRole="alert" style={[s.warn, { backgroundColor: t.alertBg }]}>
          <Icon name="alert" color={t.alert} />
          <View style={{ flex: 1, gap: 4 }}>
            <T k="sub" c={t.ink}>{warn}</T>
            <T k="note">これは診断ではありません。</T>
          </View>
        </View>
      )}

      <View style={{ gap: 8 }}>
        <T b>メモ</T>
        <TextInput
          nativeID="entry-note" accessibilityLabel="メモ" value={e.note ?? ''} onChangeText={(note) => set({ note: note || undefined })}
          placeholder="食べたもの、体調など" placeholderTextColor={t.ink2} multiline maxLength={200}
          style={[s.note, { backgroundColor: t.card, color: t.ink }, Platform.OS === 'web' && ({ fontFamily: 'inherit', outlineColor: t.link } as object)]}
        />
      </View>

      <Tap onPress={() => { setEditing(null); remove(e.id); }} style={[s.del, { backgroundColor: t.card }]}>
        <T b c={t.alert}>この記録を削除</T>
      </Tap>
    </Sheet>
  );
}
const s = StyleSheet.create({
  time: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  shape: { alignItems: 'center', paddingHorizontal: 8, paddingVertical: 8, borderRadius: 14, minWidth: 76, gap: 2, overflow: 'hidden' },
  colors: { flexDirection: 'row', justifyContent: 'space-between' },
  swatch: { flex: 1, maxWidth: 48, aspectRatio: 1, borderRadius: 24, borderWidth: 2, padding: 3 },
  swatchIn: { flex: 1, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  warn: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14 },
  note: { minHeight: 88, borderRadius: 14, padding: 14, fontSize: 16, lineHeight: 24, textAlignVertical: 'top' },
  del: { minHeight: 50, alignItems: 'center', justifyContent: 'center', borderRadius: 14, overflow: 'hidden' },
});
