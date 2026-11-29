import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GoalSummary } from '../../components/Goal';
import { MonthTotals, monthKeyOf } from '../../components/Ledger';
import { Summary, useTotals } from '../../components/Summary';
import { useNavScroll, useNavSpace } from '../../components/TabChrome';
import { Card } from '../../components/ui';
import { won } from '../../logic/format';
import { useStore } from '../../store';
import { useTheme } from '../../theme';

export default function Home() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const onScroll = useNavScroll();
  const navSpace = useNavSpace();
  const { now, txs } = useStore();
  const { total, debt } = useTotals();
  const month = monthKeyOf(now);
  const hasTx = txs.some((x) => x.date.startsWith(month));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: inset.top + 12, paddingBottom: navSpace + 16, paddingHorizontal: 16, gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <View style={{ marginHorizontal: 4 }}>
          <Text style={{ color: t.fg, fontSize: 22, fontWeight: '700' }}>홈</Text>
          <Text testID="home-net" style={{ color: t.muted, fontSize: 14, marginTop: 4 }}>순자산 {won(total - debt)}</Text>
        </View>

        {/* 전체 자산 그래프 */}
        <Summary />

        <Pressable testID="home-ledger" onPress={() => router.navigate('/ledger')} accessibilityRole="button">
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.fg, fontSize: 16, fontWeight: '700' }}>{now.getMonth() + 1}월 가계부</Text>
              <Text style={{ color: t.muted, fontSize: 12 }}>자세히 ›</Text>
            </View>
            {hasTx ? <MonthTotals month={month} compact /> : <Text style={{ color: t.muted, fontSize: 13 }}>아직 이번 달 내역이 없어요. 문자를 붙여 넣거나 직접 추가해 보세요.</Text>}
          </Card>
        </Pressable>

        {/* 목표 시뮬레이션 요약 */}
        <GoalSummary />
      </ScrollView>
    </View>
  );
}
