import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Sheet } from '../components/Sheet';
import { Group, Primary, Row, Segmented, T } from '../components/UI';
import { dayKey, fmtShort, fmtTime } from '../lib/date';
import { stats } from '../lib/insights';
import { detailText, reportHtml, reportText } from '../lib/report';
import { sharePdf } from '../lib/share';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { FLAGS, SHAPES, shapeOf } from '../types';

export function Report({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTheme();
  const { entries, now, say } = useStore();
  const [days, setDays] = useState(28);
  const s = useMemo(() => stats(entries, days, now), [entries, days, now]);
  const flags = FLAGS.filter((f) => s.flags[f.id]);
  const share = async () => {
    const r = await sharePdf(`排便の記録 ${dayKey(now)}.pdf`, reportHtml(s, now), reportText(s));
    if (r === 'shared') return;
    onClose(); say(r === 'copied' ? '文章をコピーしました' : '共有できませんでした', undefined, r === 'copied');
  };
  return (
    <Sheet open={open} onClose={onClose} title="医師と共有" footer={<Primary label="共有" onPress={share} />}>
      <Segmented label="期間" value={days} onChange={setDays} items={[[28, '4週間'], [91, '3か月'], [365, '1年']]} />
      <Group footer={s.days < days ? `記録のある${s.days}日間の集計です。` : undefined}>
        <Row label="回数" value={`${s.count}回`} /><Row label="1週間の平均" value={`${s.perWeek.toFixed(1)}回`} /><Row label="最も長い間隔" value={`約${s.longestGapDays.toFixed(1)}日`} />
      </Group>
      <Group title="ブリストル便形状スケール">{SHAPES.map((x) => <Row key={x.id} label={`${x.id}  ${x.name}`} value={`${s.byShape[x.id - 1]}回`} />)}</Group>
      {flags.length > 0 && <Group title="症状">{flags.map((f) => <Row key={f.id} label={f.name} value={`${s.flags[f.id]}回`} />)}</Group>}
      <Group title="すべての記録">
        {[...s.entries].reverse().map((e) => (
          <View key={e.id} style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 11 }}>
            <T k="sub" c={t.label2} style={{ width: 112, fontVariant: ['tabular-nums'] }}>{fmtShort(e.at)} {fmtTime(e.at)}</T>
            <T k="sub" style={{ flex: 1 }}>{[`${e.shape} ${shapeOf(e.shape).name}`, detailText(e), e.note].filter(Boolean).join('、')}</T>
          </View>
        ))}
      </Group>
    </Sheet>
  );
}
