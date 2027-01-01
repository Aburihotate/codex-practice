import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Switch, TextInput, useWindowDimensions, View } from 'react-native';
import { confirm } from '../components/Confirm';
import { Dial } from '../components/Dial';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { TimeField } from '../components/TimeField';
import { Group, Primary, Row, Segmented, T, Tap } from '../components/UI';
import { Form } from '../gl/Form';
import { notice, usualShape } from '../lib/insights';
import { buzz, useStore } from '../store';
import { useTheme } from '../theme';
import { AMOUNTS, COLORS, FLAGS, colorOf, shapeOf, type Entry } from '../types';

export type LogTarget = { entry?: Entry; at?: number } | null;

/** 記録と編集。形だけ合わせれば終わり。下の項目は、書きたい人だけのもの */
export function Log({ target, onClose }: { target: LogTarget; onClose: () => void }) {
  const t = useTheme();
  const { entries, save, remove } = useStore();
  const { width } = useWindowDimensions();
  const blank = (): Entry => ({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, at: target?.at ?? Date.now(), shape: usualShape(entries), flags: [] });
  const [d, setD] = useState<Entry>(blank);
  const first = useRef(d);
  const timed = useRef(false);
  useEffect(() => {
    if (!target) return;
    const n = target.entry ?? blank();
    first.current = n; timed.current = !!target.entry || target.at !== undefined;
    setD(n);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (p: Partial<Entry>) => setD((v) => ({ ...v, ...p }));
  const editing = !!target?.entry;
  // 形は動かして当然なので、新規で形だけ変えた場合は確認しない
  const dirty = () => { const a = { ...d, shape: editing ? d.shape : 0 }, b = { ...first.current, shape: editing ? first.current.shape : 0 }; return JSON.stringify(a) !== JSON.stringify(b); };
  const close = () => (dirty() ? confirm({ title: '変更を破棄しますか?', yes: '破棄', onYes: onClose }) : onClose());
  const done = () => { save(timed.current ? d : { ...d, at: Date.now() }); onClose(); };
  const warn = notice(d), info = shapeOf(d.shape);

  return (
    <Sheet open={!!target} onClose={close} title={editing ? '編集' : '記録'} footer={<Primary label={editing ? '保存' : '記録'} onPress={done} />}>
      <View style={{ alignItems: 'center', marginTop: -12 }}>
        <Form s={d.shape} width={Math.min(width - 24, 400)} />
        <View style={{ alignItems: 'center', marginTop: -20, gap: 2 }} aria-hidden><T k="title">{info.name}</T><T k="sub" c={t.label2}>{info.desc}</T></View>
      </View>
      <View style={{ paddingHorizontal: 8 }}><Dial value={d.shape} onChange={(shape) => set({ shape })} /></View>
      <Group>
        <Row label="日時" value={<TimeField value={d.at} onChange={(at) => { timed.current = true; set({ at }); }} />} />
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
      <Group title="症状">
        {FLAGS.map((f) => {
          const on = d.flags.includes(f.id);
          return <Row key={f.id} label={f.name} value={<Switch accessibilityLabel={f.name} value={on} onValueChange={(v) => set({ flags: v ? [...d.flags, f.id] : d.flags.filter((x) => x !== f.id) })} trackColor={{ true: t.mark, false: t.fill }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} />} />;
        })}
      </Group>
      {warn && (
        <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16 }}>
          <Icon name="alert" color={t.red} /><View style={{ flex: 1, gap: 4 }}><T k="sub">{warn}</T><T k="foot">これは診断ではありません。</T></View>
        </View>
      )}
      <Group title="メモ">
        <TextInput nativeID="memo" accessibilityLabel="メモ" value={d.note ?? ''} onChangeText={(v) => set({ note: v || undefined })} placeholder="食事や体調など" placeholderTextColor={t.label3} multiline maxLength={200}
          style={[{ minHeight: 88, padding: 16, fontSize: 17, lineHeight: 22, color: t.label, textAlignVertical: 'top' }, Platform.OS === 'web' && ({ outlineStyle: 'none', fontFamily: 'inherit' } as object)]} />
      </Group>
      {editing && <Group><Tap style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }} onPress={() => { onClose(); remove(d.id); }}><T c={t.red}>記録を削除</T></Tap></Group>}
    </Sheet>
  );
}
const s = StyleSheet.create({ sw: { flex: 1, maxWidth: 44, aspectRatio: 1, borderRadius: 22, borderWidth: 2, padding: 3 } });
