import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GoalChart, reachText, useLedgerGuess, useSimulation } from '../../components/Goal';
import { useNavScroll, useNavSpace } from '../../components/TabChrome';
import { Card, Field, Input, MoneyInput, Row } from '../../components/ui';
import { CATS, type CatKey } from '../../data/categories';
import { won, short } from '../../logic/format';
import { DEFAULT_RATES, durationText, simulate, type Goal } from '../../logic/goal';
import { useStore } from '../../store';
import { useTheme } from '../../theme';

/** 수익률 입력: 친 글자를 그대로 보여 줘서 '1.' 같은 중간 상태도 입력 가능 (0~30%) */
function RateInput({ value, onChange, testID }: { value: number; onChange: (v: number) => void; testID?: string }) {
  const [text, setText] = useState(String(value));
  return (
    <Input testID={testID} keyboardType="decimal-pad" inputMode="decimal" value={text}
      onChangeText={(s) => {
        let x = s.replace(/[^0-9.]/g, '');
        const dot = x.indexOf('.');
        if (dot >= 0) x = x.slice(0, dot + 1) + x.slice(dot + 1).replace(/\./g, '').slice(0, 2);
        const v = parseFloat(x);
        if (!isNaN(v) && v > 30) x = '30';
        setText(x);
        onChange(isNaN(v) ? 0 : Math.min(v, 30));
      }}
      onBlur={() => setText(String(value))} />
  );
}

const EMPTY: Goal = { name: '', amount: 0, salary: null, spend: null, rates: DEFAULT_RATES };

export default function GoalsScreen() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const onScroll = useNavScroll();
  const navSpace = useNavSpace();
  const { goal, saveGoal, assets, loans, now } = useStore();
  const guess = useLedgerGuess();
  const g = goal ?? EMPTY;
  const set = (p: Partial<Goal>) => saveGoal({ ...g, ...p });
  const r = useSimulation(goal);
  const [showRates, setShowRates] = useState(false);

  // 매달 더 모으면 얼마나 빨라지는지
  const what = (extra: number) => {
    if (!r?.months || !goal) return null;
    const base = goal.salary != null && goal.spend != null ? goal : { ...goal, salary: r.monthlySave + (goal.spend ?? 0), spend: goal.spend ?? 0 };
    const x = simulate({ goal: { ...base, salary: (base.salary ?? 0) + extra }, assets, loans, now });
    return x.months != null ? r.months - x.months : null;
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: inset.top + 12, paddingBottom: navSpace + 16, paddingHorizontal: 16, gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <Text style={{ color: t.fg, fontSize: 22, fontWeight: '700', marginHorizontal: 4 }}>목표</Text>

        <Card style={{ gap: 12 }}>
          <Row>
            <Field label="목표 이름"><Input testID="goal-name" value={g.name} onChangeText={(name) => set({ name })} placeholder="예: 내 집 마련" /></Field>
            <Field label="목표 금액(원)"><MoneyInput testID="goal-amount" value={g.amount || null} onChange={(n) => set({ amount: n ?? 0 })} placeholder="300,000,000" /></Field>
          </Row>
          <Row>
            <Field label="월 실수령액(원)">
              <MoneyInput testID="goal-salary" value={g.salary} onChange={(salary) => set({ salary })} placeholder={guess.salary ? guess.salary.toLocaleString('ko-KR') : '선택'} />
            </Field>
            <Field label="한 달 생활비(원)">
              <MoneyInput testID="goal-spend" value={g.spend} onChange={(spend) => set({ spend })} placeholder={guess.spend ? guess.spend.toLocaleString('ko-KR') : '선택'} />
            </Field>
          </Row>
          {(guess.salary || guess.spend) && (g.salary == null || g.spend == null) ? (
            <Pressable testID="goal-from-ledger" onPress={() => set({ salary: g.salary ?? guess.salary, spend: g.spend ?? guess.spend })}
              style={{ backgroundColor: t.bg, borderRadius: 10, padding: 10 }}>
              <Text style={{ color: t.fg, fontSize: 13 }}>
                가계부에서 가져오기: {guess.salary ? `월급 ${won(guess.salary)}` : ''}{guess.salary && guess.spend ? ', ' : ''}{guess.spend ? `생활비 ${won(guess.spend)} (최근 ${guess.spendMonths}달 평균)` : ''}
              </Text>
            </Pressable>
          ) : null}
          {(g.salary == null) !== (g.spend == null) ? (
            <Text testID="goal-hint" style={{ color: t.warn, fontSize: 12 }}>월급과 생활비를 둘 다 넣어야 계산에 반영돼요. 지금은 매달 자동 납입만 계산해요.</Text>
          ) : g.salary != null && g.spend != null && g.spend >= g.salary ? (
            <Text testID="goal-hint" style={{ color: t.warn, fontSize: 12 }}>생활비가 월급과 같거나 많아서 매달 모을 돈이 없어요.</Text>
          ) : null}
          <Text style={{ color: t.muted, fontSize: 12, lineHeight: 17 }}>
            월급과 생활비를 넣으면 (월급 − 생활비 − 대출 상환)을 매달 모은다고 계산해요. 비워 두면 지금 매달 납입하는 적금·연금만 모은다고 봐요.
          </Text>
          <Pressable onPress={() => setShowRates((x) => !x)} testID="goal-rates-toggle">
            <Text style={{ color: t.muted, fontSize: 13 }}>기대 수익률 {showRates ? '접기 ▲' : `현금 ${g.rates.cash}% · 연금 ${g.rates.pension}% · 주식 ${g.rates.stock}% ▼`}</Text>
          </Pressable>
          {showRates && assets.length === 0 && (
            <Text testID="rate-hint" style={{ color: t.warn, fontSize: 12 }}>아직 등록한 자산이 없어서 수익률이 결과에 반영되지 않아요. 자산 탭에서 먼저 넣어 주세요.</Text>
          )}
          {showRates && (
            <Row>
              {CATS.map((c) => (
                <Field key={c.key} label={`${c.name} (연 %)`}>
                  <RateInput testID={`rate-${c.key}`} value={g.rates[c.key] ?? 0} onChange={(v) => set({ rates: { ...g.rates, [c.key as CatKey]: v } })} />
                </Field>
              ))}
            </Row>
          )}
        </Card>

        {!r ? (
          <Card><Text style={{ color: t.muted, textAlign: 'center', paddingVertical: 8 }}>목표 금액을 넣으면 언제 모이는지 보여 드려요</Text></Card>
        ) : (
          <Card style={{ gap: 14 }} testID="goal-result">
            <View>
              <Text style={{ color: t.muted, fontSize: 13 }}>{g.name || '목표'} {short(g.amount)}은</Text>
              <Text testID="goal-reach" style={{ color: t.fg, fontSize: 26, fontWeight: '800', marginTop: 2 }}>{reachText(r)}{r.months ? '에 모여요' : ''}</Text>
              {r.months ? <Text style={{ color: t.muted, fontSize: 14, marginTop: 2 }}>지금부터 {durationText(r.months)}</Text> : null}
            </View>
            <GoalChart result={r} goal={g.amount} />
            <View style={{ gap: 8 }}>
              {([
                ['지금 순자산 (자산 − 대출)', won(r.start)],
                ['매달 모으는 돈', won(r.monthlySave)],
                ...(r.recurring ? [['  그중 매달 자동 납입(적금·연금)', won(Math.min(r.recurring, r.monthlySave))]] : []),
                ...(r.loanPay ? [['대출 상환 (모으는 돈에서 뺌)', won(r.loanPay)]] : []),
                ...(r.coverPay ? [['보장형 보험료 (모으는 돈에서 뺌)', won(r.coverPay)]] : []),
              ] as [string, string][]).map(([k, v]) => (
                <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: t.muted, fontSize: 13 }}>{k}</Text>
                  <Text style={{ color: t.fg, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{v}</Text>
                </View>
              ))}
            </View>
            {g.salary != null && g.spend != null && r.recurring > r.monthlySave ? (
              <Text testID="goal-warn" style={{ color: t.warn, fontSize: 12, lineHeight: 17 }}>
                매달 자동 납입({won(r.recurring)})이 모을 수 있는 돈({won(r.monthlySave)})보다 많아요. 월급·생활비를 다시 확인해 주세요.
              </Text>
            ) : null}
            {r.months ? (
              <View style={{ backgroundColor: t.bg, borderRadius: 12, padding: 12, gap: 6 }}>
                <Text style={{ color: t.fg, fontSize: 13, fontWeight: '700' }}>매달 더 모으면</Text>
                {[100_000, 300_000, 500_000].map((e) => {
                  const saved = what(e);
                  return (
                    <View key={e} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: t.muted, fontSize: 13 }}>+{(e / 10000).toLocaleString('ko-KR')}만원</Text>
                      <Text style={{ color: t.ok, fontSize: 13, fontWeight: '600' }}>{saved ? `${durationText(saved)} 빨라져요` : '거의 같아요'}</Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
            <Text style={{ color: t.muted, fontSize: 11, lineHeight: 16 }}>
              기대 수익률은 매년 같다고 가정한 계산이에요. 세금·물가·수수료는 넣지 않았어요.
            </Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}
