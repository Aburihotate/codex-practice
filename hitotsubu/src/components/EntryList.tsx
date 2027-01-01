import { StyleSheet, View } from 'react-native';
import { fmtTime } from '../lib/date';
import { detailText } from '../lib/report';
import { useStore } from '../store';
import { sp, useTheme } from '../theme';
import { shapeOf, type Entry } from '../types';
import { Icon } from './Icon';
import { Mini } from './Tsubu';
import { Glass, T, Tap } from './UI';

export function EntryList({ entries }: { entries: Entry[] }) {
  const t = useTheme();
  const { setEditing } = useStore();
  return (
    <Glass>
      {entries.map((e, i) => {
        const d = [detailText(e), e.note].filter(Boolean).join('、');
        return (
          <Tap key={e.id} onPress={() => setEditing(e.id)} accessibilityLabel={`${fmtTime(e.at)}、${shapeOf(e.shape).name}${d ? `、${d}` : ''}。編集`}
            style={[s.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}>
            <Mini id={e.shape} width={52} />
            <View style={{ flex: 1 }}><T b>{shapeOf(e.shape).name}</T>{!!d && <T k="note" numberOfLines={2}>{d}</T>}</View>
            <T style={{ fontVariant: ['tabular-nums'] }}>{fmtTime(e.at)}</T>
            <Icon name="right" size={16} color={t.ink2} />
          </Tap>
        );
      })}
    </Glass>
  );
}
const s = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: sp.m, paddingHorizontal: sp.m, paddingVertical: 12, minHeight: 72 } });
