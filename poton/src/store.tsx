import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { isPreview, os } from './env';
import { sampleEntries } from './lib/sample';
import { shapeOf, type Entry, type ShapeId } from './types';

const KEY = isPreview ? `poton.preview.${os}.v1` : 'poton.v1';
type Saved = { entries: Entry[]; haptics: boolean };
export type Toast = { id: number; text: string; entryId?: string; undo?: () => void };

type Store = {
  ready: boolean;
  entries: Entry[];
  haptics: boolean;
  setHaptics: (v: boolean) => void;
  now: number;
  add: (shape: ShapeId, at?: number) => Entry;
  update: (id: string, patch: Partial<Entry>) => void;
  remove: (id: string) => void;
  clear: () => void;
  editing: string | null;
  setEditing: (id: string | null) => void;
  toast: Toast | null;
  showToast: (t: Omit<Toast, 'id'>) => void;
  hideToast: () => void;
  tick: () => void;
  saveFailed: boolean;
};
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [haptics, setHaptics] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [now, setNow] = useState(Date.now);
  const [saveFailed, setSaveFailed] = useState(false);
  const canSave = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) {
          const s = JSON.parse(raw) as Saved;
          setEntries(s.entries);
          setHaptics(s.haptics);
        } else if (isPreview) setEntries(sampleEntries(Date.now()));
        canSave.current = true;
      } catch {
        // 読み込めないときは、元データを空で上書きしない
        if (isPreview) setEntries(sampleEntries(Date.now()));
        else setSaveFailed(true);
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready || !canSave.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify({ entries, haptics } satisfies Saved)).then(
      () => setSaveFailed(false),
      () => setSaveFailed(!isPreview),
    );
  }, [ready, entries, haptics]);

  // 経過時間の表示を、開いている間と復帰時に更新する
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    const s = AppState.addEventListener('change', (v) => v === 'active' && setNow(Date.now()));
    return () => { clearInterval(t); s.remove(); };
  }, []);

  const showToast = useCallback((t: Omit<Toast, 'id'>) => setToast({ ...t, id: Date.now() + Math.random() }), []);
  const hideToast = useCallback(() => setToast(null), []);
  const buzz = useCallback((kind: 'tick' | 'done') => {
    if (!haptics || Platform.OS === 'web') return;
    (kind === 'tick'
      ? Haptics.selectionAsync()
      : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    ).catch(() => {});
  }, [haptics]);

  const value = useMemo<Store>(() => ({
    ready, entries, haptics, setHaptics, now, editing, setEditing, toast, showToast, hideToast, saveFailed,
    tick: () => buzz('tick'),
    add: (shape, at) => {
      const t = Date.now();
      const entry: Entry = { id: `${t}-${Math.random().toString(36).slice(2, 8)}`, at: at ?? t, shape, flags: [] };
      setEntries((p) => [...p, entry]);
      setNow(t);
      buzz('done');
      showToast({
        text: `${shapeOf(shape).name}を記録しました`,
        entryId: entry.id,
        undo: () => setEntries((p) => p.filter((e) => e.id !== entry.id)),
      });
      return entry;
    },
    update: (id, patch) => setEntries((p) => p.map((e) => (e.id === id ? { ...e, ...patch } : e))),
    remove: (id) => {
      const gone = entries.find((e) => e.id === id);
      if (!gone) return;
      setEntries((p) => p.filter((e) => e.id !== id));
      showToast({ text: '記録を削除しました', undo: () => setEntries((p) => [...p, gone]) });
    },
    clear: () => {
      const all = entries;
      canSave.current = true;
      setEntries([]);
      showToast({ text: 'すべての記録を削除しました', undo: () => setEntries((p) => [...all, ...p]) });
    },
  }), [ready, entries, haptics, now, editing, toast, saveFailed, buzz, showToast, hideToast]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
