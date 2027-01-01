import { Modal, ScrollView, useWindowDimensions, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Primary, T } from '../components/UI';
import { Form } from '../gl/Form';
import { useInsets, useTheme } from '../theme';

const ROWS = [
  ['plus', '形を合わせるだけ', 'スライダーを動かして、近い形を選びます。色や症状は、必要なときだけ。'],
  ['summary', '自分のリズムがわかる', '回数、時間、間隔。数日分の記録から、いつもの様子が見えてきます。'],
  ['lock', 'あなただけのもの', '記録はこのデバイスに保存され、アプリが外部に送信することはありません。'],
] as const;
export function Welcome({ open, onDone }: { open: boolean; onDone: () => void }) {
  const t = useTheme();
  const inset = useInsets();
  const { width } = useWindowDimensions();
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onDone}>
      <View style={{ flex: 1, backgroundColor: t.dark ? '#000000' : '#FFFFFF' }}>
        <ScrollView contentContainerStyle={{ paddingTop: inset.top + 8, paddingHorizontal: 32, paddingBottom: 120, alignItems: 'center', gap: 28 }}>
          <View style={{ alignItems: 'center' }}><Form s={4} width={Math.min(width, 320)} /><T k="large" accessibilityRole="header" style={{ textAlign: 'center', marginTop: -16 }}>ようこそ、リズムへ</T></View>
          <View style={{ gap: 24, maxWidth: 420 }}>
            {ROWS.map(([i, a, b]) => <View key={a} style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}><View style={{ width: 34, alignItems: 'center' }}><Icon name={i} color={t.tint} size={32} /></View><View style={{ flex: 1, gap: 2 }}><T k="head">{a}</T><T k="sub" c={t.label2}>{b}</T></View></View>)}
          </View>
        </ScrollView>
        <View style={{ position: 'absolute', left: 24, right: 24, bottom: inset.bottom + 12 }}><Primary label="続ける" onPress={onDone} /></View>
      </View>
    </Modal>
  );
}
