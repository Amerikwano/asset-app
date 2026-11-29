// 휴대폰용 날짜 선택: 안드로이드는 달력 대화상자, iOS는 작은 날짜 버튼(누르면 달력)
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, Text, View } from 'react-native';
import { fmtD } from '../logic/format';
import { parseDate, toISO, today } from '../logic/schedule';
import { useTheme } from '../theme';
import { useInputStyle } from './ui';

type Props = { value: string; onChange: (iso: string) => void; optional?: boolean; placeholder?: string; testID?: string };

export function DateField({ value, onChange, optional, placeholder = '날짜 선택', testID }: Props) {
  const t = useTheme();
  const s = useInputStyle();
  const d = parseDate(value);

  const clear = optional && d ? (
    <Pressable onPress={() => onChange('')} hitSlop={8} accessibilityLabel="날짜 지우기">
      <Text style={{ color: t.muted, fontSize: 16 }}>✕</Text>
    </Pressable>
  ) : null;

  if (Platform.OS === 'ios' && d) {
    return (
      <View style={[s, { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }]}>
        <DateTimePicker testID={testID} value={d} mode="date" display="compact" locale="ko-KR"
          onValueChange={(_, date) => onChange(toISO(date))} style={{ flex: 1 }} />
        {clear}
      </View>
    );
  }

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: d ?? today(), mode: 'date', onValueChange: (_, date) => onChange(toISO(date)) });
    } else {
      onChange(toISO(today())); // iOS: 처음엔 오늘로 채우고, 그다음부터 달력 버튼
    }
  };

  return (
    <Pressable testID={testID} onPress={open} style={[s, { flexDirection: 'row', alignItems: 'center' }]}>
      <Text style={{ flex: 1, fontSize: 16, color: d ? t.fg : t.muted }}>{d ? fmtD(d) : placeholder}</Text>
      {clear}
    </Pressable>
  );
}
