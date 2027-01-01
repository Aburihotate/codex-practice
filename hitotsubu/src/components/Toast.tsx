import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { useStore } from '../store';
import { round, sp, useInsets, useTheme } from '../theme';
import { T, Tap } from './UI';

export function ToastHost() {
  const t = useTheme();
  const inset = useInsets();
  const { toast, hideToast, setEditing } = useStore();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!toast) return;
    a.setValue(t.reduceMotion ? 1 : 0);
    Animated.spring(a, { toValue: 1, speed: 14, bounciness: 6, useNativeDriver: false }).start();
    AccessibilityInfo.announceForAccessibility?.(toast.text);
    const id = setTimeout(hideToast, 8000);
    return () => clearTimeout(id);
  }, [toast, a, hideToast, t.reduceMotion]);
  if (!toast) return null;
  return (
    <Animated.View accessibilityLiveRegion="polite" style={[s.wrap, { bottom: inset.bottom + sp.m, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
      <View style={[s.toast, { backgroundColor: t.dark ? t.card : t.paper, borderRadius: round.button }]}>
        <T style={{ flex: 1, fontSize: 15, lineHeight: 22, paddingVertical: 12 }}>{toast.text}</T>
        {toast.undo && <Tap style={s.btn} onPress={() => { toast.undo!(); hideToast(); }}><T b c={t.link} style={{ fontSize: 15 }}>取り消す</T></Tap>}
        {toast.entryId && <Tap style={s.btn} onPress={() => { setEditing(toast.entryId!); hideToast(); }}><T b c={t.link} style={{ fontSize: 15 }}>くわしく</T></Tap>}
      </View>
    </Animated.View>
  );
}
const s = StyleSheet.create({
  wrap: { position: 'absolute', left: sp.l, right: sp.l, alignItems: 'center', pointerEvents: 'box-none' },
  toast: { width: '100%', maxWidth: 472, flexDirection: 'row', alignItems: 'center', paddingLeft: sp.m, paddingRight: sp.xs, minHeight: 64, boxShadow: '0 10px 30px rgba(44,32,51,.22)' },
  btn: { minHeight: 48, paddingHorizontal: 9, justifyContent: 'center', borderRadius: 16 },
});
