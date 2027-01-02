import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { isPreview, os } from './env';
import { sampleEntries } from './lib/sample';
import type { Entry } from './types';

// キーは仮の名前のころのまま。変えると、保存済みの記録が読めなくなる
const KEY = isPreview ? `rhythm.preview.${os}.v1` : 'rhythm.v1';
type Saved = { entries: Entry[]; welcomed: boolean; hideColor?: boolean };
export type Notice = { id: number; text: string; undo?: () => void };
type Store = {
  ready: boolean; entries: Entry[]; now: number; welcomed: boolean; setWelcomed: (v: boolean) => void;
  hideColor: boolean; setHideColor: (v: boolean) => void;
  /** 見るための画面に出す姿。色を隠す設定なら色を外す。保存や編集、受診の案内には、元の記録を使う */
  veil: (e: Entry) => Entry;
  /** 新規と変更の両方 */
  save: (e: Entry) => void; remove: (id: string) => void; clear: () => void;
  fresh: string | null; notice: Notice | null; say: (text: string, undo?: () => void) => void; hush: () => void;
  saveFailed: boolean;
};
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export const buzz = (k: 'tick' | 'done') => {
  if (Platform.OS === 'web') return;
  (k === 'tick' ? Haptics.selectionAsync() : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {});
};

/** 床についた手応え。かたい形はコツンと鳴って小さくはね、やわらかい形はぽとりと沈む */
export const land = (shape: number) => {
  if (Platform.OS === 'web') return;
  const S = Haptics.ImpactFeedbackStyle, hit = (s: Haptics.ImpactFeedbackStyle) => Haptics.impactAsync(s).catch(() => {});
  hit(shape <= 2 ? S.Rigid : shape <= 4 ? S.Medium : S.Soft);
  if (shape <= 3) setTimeout(() => hit(S.Light), 130);
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [welcomed, setWelcomed] = useState(isPreview);
  const [hideColor, setHideColor] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [fresh, setFresh] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saveFailed, setFailed] = useState(false);
  const canSave = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) { const s = JSON.parse(raw) as Saved; setEntries(s.entries); setWelcomed(s.welcomed); setHideColor(!!s.hideColor); }
        else if (isPreview) setEntries(sampleEntries(Date.now()));
        canSave.current = true;
      } catch {
        // 読めないときは、元のデータを空で上書きしない
        if (isPreview) setEntries(sampleEntries(Date.now())); else setFailed(true);
      }
      setReady(true);
    })();
  }, []);
  useEffect(() => {
    if (!ready || !canSave.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify({ entries, welcomed, hideColor } satisfies Saved)).then(() => setFailed(false), () => setFailed(!isPreview));
  }, [ready, entries, welcomed, hideColor]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    const s = AppState.addEventListener('change', (v) => v === 'active' && setNow(Date.now()));
    return () => { clearInterval(t); s.remove(); };
  }, []);

  const say = useCallback((text: string, undo?: () => void) => setNotice({ id: Math.random(), text, undo }), []);
  const hush = useCallback(() => setNotice(null), []);
  const veil = useCallback((e: Entry): Entry => (hideColor ? { ...e, color: undefined } : e), [hideColor]);
  const value = useMemo<Store>(() => ({
    ready, entries, now, welcomed, setWelcomed, hideColor, setHideColor, veil, fresh, notice, say, hush, saveFailed,
    save: (e) => {
      const old = entries.find((x) => x.id === e.id);
      setEntries((p) => [...p.filter((x) => x.id !== e.id), e]);
      setNow(Date.now()); setFresh(e.id);
      say(old ? '変更しました' : '記録しました', () => setEntries((p) => [...p.filter((x) => x.id !== e.id), ...(old ? [old] : [])]));
    },
    remove: (id) => {
      const old = entries.find((x) => x.id === id);
      setEntries((p) => p.filter((x) => x.id !== id));
      if (old) say('削除しました', () => setEntries((p) => [...p, old]));
    },
    clear: () => { const all = entries; canSave.current = true; setEntries([]); say('すべて削除しました', () => setEntries((p) => [...all, ...p])); },
  }), [ready, entries, now, welcomed, veil, hideColor, fresh, notice, saveFailed, say, hush]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
