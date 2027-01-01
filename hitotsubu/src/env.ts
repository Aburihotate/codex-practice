import { Platform } from 'react-native';

/**
 * Webプレビュー用の切り替え。#preview=1&os=ios|android&theme=light|dark&frame=1
 * 実機では常に preview=false、os は実際のOSになる。
 */
const q = Platform.OS === 'web' && typeof location !== 'undefined' ? new URLSearchParams(location.hash.slice(1)) : null;

export const isPreview = q?.get('preview') === '1';
export const inFrame = q?.get('frame') === '1';
export const os: 'ios' | 'android' = q
  ? q.get('os') === 'android' ? 'android' : 'ios'
  : Platform.OS === 'android' ? 'android' : 'ios';
export const initialTheme = q?.get('theme') as 'light' | 'dark' | null | undefined;
