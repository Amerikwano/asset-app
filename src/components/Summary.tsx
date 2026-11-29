import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { CATS, type CatKey, type SubKey } from '../data/categories';
import { won, short } from '../logic/format';
import { balanceOf, loanInfo } from '../logic/schedule';
import { useStore } from '../store';
import { useTheme } from '../theme';
import { Card, Seg } from './ui';

type Seg = { key: CatKey | SubKey; sum: number };

export function useTotals() {
  const { assets, loans, now } = useStore();
  const total = assets.reduce((t, a) => t + balanceOf(a, now), 0);
  const cats = CATS.map((c) => {
    const subs = c.subs
      .map((s) => ({ key: s.key, name: s.name, sum: assets.filter((a) => a.sub === s.key).reduce((t, a) => t + balanceOf(a, now), 0) }))
      .filter((s) => s.sum > 0);
    return { key: c.key, name: c.name, subs, sum: subs.reduce((t, s) => t + s.sum, 0) };
  }).filter((c) => c.sum > 0);
  const debt = loans.reduce((t, l) => t + loanInfo(l, now).balance, 0);
  return { total, cats, debt };
}

const SIZE = 220, CX = SIZE / 2;

function Ring({ segs, r, w, total, color, track }: { segs: Seg[]; r: number; w: number; total: number; color: (k: Seg['key']) => string; track: string }) {
  const C = 2 * Math.PI * r;
  const gap = segs.length > 1 ? 2.5 : 0;
  // 아주 작은 조각(0.1% 등)도 보이도록 최소 길이를 주고, 나머지는 비율대로 줄인다
  const MIN = 6 + gap;
  const raw = segs.map((s) => (total > 0 ? (s.sum / total) * C : 0));
  const small = raw.filter((l) => l > 0 && l < MIN);
  const bigSum = raw.filter((l) => l >= MIN).reduce((a, b) => a + b, 0);
  const scale = bigSum > 0 ? (C - small.length * MIN) / bigSum : 1;
  const lens = raw.map((l) => (l > 0 && l < MIN ? MIN : l * scale));
  let off = 0;
  return (
    <>
      <Circle cx={CX} cy={CX} r={r} stroke={track} strokeWidth={w} fill="none" />
      {total > 0 && segs.map((s, idx) => {
        const len = lens[idx];
        const el = (
          <Circle key={s.key} cx={CX} cy={CX} r={r} fill="none" stroke={color(s.key)} strokeWidth={w}
            strokeDasharray={`${Math.max(len - gap, 1)} ${C}`} strokeDashoffset={-off} />
        );
        off += len;
        return el;
      })}
    </>
  );
}

export function Summary() {
  const t = useTheme();
  const { total, cats, debt } = useTotals();
  const [mode, setMode] = useState<'cat' | 'sub'>('sub');
  const pct = (n: number) => (total ? ((n / total) * 100).toFixed(1) + '%' : '0%');
  const color = (k: Seg['key']) => t.chart[k];

  return (
    <Card testID="summary">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: t.muted, fontSize: 14 }}>자산 구성</Text>
        <Seg testID="mode" value={mode} onChange={setMode} options={[{ key: 'cat', label: '대분류' }, { key: 'sub', label: '세부' }]} />
      </View>

      <View style={{ width: SIZE, height: SIZE, alignSelf: 'center', marginVertical: 18 }}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <G rotation={-90} origin={`${CX}, ${CX}`}>
            {mode === 'sub' ? (
              <>
                {/* 굵은 링 = 세부 항목, 바깥 얇은 링 = 대분류 */}
                <Ring segs={cats.flatMap((c) => c.subs)} r={92} w={18} total={total} color={color} track={t.track} />
                <Ring segs={cats} r={108} w={4} total={total} color={color} track={t.track} />
              </>
            ) : (
              <Ring segs={cats} r={92} w={18} total={total} color={color} track={t.track} />
            )}
          </G>
        </Svg>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 4 }} pointerEvents="none">
          <Text style={{ color: t.muted, fontSize: 12 }}>총자산</Text>
          <Text testID="total" style={{ color: t.fg, fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{short(total)}</Text>
          <Text testID="debt" style={{ color: debt ? t.up : t.muted, fontSize: 12 }}>{debt ? `부채 ${short(debt)}` : '부채 없음'}</Text>
        </View>
      </View>

      {cats.length === 0 && <Text style={{ color: t.muted, textAlign: 'center', paddingVertical: 8 }}>자산을 추가하면 구성이 그려져요</Text>}
      {cats.map((c, ci) => (
        <View key={c.key} style={ci ? { borderTopWidth: 1, borderTopColor: t.line, marginTop: 6, paddingTop: 6 } : undefined}>
          <LegendRow color={color(c.key)} name={c.name} pct={pct(c.sum)} amt={won(c.sum)} strong />
          {mode === 'sub' && c.subs.map((s) => <LegendRow key={s.key} color={color(s.key)} name={s.name} pct={pct(s.sum)} amt={won(s.sum)} />)}
        </View>
      ))}
    </Card>
  );
}

function LegendRow({ color, name, pct, amt, strong }: { color: string; name: string; pct: string; amt: string; strong?: boolean }) {
  const t = useTheme();
  const d = strong ? 10 : 8;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 }}>
      <View style={{ width: d, height: d, borderRadius: 3, backgroundColor: color }} />
      <Text style={{ flex: 1, color: strong ? t.fg : t.muted, fontSize: strong ? 16 : 13, fontWeight: strong ? '700' : '400' }}>{name}</Text>
      <Text style={{ color: t.muted, fontSize: 13, width: 50, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{pct}</Text>
      <Text style={{ color: strong ? t.fg : t.muted, fontSize: 13, fontWeight: '600', minWidth: 104, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{amt}</Text>
    </View>
  );
}
