import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Sheet } from '../components/Sheet';
import { T, Tap } from '../components/UI';
import { isPreview } from '../env';
import { toCsv } from '../lib/report';
import { shareText } from '../lib/share';
import { useStore } from '../store';
import { sp, useTheme } from '../theme';

export function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTheme();
  const { haptics, setHaptics, entries, clear, showToast } = useStore();
  const [sure, setSure] = useState(false);
  const none = !entries.length;
  const close = () => { setSure(false); onClose(); };
  const csv = async () => {
    const r = await shareText(toCsv(entries));
    close();
    if (r === 'copied') showToast({ text: 'CSVをコピーしました' });
    if (r === 'failed') showToast({ text: '書き出せませんでした。もう一度お試しください' });
  };
  return (
    <Sheet open={open} onClose={close} title="設定">
      <View style={[s.row, { borderColor: t.line }]}>
        <View style={{ flex: 1 }}><T>手ざわり(振動)</T><T k="note">かたさが変わるときと、記録したとき</T></View>
        <Switch accessibilityLabel="手ざわり(振動)" value={haptics} onValueChange={setHaptics} trackColor={{ true: '#CD6A68', false: t.line }} thumbColor="#FFFFFF" {...({ activeThumbColor: '#FFFFFF' } as object)} />
      </View>
      <View style={{ gap: sp.s }}>
        <T k="head">あなたの記録</T>
        <T>記録はこの端末に保存します。アカウントは不要で、このアプリが外部へ送信することはありません。</T>
        <Tap style={[s.row, { borderColor: t.line }]} onPress={csv} disabled={none}><T b c={none ? t.ink2 : t.link}>すべて書き出す(CSV)</T></Tap>
        {!sure ? <Tap style={[s.row, { borderColor: t.line }]} onPress={() => setSure(true)} disabled={none}><T b c={none ? t.ink2 : t.alert}>すべて削除</T></Tap> : (
          <View style={{ gap: sp.m, paddingVertical: sp.m }}>
            <T accessibilityRole="alert">{entries.length}件の記録を削除します。よろしいですか。</T>
            <View style={{ flexDirection: 'row', gap: sp.s }}>
              <Tap style={[s.btn, { backgroundColor: t.card }]} onPress={() => setSure(false)}><T b>やめる</T></Tap>
              <Tap style={[s.btn, { backgroundColor: t.alert }]} onPress={() => { clear(); close(); }}><T b c={t.dark ? '#2C2033' : '#FFFFFF'}>削除する</T></Tap>
            </View>
          </View>
        )}
      </View>
      <T k="note">画面の光は、朝、昼、夕で変わります。端末がダークモードのときは、いつも夜の光です。{'\n'}かたさの7分類は、ブリストル便形状スケールにもとづきます。病気の診断はしません。{isPreview ? '\nいま入っている過去の記録は、プレビュー用のサンプルです。' : ''}</T>
    </Sheet>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, gap: sp.m, borderBottomWidth: StyleSheet.hairlineWidth },
  btn: { flex: 1, minHeight: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
