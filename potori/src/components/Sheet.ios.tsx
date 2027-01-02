import { KeyboardAvoidingView, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Elevated, useCovered, useInsets, useTheme } from '../theme';
import { GlassButton, T } from './UI';
import type { SheetProps } from './sheet-types';

/** iOS標準のページシート。下へのスワイプで閉じる動きもOSに任せる */
export function Sheet({ open, onClose, title, children, footer }: SheetProps) {
  const t = useTheme();
  const inset = useInsets();
  const covered = useCovered();
  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.elevated }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
          <GlassButton icon="close" label="閉じる" onPress={onClose} />
          <T k="head" maxFontSizeMultiplier={1.4} accessibilityRole="header" style={{ flex: 1, textAlign: 'center', marginRight: 44 }}>{title}</T>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: footer ? 110 : inset.bottom + 24, gap: 24 }}><Elevated>{children}</Elevated></ScrollView>
        {footer && <View style={{ position: 'absolute', left: 20, right: 20, bottom: inset.bottom + 8 }}>{footer}</View>}
      </KeyboardAvoidingView>
      {covered && <View style={[StyleSheet.absoluteFill, { backgroundColor: t.bg }]} />}
    </Modal>
  );
}
