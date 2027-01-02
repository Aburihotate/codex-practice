import { useEffect, useMemo, useState } from 'react';
import { Modal, ScrollView, useWindowDimensions, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Primary, T } from '../components/UI';
import { Stage } from '../gl/Stage';
import { useInsets, useTheme } from '../theme';

const ROWS = [
  ['plus', '形を合わせるだけ', '立体をなでるか、スライダーを動かします。色や症状は、必要なときだけ。'],
  ['summary', '自分のリズムがわかる', '回数、時間、間隔。数日分の記録から、いつもの様子が見えてきます。'],
  ['lock', 'あなただけのもの', '記録はこのデバイスに保存され、アプリが外部に送信することはありません。'],
] as const;
export function Welcome({ open, onDone }: { open: boolean; onDone: () => void }) {
  const t = useTheme();
  const inset = useInsets();
  const { width } = useWindowDimensions();
  // 説明の代わりに、形が変わるところを見せる
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!open || t.reduceMotion) return;
    const id = setInterval(() => setN((v) => v + 1), 1700);
    return () => clearInterval(id);
  }, [open, t.reduceMotion]);
  const items = useMemo(() => [{ id: 'hello', shape: [4, 3, 1, 5, 7, 6][n % 6]!, color: ([undefined, 'brown', undefined, 'ochre', undefined, 'green'] as const)[n % 6] }], [n]);
  const w = Math.min(width, 380);
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onDone}>
      <View style={{ flex: 1, backgroundColor: t.dark ? '#000000' : '#FFFFFF' }}>
        <ScrollView contentContainerStyle={{ paddingTop: inset.top + 8, paddingHorizontal: 32, paddingBottom: 120, alignItems: 'center', gap: 28 }}>
          <View style={{ alignItems: 'center' }}><Stage items={items} focus="hello" width={w} height={w * 0.6} mode="still" /><T k="large" accessibilityRole="header" style={{ textAlign: 'center', marginTop: 0 }}>ようこそ、ぽとりへ</T></View>
          <View style={{ gap: 24, maxWidth: 420 }}>
            {ROWS.map(([i, a, b]) => <View key={a} style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}><View style={{ width: 34, alignItems: 'center' }}><Icon name={i} color={t.tint} size={32} /></View><View style={{ flex: 1, gap: 2 }}><T k="head">{a}</T><T k="sub" c={t.label2}>{b}</T></View></View>)}
          </View>
        </ScrollView>
        <View style={{ position: 'absolute', left: 24, right: 24, bottom: inset.bottom + 12 }}><Primary label="続ける" onPress={onDone} /></View>
      </View>
    </Modal>
  );
}
