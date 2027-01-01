import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, View } from 'react-native';
import { useStore } from '../store';
import { ui, useInsets, useTheme } from '../theme';
import { T, Tap } from './UI';

/** 操作の結果と、取り消し。消えるまで長めに取り、画面をふさがない */
export function ToastHost() {
  const t = useTheme();
  const inset = useInsets();
  const { toast, hideToast, setEditing } = useStore();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!toast) return;
    a.setValue(t.reduceMotion ? 1 : 0);
    Animated.spring(a, { toValue: 1, speed: 18, bounciness: 5, useNativeDriver: Platform.OS !== 'web' }).start();
    AccessibilityInfo.announceForAccessibility?.(toast.text);
    const id = setTimeout(hideToast, 8000);
    return () => clearTimeout(id);
  }, [toast, a, hideToast, t.reduceMotion]);
  if (!toast) return null;
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[s.wrap, { bottom: inset.bottom + ui.tabH + 10, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}
    >
      <View style={[s.toast, { backgroundColor: t.toast, borderRadius: ui.radius }]}>
        <T k="sub" c={t.onToast} style={{ flex: 1, paddingVertical: 12 }}>{toast.text}</T>
        {toast.undo && <Tap style={s.btn} onPress={() => { toast.undo!(); hideToast(); }}><T k="sub" b c={t.toastLink}>取り消す</T></Tap>}
        {toast.entryId && <Tap style={s.btn} onPress={() => { setEditing(toast.entryId!); hideToast(); }}><T k="sub" b c={t.toastLink}>くわしく</T></Tap>}
      </View>
    </Animated.View>
  );
}
const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, alignItems: 'center', pointerEvents: 'box-none' },
  toast: { width: '100%', maxWidth: 560, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 4, minHeight: 52, boxShadow: '0 6px 20px rgba(0,0,0,.25)' },
  btn: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center', borderRadius: 10 },
});
