import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { durationText, simulate, type Goal, type SimResult } from '../logic/goal';
import { short, won } from '../logic/format';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Card } from './ui';

export function useSimulation(goal: Goal | null) {
  const { assets, loans, now } = useStore();
  return useMemo(() => (goal && goal.amount > 0 ? simulate({ goal, assets, loans, now }) : null), [goal, assets, loans, now]);
}

/** 가계부에서 월급(최근 월급 입금)과 생활비(최근 석 달 평균 지출)를 짐작 */
export function useLedgerGuess() {
  const { txs, now } = useStore();
  return useMemo(() => {
    // 지난 석 달(이번 달은 아직 안 끝나서 뺌)
    const from = new Date(now.getFullYear(), now.getMonth() - 3, 1), to = new Date(now.getFullYear(), now.getMonth(), 1);
    const recent = txs.filter((x) => { const d = new Date(x.date); return d >= from && d < to; });
    const salary = [...recent].filter((x) => x.type === 'in' && x.category === '월급').sort((a, b) => b.date.localeCompare(a.date))[0]?.amount ?? null;
    const months = new Set(recent.filter((x) => x.type === 'out').map((x) => x.date.slice(0, 7)));
    const out = recent.filter((x) => x.type === 'out').reduce((t, x) => t + x.amount, 0);
    const spend = months.size ? Math.round(out / months.size / 10000) * 10000 : null;
    return { salary, spend, spendMonths: months.size };
  }, [txs, now]);
}

export const reachText = (r: SimResult) =>
  !r.reachedAt ? '50년 안에는 어려워요' : r.months === 0 ? '이미 모았어요' : `${r.reachedAt.getFullYear()}년 ${r.reachedAt.getMonth() + 1}월`;

/** 순자산이 늘어나는 그래프 + 목표선 */
export function GoalChart({ result, goal, height = 160 }: { result: SimResult; goal: number; height?: number }) {
  const t = useTheme();
  const W = 320, H = height, P = { l: 8, r: 8, t: 14, b: 22 };
  const pts = result.path;
  const last = pts[pts.length - 1];
  const yMax = Math.max(goal, ...pts.map((p) => p.net)) * 1.05;
  const yMin = Math.min(0, ...pts.map((p) => p.net));
  const x = (i: number) => P.l + (i / Math.max(1, pts.length - 1)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - P.t - P.b);
  const step = Math.max(1, Math.ceil(pts.length / 60));
  const sampled = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
  const idx = (p: (typeof pts)[number]) => pts.indexOf(p);
  const line = sampled.map((p, k) => `${k ? 'L' : 'M'}${x(idx(p)).toFixed(1)},${y(p.net).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${y(yMin).toFixed(1)} L${x(0).toFixed(1)},${y(yMin).toFixed(1)} Z`;
  const years = pts.length > 13 ? pts.filter((p, i) => i > 0 && p.date.getMonth() === 0) : [];
  const every = Math.max(1, Math.ceil(years.length / 5));
  return (
    <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <Line x1={P.l} x2={W - P.r} y1={y(goal)} y2={y(goal)} stroke={t.ok} strokeWidth={1.5} strokeDasharray="5 4" />
      <SvgText x={P.l + 2} y={y(goal) - 5} fill={t.ok} fontSize={10} textAnchor="start">목표 {short(goal)}</SvgText>
      <Path d={area} fill={t.chart.deposit} opacity={0.12} />
      <Path d={line} stroke={t.chart.deposit} strokeWidth={2.5} fill="none" />
      <Circle cx={x(pts.length - 1)} cy={y(last.net)} r={4} fill={t.chart.deposit} />
      {years.filter((_, i) => i % every === 0).map((p) => (
        <SvgText key={p.date.getFullYear()} x={x(idx(p))} y={H - 6} fill={t.muted} fontSize={10} textAnchor="middle">{p.date.getFullYear()}</SvgText>
      ))}
      {years.length === 0 && <SvgText x={W - P.r} y={H - 6} fill={t.muted} fontSize={10} textAnchor="end">{last.date.getMonth() + 1}월</SvgText>}
    </Svg>
  );
}

/** 홈 화면용 목표 요약 */
export function GoalSummary() {
  const t = useTheme();
  const { goal } = useStore();
  const r = useSimulation(goal);
  const go = () => router.navigate('/goals');

  if (!goal || !r) {
    return (
      <Card style={{ gap: 10 }}>
        <Text style={{ color: t.fg, fontSize: 16, fontWeight: '700' }}>목표</Text>
        <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>모으고 싶은 금액을 정하면 지금 자산과 매달 모으는 돈으로 언제 모이는지 계산해 드려요.</Text>
        <Pressable testID="home-set-goal" onPress={go} style={{ backgroundColor: t.accent, borderRadius: 10, paddingVertical: 11, alignItems: 'center' }}>
          <Text style={{ color: t.accentFg, fontWeight: '700' }}>목표 정하기</Text>
        </Pressable>
      </Card>
    );
  }
  const ratio = Math.max(0, Math.min(1, r.start / goal.amount));
  return (
    <Pressable testID="home-goal" onPress={go} accessibilityRole="button">
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={{ flex: 1, color: t.fg, fontSize: 16, fontWeight: '700' }} numberOfLines={2}>{goal.name || '목표'} · {short(goal.amount)}</Text>
          <Text style={{ color: t.muted, fontSize: 12, flexShrink: 0, marginLeft: 8 }}>자세히 ›</Text>
        </View>
        <View>
          <Text testID="home-goal-reach" style={{ color: t.fg, fontSize: 22, fontWeight: '800' }}>{reachText(r)}</Text>
          {r.months ? <Text style={{ color: t.muted, fontSize: 13, marginTop: 2 }}>{durationText(r.months)} 뒤 · 매달 {won(r.monthlySave)}씩 모으면</Text> : null}
        </View>
        <View style={{ gap: 4 }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: t.track, overflow: 'hidden' }}>
            <View style={{ height: 8, width: `${ratio * 100}%`, backgroundColor: t.ok }} />
          </View>
          <Text style={{ color: t.muted, fontSize: 12 }}>지금 {short(Math.max(0, r.start))} · {Math.round(ratio * 100)}% 모았어요</Text>
        </View>
        {r.reachedAt && r.months ? <GoalChart result={r} goal={goal.amount} height={110} /> : null}
      </Card>
    </Pressable>
  );
}
