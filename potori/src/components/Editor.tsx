import { Platform, StyleSheet, Switch, TextInput, View } from 'react-native';
import { loose, notice } from '../lib/insights';
import { buzz, useStore } from '../store';
import { DAY } from '../lib/date';
import { useTheme } from '../theme';
import { AMOUNTS, COLORS, FLAGS, colorOf, type Entry } from '../types';
import { Dial } from './Dial';
import { Icon } from './Icon';
import { TimeField } from './TimeField';
import { Group, Row, Segmented, T, Tap, useStack } from './UI';

/** 形だけ合わせれば終わり。下の項目は、書きたい人だけのもの */
export function Editor({ d, set, onDelete }: { d: Entry; set: (p: Partial<Entry>) => void; onDelete?: () => void }) {
  const t = useTheme(), stack = useStack();
  const { entries, now } = useStore();
  const warn = notice(d);
  // いま書いている1回も入れて数える
  const end = Math.max(now, d.at), soft = d.shape >= 6 && end - d.at < DAY ? loose([...entries.filter((e) => e.id !== d.id), d], end) : null;
  return (
    <View style={{ gap: 24 }}>
      <View style={{ paddingHorizontal: 8 }}><Dial value={d.shape} onChange={(shape) => set({ shape })} /></View>
      <Group>
        <Row wide label="日時" value={<TimeField value={d.at} onChange={(at) => set({ at })} />} />
        <View style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row' }}><T style={{ flex: 1 }}>色</T><T c={t.label2}>{colorOf(d.color)?.name ?? ''}</T></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -4 }} accessibilityRole="radiogroup" accessibilityLabel="色">
            {COLORS.map((c) => {
              const on = d.color === c.id;
              return (
                <Tap key={c.id} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={c.name} onPress={() => { buzz('tick'); set({ color: on ? undefined : c.id }); }} style={[s.sw, { borderColor: on ? t.label3 : 'transparent' }]}>
                  <View style={{ flex: 1, borderRadius: 20, backgroundColor: c.hex, borderWidth: StyleSheet.hairlineWidth, borderColor: t.sep }} />
                </Tap>
              );
            })}
          </View>
        </View>
        <View style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 10 }}>
          <T>量</T>
          <Segmented label="量" value={d.amount} onChange={(v) => set({ amount: d.amount === v ? undefined : v })} items={AMOUNTS.map((a) => [a.id, a.name])} />
        </View>
      </Group>
      {warn && (
        <View accessibilityRole="alert" style={{ flexDirection: stack ? 'column' : 'row', gap: 12, paddingHorizontal: 16 }}>
          <Icon name="alert" color={t.red} text /><View style={{ flex: stack ? undefined : 1, gap: 4 }}><T k="sub">{warn}</T><T k="foot">これは診断ではありません。</T></View>
        </View>
      )}
      {soft && (
        <View accessibilityRole="alert" style={{ flexDirection: stack ? 'column' : 'row', gap: 12, paddingHorizontal: 16 }}>
          <Icon name="alert" color={soft.care ? t.red : t.tint} text /><View style={{ flex: stack ? undefined : 1, gap: 4 }}><T k="sub" b>{soft.title}</T><T k="sub">{soft.text}</T><T k="foot">これは診断ではありません。</T></View>
        </View>
      )}
      <Group title="症状">
        {FLAGS.map((f) => (
          <Row key={f.id} label={f.name} value={<Switch accessibilityLabel={f.name} value={d.flags.includes(f.id)} onValueChange={(v) => set({ flags: v ? [...d.flags, f.id] : d.flags.filter((x) => x !== f.id) })} trackColor={{ true: t.mark, false: t.fill }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} />} />
        ))}
      </Group>
      <Group title="メモ">
        <TextInput nativeID="memo" accessibilityLabel="メモ" value={d.note ?? ''} onChangeText={(v) => set({ note: v || undefined })} placeholder="食事や体調など" placeholderTextColor={t.label3} multiline maxLength={200}
          style={[{ minHeight: 88, padding: 16, fontSize: 17 * (Platform.OS === 'web' ? t.text : 1), lineHeight: 22 * (Platform.OS === 'web' ? t.text : 1), color: t.label, textAlignVertical: 'top' }, Platform.OS === 'web' && ({ outlineStyle: 'none', fontFamily: 'inherit' } as object)]} />
      </Group>
      {onDelete && <Group><Tap style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }} onPress={onDelete}><T c={t.red}>記録を削除</T></Tap></Group>}
    </View>
  );
}
const s = StyleSheet.create({ sw: { flex: 1, maxWidth: 44, aspectRatio: 1, borderRadius: 22, borderWidth: 2, padding: 3 } });
