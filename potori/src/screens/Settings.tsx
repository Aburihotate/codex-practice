import { Switch } from 'react-native';
import { confirm } from '../components/Confirm';
import { Sheet } from '../components/Sheet';
import { Group, Row } from '../components/UI';
import { isPreview } from '../env';
import { toCsv } from '../lib/report';
import { shareText } from '../lib/share';
import { useStore } from '../store';
import { useTheme } from '../theme';

export function Settings({ open, onClose, onWelcome }: { open: boolean; onClose: () => void; onWelcome: () => void }) {
  const t = useTheme();
  const { entries, clear, say, hideColor, setHideColor } = useStore();
  const none = !entries.length;
  const csv = async () => {
    const r = await shareText(toCsv(entries));
    if (r === 'shared') return;
    onClose(); say(r === 'copied' ? 'CSVをコピーしました' : '書き出せませんでした');
  };
  return (
    <Sheet open={open} onClose={onClose} title="設定">
      <Group title="表示" footer="概要と履歴で、便の色を見せません。記録や編集の画面と、医師と共有するまとめには表示します。受診をすすめる案内は、隠さずに表示します。">
        <Row label="色を隠す" value={<Switch accessibilityLabel="色を隠す" value={hideColor} onValueChange={setHideColor} trackColor={{ true: t.mark, false: t.fill }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} />} />
      </Group>
      <Group title="データ" footer="記録はこのデバイスに保存されます。アカウントは必要ありません。このアプリが記録を外部に送信することはありません。">
        <Row label="書き出す(CSV)" color={t.tint} onPress={csv} disabled={none} />
        <Row label="すべての記録を削除" color={t.red} disabled={none} onPress={() => confirm({ title: 'すべての記録を削除しますか?', message: `${entries.length}件の記録が削除されます。`, yes: '削除', onYes: () => { onClose(); clear(); } })} />
      </Group>
      <Group footer={`形の7分類は、ブリストル便形状スケールにもとづきます。このアプリは医療機器ではなく、診断は行いません。${isPreview ? '\n\n表示中の過去の記録は、プレビュー用のサンプルです。' : ''}`}>
        <Row label="「ぽとり」について" chevron onPress={onWelcome} />
      </Group>
    </Sheet>
  );
}
