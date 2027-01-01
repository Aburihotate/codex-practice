import { useRef } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { notice } from '../lib/stats';
import { useStore } from '../store';
import { round, sp, useTheme } from '../theme';
import { AMOUNTS, COLORS, FLAGS, SHAPES, colorOf, shapeOf, type Entry } from '../types';
import { Icon } from './Icon';
import { Sheet } from './Sheet';
import { TimeField } from './TimeField';
import { Mini } from './Tsubu';
import { Choice, T, Tap, inputFont } from './UI';

/** 記録の詳細。すべて任意で、変えたその場で保存する */
export function EntrySheet() {
  const t = useTheme();
  const { entries, editing, setEditing, update, remove } = useStore();
  const found = entries.find((e) => e.id === editing);
  const last = useRef<Entry | null>(null); // 閉じる動きの間も中身を保つ
  if (found) last.current = found;
  const e = found ?? last.current;
  if (!e) return null;
  const set = (p: Partial<Entry>) => update(e.id, p);
  const warn = notice(e);
  return (
    <Sheet open={!!found} onClose={() => setEditing(null)} title={shapeOf(e.shape).name}>
      <View style={s.forms} accessibilityRole="radiogroup" accessibilityLabel="かたさ">
        {SHAPES.map((x) => {
          const on = e.shape === x.id;
          return (
            <Tap key={x.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={x.name} onPress={() => set({ shape: x.id })}
              style={[s.form, { backgroundColor: on ? t.card : 'transparent', borderColor: on ? t.ink : 'transparent' }]}>
              <Mini id={x.id} width={38} />
            </Tap>
          );
        })}
      </View>
      <View style={s.line}><T k="head">日時</T><TimeField value={e.at} onChange={(at) => set({ at })} /></View>
      <View style={{ gap: sp.s }}>
        <View style={s.line}><T k="head">色</T><T>{colorOf(e.color)?.name ?? '選ばなくても大丈夫'}</T></View>
        <View style={s.colors} accessibilityRole="radiogroup" accessibilityLabel="色">
          {COLORS.map((c) => {
            const on = e.color === c.id;
            return (
              <Tap key={c.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={c.name} onPress={() => set({ color: on ? undefined : c.id })}
                style={[s.swatch, { borderColor: on ? t.ink : 'transparent' }]}>
                <View style={{ flex: 1, borderRadius: 24, backgroundColor: c.hex, borderWidth: 1, borderColor: t.line }} />
              </Tap>
            );
          })}
        </View>
      </View>
      <View style={{ gap: sp.s }}>
        <T k="head">量</T>
        <View style={{ flexDirection: 'row', gap: sp.s }} accessibilityRole="radiogroup" accessibilityLabel="量">
          {AMOUNTS.map((a) => <Choice key={a.id} grow role="radio" label={a.name} on={e.amount === a.id} onPress={() => set({ amount: e.amount === a.id ? undefined : a.id })} />)}
        </View>
      </View>
      <View style={{ gap: sp.s }}>
        <T k="head">気になること</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: sp.s }}>
          {FLAGS.map((f) => {
            const on = e.flags.includes(f.id);
            return <Choice key={f.id} label={f.name} on={on} onPress={() => set({ flags: on ? e.flags.filter((x) => x !== f.id) : [...e.flags, f.id] })} />;
          })}
        </View>
      </View>
      {warn && (
        <View accessibilityRole="alert" style={[s.warn, { backgroundColor: t.alertBg }]}>
          <Icon name="alert" color={t.alert} />
          <View style={{ flex: 1, gap: sp.xs }}><T style={{ fontSize: 15, lineHeight: 24 }}>{warn}</T><T k="note">これは診断ではありません。</T></View>
        </View>
      )}
      <View style={{ gap: sp.s }}>
        <T k="head">メモ</T>
        <TextInput nativeID="entry-note" accessibilityLabel="メモ" value={e.note ?? ''} onChangeText={(note) => set({ note: note || undefined })} placeholder="食べたもの、体調など" placeholderTextColor={t.ink2} multiline maxLength={200}
          style={[inputFont, s.note, { backgroundColor: t.card, color: t.ink }, Platform.OS === 'web' && ({ outlineColor: t.link } as object)]} />
      </View>
      <Tap onPress={() => { setEditing(null); remove(e.id); }} style={s.del}><T b c={t.alert}>この記録を削除</T></Tap>
    </Sheet>
  );
}
const s = StyleSheet.create({
  forms: { flexDirection: 'row', marginHorizontal: -sp.s },
  form: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', borderRadius: 16, borderWidth: 1.5, overflow: 'hidden' },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: sp.m },
  colors: { flexDirection: 'row', justifyContent: 'space-between' },
  swatch: { flex: 1, maxWidth: 48, aspectRatio: 1, borderRadius: 24, borderWidth: 2, padding: 3 },
  warn: { flexDirection: 'row', gap: 12, padding: sp.m, borderRadius: round.card },
  note: { minHeight: 96, borderRadius: 20, padding: sp.m, textAlignVertical: 'top' },
  del: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
});
