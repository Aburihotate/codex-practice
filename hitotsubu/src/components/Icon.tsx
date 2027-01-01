import Svg, { Path } from 'react-native-svg';
const P = {
  settings: 'M4 8h16M4 16h16M9 5.8v4.4M15 13.8v4.4',
  left: 'M14.5 5.5L8 12l6.5 6.5', right: 'M9.5 5.5L16 12l-6.5 6.5', back: 'M20 12H5M11 5.5L4.5 12l6.5 6.5',
  check: 'M5.5 12.5l4 4L18.5 8', plus: 'M12 5.5v13M5.5 12h13',
  alert: 'M12 8v5M12 16.4v.1M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Z',
  share: 'M12 14V4M8.2 7.4L12 3.8l3.8 3.6M7 11H5.5v8.5h13V11H17',
};
export type IconName = keyof typeof P;
export const Icon = ({ name, color, size = 24 }: { name: IconName; color: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={P[name]} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
);
