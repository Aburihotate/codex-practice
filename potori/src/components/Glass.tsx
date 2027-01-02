import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Platform, View, type ViewProps, type ViewStyle } from 'react-native';
import { os } from '../env';
import { useTheme } from '../theme';

const native = Platform.OS === 'ios' && isLiquidGlassAvailable();
/** 操作の層だけに使うガラス。iOS 26以降は本物のLiquid Glass、ほかは近い見えに落とす */
export function Glass({ style, tint, children, ...p }: ViewProps & { tint?: string }) {
  const t = useTheme();
  // 「透明度を下げる」では、透けない面にする
  if (t.solid) return <View {...p} style={[{ backgroundColor: tint ?? (t.dark ? '#2C2C2E' : '#FFFFFF'), boxShadow: '0 3px 12px rgba(0,0,0,.18)' }, style]}>{children}</View>;
  if (native) return <GlassView {...p} isInteractive tintColor={tint} colorScheme={t.dark ? 'dark' : 'light'} style={style}>{children}</GlassView>;
  const web = Platform.OS === 'web' && os === 'ios';
  const look: ViewStyle = web
    ? ({
        backgroundColor: tint ? tint + 'E6' : t.glass, backdropFilter: 'blur(18px) saturate(190%)', WebkitBackdropFilter: 'blur(18px) saturate(190%)',
        boxShadow: `0 8px 28px rgba(0,0,0,${t.dark ? 0.5 : 0.13}), 0 1px 3px rgba(0,0,0,.07), inset 1px 1px 1px rgba(255,255,255,${t.dark ? 0.22 : 0.95}), inset -1px -1px 1px rgba(255,255,255,${t.dark ? 0.1 : 0.55})`,
      } as unknown as ViewStyle)
    : { backgroundColor: tint ?? (t.dark ? '#2C2C2E' : '#FFFFFF'), boxShadow: '0 3px 12px rgba(0,0,0,.18)' };
  return <View {...p} style={[look, style]}>{children}</View>;
}
