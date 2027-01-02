import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme';
import type { IconProps } from './icons';
const P: Record<IconProps['name'], [string, boolean?]> = {
  summary: ['M5 14v4M9.7 9v9M14.3 12v6M19 5.5V18'],
  calendar: ['M4 9.5h16M8 3.5v3M16 3.5v3M6.5 5h11A2.5 2.5 0 0 1 20 7.5v10a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-10A2.5 2.5 0 0 1 6.5 5Z'],
  plus: ['M12 5v14M5 12h14'], close: ['M6.5 6.5l11 11M17.5 6.5l-11 11'], check: ['M5 12.8l4.6 4.7L19 7'],
  right: ['M9.5 5.5L16 12l-6.5 6.5'], left: ['M14.5 5.5L8 12l6.5 6.5'],
  more: ['M5.5 12h.01M12 12h.01M18.5 12h.01', true],
  clock: ['M12 7v5.2l3.4 2M12 3.8a8.2 8.2 0 1 1 0 16.4 8.2 8.2 0 0 1 0-16.4Z'],
  interval: ['M4 7v10M20 7v10M7 12h10M9.5 9.5L7 12l2.5 2.5M14.5 9.5L17 12l-2.5 2.5'],
  trend: ['M4 16l5-5 4 3.5L20 7M15 7h5v5'],
  share: ['M12 14V4M8.4 7.3L12 3.8l3.6 3.5M7.5 10.5H6v9h12v-9h-1.5'],
  alert: ['M12 8v5M12 16.3v.1M12 3.8a8.2 8.2 0 1 1 0 16.4 8.2 8.2 0 0 1 0-16.4Z'],
  edit: ['M5 19l.8-3.6L16.4 4.8a1.9 1.9 0 0 1 2.8 2.8L8.6 18.2 5 19ZM14.4 6.8l2.8 2.8'],
  lock: ['M7.5 11V8a4.5 4.5 0 0 1 9 0v3M7 11h10a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 17 20H7a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 7 11Z'],
};
/** Androidとプレビュー用の線画 */
export const Icon = ({ name, color, size: base = 22, bold, text }: IconProps) => {
  const k = Math.min(useTheme().text, 2), size = text ? base * k : base;
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={P[name][0]} stroke={color} strokeWidth={P[name][1] ? 3.4 : bold ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>;
};
