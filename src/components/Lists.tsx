import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CATS, SUB_NAME } from '../data/categories';
import { man, won, ym } from '../logic/format';
import { balanceOf, isCover, loanInfo, parseDate, recInfo, type Asset, type Loan } from '../logic/schedule';
import { useStore } from '../store';
import { holdingsCost } from '../logic/stocks';
import { useTheme } from '../theme';
import { Card, Chevron, Logo } from './ui';

/** 진행 막대 + 오른쪽에 'N/M회' */
function Bar({ ratio, color, label }: { ratio: number; color: string; label?: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
      <View style={{ flex: 1, height: 4, backgroundColor: t.track, borderRadius: 4, overflow: 'hidden' }}>
        <View style={{ height: 4, width: `${Math.max(0, Math.min(100, ratio * 100))}%`, backgroundColor: color }} />
      </View>
      {label ? <Text style={{ fontSize: 11, color: t.muted, fontVariant: ['tabular-nums'] }}>{label}</Text> : null}
    </View>
  );
}

function ItemRow({ inst, name, meta, value, sub, bar, onPress, last, testID }: {
  inst: string; name: string; meta: string; value: string; sub?: string; bar?: React.ReactNode; onPress: () => void; last?: boolean; testID?: string;
}) {
  const t = useTheme();
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 20,
        borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
      <Logo inst={inst} />
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Text numberOfLines={1} style={{ color: t.fg, fontSize: 15, fontWeight: '500' }}>{name}</Text>
        <Text numberOfLines={2} style={{ color: t.muted, fontSize: 12 }}>{meta}</Text>
        {bar}
      </View>
      <View style={{ alignItems: 'flex-end', flexShrink: 1, maxWidth: '48%' }}>
        <Text style={{ color: t.fg, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{value}</Text>
        {sub ? <Text numberOfLines={2} style={{ color: t.muted, fontSize: 11, marginTop: 2, textAlign: 'right' }}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

export function AssetGroups({ onEdit }: { onEdit: (a: Asset) => void }) {
  const t = useTheme();
  const { assets, now } = useStore();
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  return (
    <View style={{ gap: 18 }}>
      {CATS.map((c) => {
        const inCat = assets.filter((a) => c.subs.some((s) => s.key === a.sub));
        if (!inCat.length) return null;
        const sum = inCat.reduce((tt, a) => tt + balanceOf(a, now), 0);
        const isClosed = !!closed[c.key];
        return (
          <View key={c.key} testID={`group-${c.key}`}>
            <Pressable onPress={() => setClosed((p) => ({ ...p, [c.key]: !p[c.key] }))} accessibilityRole="button" accessibilityState={{ expanded: !isClosed }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 4 }}>
              <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: t.chart[c.key] }} />
              <Text style={{ flex: 1, color: t.fg, fontSize: 16, fontWeight: '700' }}>{c.name}</Text>
              <Text style={{ color: t.fg, fontSize: 14, fontVariant: ['tabular-nums'] }}>{won(sum)}</Text>
              <Chevron open={!isClosed} color={t.muted} />
            </Pressable>
            {!isClosed && (
              <Card style={{ padding: 0, marginTop: 6 }}>
                {c.subs.map((s) => {
                  const rows = inCat.filter((a) => a.sub === s.key).sort((x, y) => balanceOf(y, now) - balanceOf(x, now));
                  if (!rows.length) return null;
                  return (
                    <View key={s.key}>
                      <Text style={{ color: t.muted, fontSize: 12, paddingTop: 12, paddingHorizontal: 20 }}>{s.name}</Text>
                      {rows.map((a, i) => <AssetRow key={a.id} a={a} last={i === rows.length - 1} onPress={() => onEdit(a)} />)}
                    </View>
                  );
                })}
              </Card>
            )}
          </View>
        );
      })}
    </View>
  );
}

function AssetRow({ a, last, onPress }: { a: Asset; last: boolean; onPress: () => void }) {
  const t = useTheme();
  const { now } = useStore();
  if (a.holdings?.length) {
    const cost = holdingsCost(a.holdings);
    const p = cost ? ((a.amt - (a.cash ?? 0) - cost) / cost) * 100 : 0;
    const first = a.holdings[0].name;
    return <ItemRow testID={`asset-${a.id}`} inst={a.inst} name={a.name} meta={`${SUB_NAME[a.sub]} · ${first}${a.holdings.length > 1 ? ` 외 ${a.holdings.length - 1}개` : ''}`}
      value={won(a.amt)} sub={`${p >= 0 ? '+' : ''}${p.toFixed(1)}%`} onPress={onPress} last={last} />;
  }
  if (a.kind !== 'rec') return <ItemRow testID={`asset-${a.id}`} inst={a.inst} name={a.name} meta={SUB_NAME[a.sub]} value={won(a.amt)} onPress={onPress} last={last} />;
  const i = recInfo(a, now);
  if (isCover(a)) {
    // 보장형: 자산이 아니라 매달 나가는 돈
    const end = parseDate(a.end);
    return <ItemRow testID={`asset-${a.id}`} inst={a.inst} name={a.name} meta={`보장형 · 매달 ${a.day}일 · ${i.paid}회 납부`}
      value={`−${won(a.monthly ?? 0)}/월`} sub={i.ended ? '납입 끝' : end ? `납입 만료 ${ym(end)}` : '자산에 넣지 않음'} onPress={onPress} last={last} />;
  }
  const meta = `월 ${man(a.monthly ?? 0)} · 매달 ${a.day}일` + (a.sub === 'ins_save' ? ` · 환급 ${a.refund ?? 100}%` : '') + (i.totalN ? '' : ` · ${i.paid}회째`);
  const end = parseDate(a.end);
  const sub = i.ended ? '만기 지남' : end ? `만기 ${ym(end)} · D-${i.dday}` : '만기 없음';
  return (
    <ItemRow testID={`asset-${a.id}`} inst={a.inst} name={a.name} meta={meta} value={won(balanceOf(a, now))} sub={sub} onPress={onPress} last={last}
      bar={i.totalN ? <Bar ratio={i.paid / i.totalN} color={t.chart.pension} label={`${i.paid}/${i.totalN}회`} /> : undefined} />
  );
}

export function LoanList({ onEdit }: { onEdit: (l: Loan) => void }) {
  const t = useTheme();
  const { loans, now } = useStore();
  if (!loans.length) return <Card><Text style={{ color: t.muted, textAlign: 'center', paddingVertical: 8 }}>등록한 대출이 없어요</Text></Card>;
  return (
    <Card style={{ padding: 0 }}>
      {loans.map((l, idx) => {
        const i = loanInfo(l, now);
        const end = parseDate(l.end);
        const meta = l.monthly ? `월 ${man(l.monthly)} · 매달 ${l.day}일 상환` : end ? '만기 일시상환' : '상환 방식·만기 미정';
        const sub = i.done ? '상환 완료' : i.lumpAtEnd && end ? `만기 ${ym(end)} · ${man(i.lumpAtEnd)} 일시상환`
          : i.finish ? `완료 예정 ${ym(i.finish)}` : end ? `만기 ${ym(end)}` : undefined;
        return (
          <ItemRow key={l.id} testID={`loan-${l.id}`} inst={l.inst} name={l.name} meta={meta} value={won(i.balance)} sub={sub}
            last={idx === loans.length - 1} onPress={() => onEdit(l)}
            bar={i.totalN && !i.done ? <Bar ratio={i.paid / i.totalN} color={t.down} label={`${i.paid}/${i.totalN}회`} /> : undefined} />
        );
      })}
    </Card>
  );
}

export function MonthlyCard() {
  const t = useTheme();
  const { assets, loans, now } = useStore();
  const ins = assets.filter((a) => a.kind === 'rec').map((a) => ({ a, i: recInfo(a, now) })).filter((x) => x.i.activeThisMonth)
    .map(({ a, i }) => ({ id: a.id, name: a.name, date: i.thisMonth, amt: a.monthly ?? 0, done: i.doneThisMonth, skip: i.skippedThisMonth, loan: isCover(a), ins: isCover(a) }));
  const outs = loans.map((l) => ({ l, i: loanInfo(l, now) })).filter((x) => x.i.thisPay)
    .map(({ l, i }) => ({ id: l.id, name: l.name, date: i.thisPay!.date, amt: Math.min(l.monthly, Math.max(0, l.principal - l.monthly * (i.paid - (i.doneThisMonth ? 1 : 0)))), done: i.doneThisMonth, skip: false, loan: true, ins: false }));
  // 이번 달이 만기인 대출: 만기에 한꺼번에 갚을 남은 금액도 나가는 돈으로
  const lumps = loans.map((l) => ({ l, i: loanInfo(l, now), e: parseDate(l.end) }))
    .filter((x) => x.e && x.e.getFullYear() === now.getFullYear() && x.e.getMonth() === now.getMonth() && x.i.lumpAtEnd > 0)
    .map(({ l, i, e }) => ({ id: l.id + '-lump', name: l.name, date: e!, amt: i.lumpAtEnd, done: e! <= now, skip: false, loan: true, ins: false, lump: true }));
  outs.push(...lumps);
  const list = [...ins, ...outs].sort((x, y) => x.date.getTime() - y.date.getTime());
  // 건너뛴 달은 합계에서 빼고, 납입(들어가는 돈)과 상환(나가는 돈)은 따로 더한다
  const counted = list.filter((x) => !x.skip);
  const inSum = counted.filter((x) => !x.loan).reduce((s, x) => s + x.amt, 0);
  const outSum = counted.filter((x) => x.loan).reduce((s, x) => s + x.amt, 0);
  const inDone = counted.filter((x) => !x.loan && x.done).reduce((s, x) => s + x.amt, 0);
  const outDone = counted.filter((x) => x.loan && x.done).reduce((s, x) => s + x.amt, 0);
  const title = `${now.getMonth() + 1}월 ${list.some((x) => x.loan) ? '납입·나가는 돈' : '납입'}`;

  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: t.fg, fontSize: 19, fontWeight: '700', marginHorizontal: 4 }}>{title}</Text>
      <Card testID="monthly-card">
        {!list.length ? (
          <Text style={{ color: t.muted, textAlign: 'center', paddingVertical: 8 }}>매달 납입하는 자산이 없어요</Text>
        ) : (
          <>
            <View style={{ paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: t.line, gap: 4 }}>
              {list.some((x) => !x.loan) && (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <Text style={{ color: t.muted, fontSize: 13 }}>납입 {ins.filter((x) => !x.skip && !x.loan).length}건</Text>
                  <Text testID="monthly-in" style={{ color: t.fg, fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{won(inSum)}</Text>
                </View>
              )}
              {list.some((x) => x.loan) && (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <Text style={{ color: t.muted, fontSize: 13 }}>나가는 돈 {list.filter((x) => x.loan).length}건</Text>
                  <Text testID="monthly-out" style={{ color: t.down, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] }}>−{won(outSum)}</Text>
                </View>
              )}
            </View>
            {list.map((x) => {
              const label = 'lump' in x && x.lump ? `만기 일시상환${x.done ? '됨' : ' 예정'}` : x.skip ? '이번 달 건너뜀' : `자동 ${x.ins ? '납부' : x.loan ? '상환' : '납입'}${x.done ? '됨' : ' 예정'}`;
              const ok = x.done && !x.skip;
              return (
                <View key={(x.loan ? 'l' : 'a') + x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
                  <View style={{ width: 44, backgroundColor: t.bg, borderRadius: 8, paddingVertical: 5, alignItems: 'center' }}>
                    <Text style={{ color: t.muted, fontSize: 13 }}>{x.date.getDate()}일</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ color: t.fg, fontSize: 14 }}>{x.name}</Text>
                    <Text style={{ color: x.skip ? t.warn : ok ? t.ok : t.muted, fontSize: 12, fontWeight: '700' }}>{label}</Text>
                  </View>
                  <Text style={{ color: x.skip ? t.muted : t.fg, fontSize: 13, fontVariant: ['tabular-nums'], textDecorationLine: x.skip ? 'line-through' : 'none' }}>{x.loan ? '−' : ''}{won(x.amt)}</Text>
                </View>
              );
            })}
            <View style={{ marginTop: 8, gap: 2 }}>
              {list.some((x) => !x.loan) && <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>납입 {won(inDone)} 완료 · {won(inSum - inDone)} 남음</Text>}
              {list.some((x) => x.loan) && <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>나가는 돈 {won(outDone)} 완료 · {won(outSum - outDone)} 남음</Text>}
            </View>
          </>
        )}
      </Card>
    </View>
  );
}

