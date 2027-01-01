import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { sp, useCovered, useInsets, useTheme } from '../theme';
import { T, Tap } from './UI';

/** 下から出るシート。つまみを下げる・背景を押す・戻る操作・「完了」のどれでも閉じる */
export function Sheet({ open, onClose, title, children, action }: { open: boolean; onClose: () => void; title: string; children: ReactNode; action?: ReactNode }) {
  const t = useTheme();
  const inset = useInsets();
  const covered = useCovered();
  const { height } = useWindowDimensions();
  const y = useRef(new Animated.Value(1)).current;
  const [shown, setShown] = useState(open);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (open) setShown(true);
    const a = Animated.timing(y, {
      toValue: open ? 0 : 1,
      duration: t.reduceMotion ? 0 : open ? 340 : 220,
      easing: open ? Easing.bezier(0.2, 0.9, 0.2, 1) : Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    });
    a.start(({ finished }) => finished && !open && setShown(false));
    return () => a.stop();
  }, [open, t.reduceMotion, y]);

  const back = useCallback(() => Animated.spring(y, { toValue: 0, bounciness: 2, useNativeDriver: Platform.OS !== 'web' }).start(), [y]);
  const h = useRef(height);
  h.current = height;
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && g.dy > Math.abs(g.dx),
      onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy / h.current)),
      onPanResponderRelease: (_, g) => (g.dy > 120 || g.vy > 0.8 ? closeRef.current() : back()),
      onPanResponderTerminate: back,
    }),
  ).current;

  if (!shown) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.dark ? '#05040BB3' : '#2C203366', opacity: y.interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="閉じる" tabIndex={-1} />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" style={s.wrap} pointerEvents="box-none">
        <Animated.View
          accessibilityViewIsModal
          style={[s.sheet, {
            backgroundColor: t.paper, borderTopLeftRadius: 36, borderTopRightRadius: 36, maxHeight: height - inset.top - 14,
            transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) }],
          }]}
        >
          <View {...pan.panHandlers} style={Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'grab' } as object) : null}>
            <View style={[s.grab, { backgroundColor: t.line }]} />
            <View style={s.bar}>
              <T k="title" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
              {action}
              <Tap onPress={onClose} style={s.done}><T b c={t.link}>完了</T></Tap>
            </View>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: sp.l, paddingBottom: inset.bottom + sp.l, gap: sp.l }}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
      {covered && <View style={[StyleSheet.absoluteFill, { backgroundColor: t.top }]} />}
    </Modal>
  );
}
const s = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 600, overflow: 'hidden', flexShrink: 1 },
  grab: { width: 38, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: 8 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingLeft: 24, paddingRight: 12, paddingVertical: 8 },
  done: { minHeight: 44, minWidth: 60, alignItems: 'center', justifyContent: 'center', borderRadius: 12, overflow: 'hidden' },
});
