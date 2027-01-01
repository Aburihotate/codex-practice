import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, View } from 'react-native';
import { fmtDay, fmtTime } from '../lib/date';
import { useTheme } from '../theme';
import { T, Tap } from './UI';

/** 各OSの標準の日付・時刻ピッカーを使う */
export function TimeField({ value, onChange }: { value: number; onChange: (t: number) => void }) {
  const t = useTheme();
  const date = new Date(value);
  const set = (d?: Date) => d && onChange(Math.min(d.getTime(), Date.now()));

  if (Platform.OS === 'ios')
    return (
      <DateTimePicker
        value={date} mode="datetime" display="compact" locale="ja-JP" maximumDate={new Date()}
        themeVariant={t.dark ? 'dark' : 'light'} accentColor={t.link} onChange={(_, d) => set(d)}
        accessibilityLabel="日時"
      />
    );
  const open = (mode: 'date' | 'time') =>
    DateTimePickerAndroid.open({
      value: date, mode, is24Hour: true, maximumDate: mode === 'date' ? new Date() : undefined,
      onChange: (e, d) => e.type === 'set' && set(d),
    });
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {(['date', 'time'] as const).map((m) => (
        <Tap key={m} onPress={() => open(m)} accessibilityLabel={`${m === 'date' ? '日付' : '時刻'}を変更`} style={{ backgroundColor: t.fill, borderRadius: 10, minHeight: 44, paddingHorizontal: 12, justifyContent: 'center', overflow: 'hidden' }}>
          <T k="sub" c={t.ink}>{m === 'date' ? fmtDay(value) : fmtTime(value)}</T>
        </Tap>
      ))}
    </View>
  );
}
