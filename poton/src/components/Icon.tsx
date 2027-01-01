import Svg, { Path } from 'react-native-svg';

const P = {
  drop: 'M12 3.2c3.4 4.3 6 7.3 6 10.8a6 6 0 0 1-12 0c0-3.5 2.6-6.5 6-10.8Z',
  calendar: 'M4 9.5h16M8 3v4M16 3v4M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
  chart: 'M5 20v-6M12 20V5M19 20v-9',
  gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM8 14.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  alert: 'M12 8v5M12 16.6v.1M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Z',
  share: 'M12 14V3.5M8 7l4-3.8L16 7M6 11H5v9h14v-9h-1',
};
export type IconName = keyof typeof P;
export const Icon = ({ name, color, size = 24, filled }: { name: IconName; color: string; size?: number; filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d={P[name]} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill={filled ? color : 'none'} />
  </Svg>
);
