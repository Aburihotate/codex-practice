import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useTheme } from '../theme';
import type { IconProps } from './icons';
const S: Record<IconProps['name'], SymbolViewProps['name']> = {
  summary: 'chart.bar.fill', calendar: 'calendar', plus: 'plus', close: 'xmark', check: 'checkmark', right: 'chevron.right', left: 'chevron.left', more: 'ellipsis',
  clock: 'clock', interval: 'arrow.left.and.right', trend: 'chart.line.uptrend.xyaxis', share: 'square.and.arrow.up', alert: 'exclamationmark.circle', lock: 'lock.fill', edit: 'pencil',
};
/** iOSではSF Symbolsを使う */
export const Icon = ({ name, color, size = 22, bold, text }: IconProps) => { const k = Math.min(useTheme().text, 2); return <SymbolView name={S[name]} tintColor={color} size={text ? size * k : size} weight={bold ? 'semibold' : 'medium'} />; };
