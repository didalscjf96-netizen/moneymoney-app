import { Platform, type TextStyle } from 'react-native';

export const C = {
  bg: '#FFFFFF',
  bg2: '#F4F5F7',
  pressed: '#E9EBEF',
  text: '#191F28',
  sub: '#4E5968',
  muted: '#8B95A1',
  faint: '#B0B8C1',
  line: '#E5E8EB',
  line2: '#F2F4F6',
  blue: '#3182F6',
  blueSoft: '#E8F3FF',
  up: '#F04452',
  upSoft: '#FDECEE',
  down: '#3182F6',
  downSoft: '#E8F3FF',
  white: '#FFFFFF',
} as const;

export const num: TextStyle = { fontVariant: ['tabular-nums'] };
export const isIOS = Platform.OS === 'ios';
export const upDown = (v: number | null | undefined) => (v == null || !isFinite(v) || v === 0 ? C.sub : v > 0 ? C.up : C.down);
