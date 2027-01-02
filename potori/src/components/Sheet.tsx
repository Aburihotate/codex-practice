import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { os } from '../env';
import { Elevated, useInsets, useTheme } from '../theme';
import { GlassButton, T } from './UI';
import type { SheetProps } from './sheet-types';

/** Androidとプレビュー用のシート。上の帯を下げる、背景を押す、戻る操作で閉じる */
export function Sheet({ open, onClose, title, children, footer }: SheetProps) {
  const t = useTheme();
  const inset = useInsets();
  const { height } = useWindowDimensions();
  const y = useRef(new Animated.Value(1)).current;
  const [shown, setShown] = useState(open);
  const live = useRef({ onClose, height });
  live.current = { onClose, height };
  useEffect(() => {
    if (open) setShown(true);
    const a = Animated.timing(y, { toValue: open ? 0 : 1, duration: t.reduceMotion ? 0 : open ? 460 : 280, easing: open ? Easing.bezier(0.2, 0.9, 0.25, 1) : Easing.bezier(0.4, 0, 0.7, 0.4), useNativeDriver: Platform.OS !== 'web' });
    a.start(({ finished }) => finished && !open && setShown(false));
    return () => a.stop();
  }, [open, t.reduceMotion, y]);
  const back = () => Animated.spring(y, { toValue: 0, bounciness: 3, useNativeDriver: Platform.OS !== 'web' }).start();
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && g.dy > Math.abs(g.dx),
    onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy / live.current.height)),
    onPanResponderRelease: (_, g) => { if (g.dy > 130 || g.vy > 0.9) { live.current.onClose(); } back(); },
    onPanResponderTerminate: back,
  })).current;
  if (!shown) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.dark ? '#000A' : '#0005', opacity: y.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} tabIndex={-1} accessibilityLabel="閉じる" />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', pointerEvents: 'box-none' }}>
        <Animated.View accessibilityViewIsModal style={{ width: '100%', maxWidth: 620, height: height - inset.top - 8, overflow: 'hidden', backgroundColor: t.elevated, borderTopLeftRadius: os === 'ios' ? 38 : 28, borderTopRightRadius: os === 'ios' ? 38 : 28, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) }] }}>
          <View {...pan.panHandlers} style={[{ flexDirection: 'row', alignItems: 'center', padding: 16 }, Platform.OS === 'web' && ({ touchAction: 'none' } as object)]}>
            <GlassButton icon="close" label="閉じる" onPress={onClose} />
            <T k="head" maxFontSizeMultiplier={1.4} accessibilityRole="header" style={{ flex: 1, textAlign: 'center', marginRight: 44 }}>{title}</T>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: footer ? inset.bottom + 96 : inset.bottom + 24, gap: 24 }}><Elevated>{children}</Elevated></ScrollView>
          {footer && <View style={{ position: 'absolute', left: 20, right: 20, bottom: inset.bottom + 8 }}>{footer}</View>}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
