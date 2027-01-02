import { useEffect, useState } from 'react';
import { Alert, Modal, Platform, View } from 'react-native';
import { useTheme } from '../theme';
import { T, Tap } from './UI';

type Ask = { title: string; message?: string; yes: string; onYes: () => void };
let show: ((a: Ask | null) => void) | null = null;
/** 戻せない操作の前だけに出す。実機ではOS標準の警告を使う */
export function confirm(a: Ask) {
  if (Platform.OS === 'web') show?.(a);
  else Alert.alert(a.title, a.message, [{ text: 'キャンセル', style: 'cancel' }, { text: a.yes, style: 'destructive', onPress: a.onYes }]);
}
export function ConfirmHost() {
  const t = useTheme();
  const [a, set] = useState<Ask | null>(null);
  useEffect(() => { show = set; return () => { show = null; }; }, []);
  if (!a) return null;
  const btn = { flex: 1, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: t.fill } as const;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => set(null)}>
      <View style={{ flex: 1, backgroundColor: '#0006', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <View accessibilityRole="alert" style={{ width: '100%', maxWidth: 320, borderRadius: 34, backgroundColor: t.dark ? '#2C2C2E' : '#FFFFFF', padding: 16, gap: 20 }}>
          <View style={{ paddingHorizontal: 8, paddingTop: 8, gap: 6 }}><T k="head">{a.title}</T>{a.message && <T k="sub" c={t.label2}>{a.message}</T>}</View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Tap style={btn} onPress={() => set(null)}><T k="head">キャンセル</T></Tap>
            <Tap style={btn} onPress={() => { set(null); a.onYes(); }}><T k="head" c={t.red}>{a.yes}</T></Tap>
          </View>
        </View>
      </View>
    </Modal>
  );
}
