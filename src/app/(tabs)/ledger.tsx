import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AutoGuide, MonthTotals, SmsImport, TxForm, TxList, monthKeyOf, useMonthSummary } from '../../components/Ledger';
import { useNavScroll, useNavSpace } from '../../components/TabChrome';
import { Card } from '../../components/ui';
import type { Tx } from '../../logic/sms';
import { useStore } from '../../store';
import { useTheme } from '../../theme';

const shift = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number);
  return monthKeyOf(new Date(y, m - 1 + n, 1));
};

export default function LedgerScreen() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const onScroll = useNavScroll();
  const navSpace = useNavSpace();
  const { now } = useStore();
  const params = useLocalSearchParams<{ added?: string; month?: string }>();
  const [month, setMonth] = useState(monthKeyOf(now));
  const [form, setForm] = useState<{ open: boolean; editing: Tx | null }>({ open: false, editing: null });
  const [smsOpen, setSmsOpen] = useState(false);
  const [clipText, setClipText] = useState('');
  const [notice, setNotice] = useState('');
  const { list } = useMonthSummary(month);

  // 문자 자동 연결로 들어왔을 때 결과 안내
  useEffect(() => {
    if (params.month) setMonth(params.month);
    if (params.added != null) router.setParams({ added: undefined, month: undefined });
    if (params.added != null) setNotice(+params.added > 0 ? `문자에서 ${params.added}건을 추가했어요` : +params.added < 0 ? '결제·입금 문자가 아니라서 추가하지 않았어요' : '이미 추가된 문자예요');
  }, [params.added, params.month]);

  const [y, m] = month.split('-').map(Number);
  const isNow = month === monthKeyOf(now);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: inset.top + 12, paddingBottom: navSpace + 16, paddingHorizontal: 16, gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 4 }}>
          <Text style={{ color: t.fg, fontSize: 22, fontWeight: '700' }}>가계부</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Pressable testID="prev-month" onPress={() => setMonth(shift(month, -1))} hitSlop={8} style={{ padding: 8 }}><Text style={{ color: t.fg, fontSize: 18 }}>‹</Text></Pressable>
            <Text testID="month" style={{ color: t.fg, fontSize: 16, fontWeight: '600', minWidth: 92, textAlign: 'center' }}>{y}년 {m}월</Text>
            <Pressable testID="next-month" onPress={() => !isNow && setMonth(shift(month, 1))} hitSlop={8} style={{ padding: 8, opacity: isNow ? 0.3 : 1 }}><Text style={{ color: t.fg, fontSize: 18 }}>›</Text></Pressable>
          </View>
        </View>

        {notice ? (
          <Pressable onPress={() => setNotice('')} style={{ backgroundColor: t.card, borderRadius: 12, padding: 12, borderLeftWidth: 4, borderLeftColor: t.ok }}>
            <Text testID="notice" style={{ color: t.fg, fontSize: 14 }}>{notice}</Text>
          </Pressable>
        ) : null}

        <Card><MonthTotals month={month} /></Card>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable testID="add-tx" onPress={() => setForm({ open: true, editing: null })}
            style={{ flex: 1, backgroundColor: t.accent, borderRadius: 12, paddingVertical: 13, alignItems: 'center' }}>
            <Text style={{ color: t.accentFg, fontWeight: '700' }}>+ 직접 추가</Text>
          </Pressable>
          <Pressable testID="open-sms" onPress={async () => {
              // 카드 문자를 복사해 두었으면 바로 채워서 연다 (아이폰은 '붙여넣기' 허용 말풍선이 뜰 수 있음)
              let clip = '';
              try { clip = await Clipboard.getStringAsync(); } catch { clip = ''; }
              setClipText(/승인|입금|출금|결제|보냈어요/.test(clip) ? clip : '');
              setSmsOpen(true);
            }}
            style={{ flex: 1, backgroundColor: t.card, borderRadius: 12, paddingVertical: 13, alignItems: 'center' }}>
            <Text style={{ color: t.fg, fontWeight: '700' }}>복사한 문자 추가</Text>
          </Pressable>
        </View>

        <TxList list={list} onEdit={(x) => setForm({ open: true, editing: x })} />
        <AutoGuide />
      </ScrollView>

      <TxForm visible={form.open} editing={form.editing} month={month} onClose={() => setForm({ open: false, editing: null })}
        onSaved={(d) => setMonth(d.slice(0, 7))} />
      <SmsImport visible={smsOpen} initialText={clipText} onClose={() => setSmsOpen(false)}
        onDone={(n, mo) => { setNotice(n ? `문자에서 ${n}건을 추가했어요` : '이미 추가된 문자예요'); if (mo) setMonth(mo); }} />
    </View>
  );
}
