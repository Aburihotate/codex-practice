import { StyleSheet, View } from 'react-native';
import { fmtTime } from '../lib/date';
import { detailText } from '../lib/report';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { colorOf, shapeOf, type Entry } from '../types';
import { Icon } from './Icon';
import { Shape } from './Shape';
import { Card, T, Tap } from './UI';

export function EntryList({ entries }: { entries: Entry[] }) {
  const t = useTheme();
  const { setEditing } = useStore();
  return (
    <Card>
      {entries.map((e, i) => {
        const d = [detailText(e), e.note].filter(Boolean).join('、');
        return (
          <Tap
            key={e.id}
            onPress={() => setEditing(e.id)}
            accessibilityLabel={`${fmtTime(e.at)}、${shapeOf(e.shape).name}${d ? `、${d}` : ''}。編集`}
            style={[s.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line }]}
          >
            <Shape id={e.shape} width={54} color={colorOf(e.color)?.hex} />
            <View style={{ flex: 1 }}>
              <T b>{shapeOf(e.shape).name}</T>
              <T k="note" numberOfLines={2}>{d || '押すと、色や量を足せます'}</T>
            </View>
            <T k="sub" style={{ fontVariant: ['tabular-nums'] }}>{fmtTime(e.at)}</T>
            <Icon name="right" size={16} color={t.ink2} />
          </Tap>
        );
      })}
    </Card>
  );
}
const s = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: 64 } });
