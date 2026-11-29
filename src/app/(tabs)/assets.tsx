import { useState } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AssetForm, LoanForm } from '../../components/Forms';
import { AssetGroups, LoanList, MonthlyCard } from '../../components/Lists';
import { Summary } from '../../components/Summary';
import { Card } from '../../components/ui';
import { useNavHidden, useNavScroll, useNavSpace } from '../../components/TabChrome';
import type { SubKey } from '../../data/categories';
import type { Asset, Loan } from '../../logic/schedule';
import { useStore } from '../../store';
import { useTheme } from '../../theme';

function SectionHead({ title, count, onAdd, testID }: { title: string; count?: number; onAdd?: () => void; testID?: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: 4 }}>
      <Text style={{ color: t.fg, fontSize: 19, fontWeight: '700' }}>
        {title}{count ? <Text style={{ color: t.muted, fontWeight: '500', fontSize: 16 }}>  {count}개</Text> : null}
      </Text>
      {onAdd && (
        <Pressable testID={testID} onPress={onAdd} hitSlop={8} accessibilityRole="button"
          style={{ backgroundColor: t.card, borderRadius: 99, paddingVertical: 8, paddingHorizontal: 14 }}>
          <Text style={{ color: t.fg, fontSize: 14, fontWeight: '600' }}>+ 추가</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function AssetsScreen() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const { ready, assets, loans, fillSample, hasSample, clearSample } = useStore();
  const onScroll = useNavScroll();
  const navSpace = useNavSpace();
  const navHidden = useNavHidden();
  const [assetForm, setAssetForm] = useState<{ open: boolean; editing: Asset | null; sub?: SubKey; name?: string }>({ open: false, editing: null });
  const [loanForm, setLoanForm] = useState<{ open: boolean; editing: Loan | null; name?: string }>({ open: false, editing: null });

  if (!ready) return <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center' }}><ActivityIndicator /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: inset.top + 12, paddingBottom: navSpace + 64, paddingHorizontal: 16, gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <Text style={{ color: t.fg, fontSize: 22, fontWeight: '700', marginHorizontal: 4 }}>자산</Text>
        {hasSample && (
          <View style={{ backgroundColor: t.card, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, borderLeftWidth: 4, borderLeftColor: t.warn }}>
            <Text style={{ flex: 1, color: t.fg, fontSize: 13, lineHeight: 18 }}>예시 데이터가 들어 있어요. 내 자산을 넣기 전에 지워 주세요.</Text>
            <Pressable testID="clear-sample" onPress={clearSample} style={{ backgroundColor: t.accent, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 14 }}>
              <Text style={{ color: t.accentFg, fontWeight: '700', fontSize: 13 }}>예시 지우기</Text>
            </Pressable>
          </View>
        )}
        <Summary />

        {assets.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 10 }}>
            <Text style={{ color: t.fg, fontSize: 16, fontWeight: '600' }}>아직 등록한 자산이 없어요</Text>
            <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>통장, 적금, 연금, 주식 계좌를 추가해 보세요.{'\n'}매달 넣는 돈은 한 번 설정하면 그날마다 자동으로 반영돼요.</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <Pressable testID="empty-add" onPress={() => setAssetForm({ open: true, editing: null })} style={{ backgroundColor: t.accent, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16 }}>
                <Text style={{ color: t.accentFg, fontWeight: '700' }}>자산 추가</Text>
              </Pressable>
              <Pressable testID="fill-sample" onPress={fillSample} style={{ backgroundColor: t.bg, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16 }}>
                <Text style={{ color: t.fg }}>예시로 채워 보기</Text>
              </Pressable>
            </View>
          </Card>
        ) : null}
        {assets.length + loans.length > 0 && <MonthlyCard />}

        <SectionHead title="자산 목록" count={assets.length} />
        <AssetGroups onEdit={(a) => setAssetForm({ open: true, editing: a })} />

        <SectionHead title="대출" count={loans.length} />
        <LoanList onEdit={(l) => setLoanForm({ open: true, editing: l })} />

        <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center', lineHeight: 18 }}>
          매달 납입·상환은 설정한 날짜가 지나면 자동으로 반영돼요.{'\n'}이자는 포함하지 않아요. 항목을 누르면 수정·삭제할 수 있어요.
        </Text>
      </ScrollView>

      {/* 어디까지 스크롤해도 바로 누를 수 있는 자산 추가 버튼 */}
      {(
        // 메뉴가 숨을 때 같이 숨어서 목록 금액을 가리지 않음
        <Animated.View pointerEvents="box-none" style={{ position: 'absolute', right: 16, bottom: navSpace,
          opacity: navHidden.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ translateY: navHidden.interpolate({ inputRange: [0, 1], outputRange: [0, navSpace + 40] }) }] }}>
        <Pressable testID="fab-add" onPress={() => setAssetForm({ open: true, editing: null })} accessibilityRole="button" accessibilityLabel="자산·보험·대출 추가"
          style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, backgroundColor: t.accent,
            alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1,
            shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 5 })}>
          <Text style={{ color: t.accentFg, fontSize: 30, lineHeight: 32, fontWeight: '500' }}>+</Text>
        </Pressable>
        </Animated.View>
      )}

      {/* 하단 + 버튼 하나로 자산·보험·대출 모두 등록: 분류에서 대출을 고르면 대출 입력으로 바뀜 */}
      <AssetForm visible={assetForm.open} editing={assetForm.editing} initialSub={assetForm.sub} initialName={assetForm.name} onClose={() => setAssetForm({ open: false, editing: null })}
        onSwitchToLoan={(name) => { setAssetForm({ open: false, editing: null }); setLoanForm({ open: true, editing: null, name }); }} />
      <LoanForm visible={loanForm.open} editing={loanForm.editing} initialName={loanForm.name} onClose={() => setLoanForm({ open: false, editing: null })}
        onSwitchToAsset={(sub, name) => { setLoanForm({ open: false, editing: null }); setAssetForm({ open: true, editing: null, sub, name }); }} />
    </View>
  );
}
