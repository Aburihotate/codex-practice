import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Sheet } from '../components/Sheet';
import { Card, T, Tap } from '../components/UI';
import { isPreview } from '../env';
import { toCsv } from '../lib/report';
import { shareText } from '../lib/share';
import { useStore } from '../store';
import { useTheme } from '../theme';

export function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTheme();
  const { haptics, setHaptics, entries, clear, showToast } = useStore();
  const [sure, setSure] = useState(false);
  const close = () => { setSure(false); onClose(); };
  const line = { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.line };
  const csv = async () => {
    const r = await shareText(toCsv(entries));
    close();
    if (r === 'copied') showToast({ text: 'CSVをコピーしました' });
    if (r === 'failed') showToast({ text: '書き出せませんでした。もう一度お試しください' });
  };
  return (
    <Sheet open={open} onClose={close} title="設定">
      <Card>
        <View style={s.row}>
          <View style={{ flex: 1 }}><T>触覚フィードバック</T><T k="note">形が切り替わるときと、記録したとき</T></View>
          <Switch accessibilityLabel="触覚フィードバック" value={haptics} onValueChange={setHaptics} trackColor={{ true: t.bar, false: t.fill }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} />
        </View>
      </Card>
      <View style={{ gap: 8 }}>
        <T b>あなたのデータ</T>
        <T k="sub">記録はこの端末に保存します。アカウントは不要で、このアプリが外部へ送信することはありません。共有するのは、あなたが操作したときだけです。</T>
        <Card>
          <Tap style={s.row} onPress={csv} disabled={!entries.length}><T c={entries.length ? t.link : t.ink2}>すべての記録を書き出す(CSV)</T></Tap>
          {!sure ? (
            <Tap style={[s.row, line]} onPress={() => setSure(true)} disabled={!entries.length}><T c={entries.length ? t.alert : t.ink2}>すべての記録を削除</T></Tap>
          ) : (
            <View style={[s.confirm, line]}>
              <T k="sub" c={t.ink} accessibilityRole="alert">{entries.length}件の記録を削除します。よろしいですか。</T>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Tap style={[s.btn, { backgroundColor: t.fill }]} onPress={() => setSure(false)}><T b>やめる</T></Tap>
                <Tap style={[s.btn, { backgroundColor: t.alert }]} onPress={() => { clear(); close(); }}><T b c={t.dark ? '#2A1A0E' : '#FFFFFF'}>削除する</T></Tap>
              </View>
            </View>
          )}
        </Card>
      </View>
      <T k="note">形の7分類は、ブリストル便形状スケールにもとづきます。このアプリは記録のためのもので、病気の診断はしません。{isPreview ? ' いま見えている過去の記録は、プレビュー用のサンプルです。' : ''}</T>
    </Sheet>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, minHeight: 54, gap: 12 },
  confirm: { padding: 16, gap: 12 },
  btn: { flex: 1, minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
