/**
 * AI 종목 추천: 세계 흐름을 보고 추측한 유망 분야와 종목.
 * 내용은 public/picks.json 하나로 관리한다 (앱은 배포된 최신 파일을 받고, 못 받으면 앱에 든 파일을 쓴다).
 */
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import bundled from '../../public/picks.json';
import { useTheme } from '../theme';
import { Card, Chevron } from './ui';

type Pick = { name: string; market: string; url: string; reason: string };
type Theme = { id: string; icon: string; name: string; view: string; why: string; picks: Pick[]; risk: string; source: { name: string; url: string } };
type PicksFile = { updated: string; note: string; macro: string[]; themes: Theme[]; avoid: { name: string; why: string }[] };

const REMOTE = `${Platform.OS === 'web' ? '/asset-app' : 'https://amerikwano.github.io/asset-app'}/picks.json`;

export function PicksCard() {
  const t = useTheme();
  const [data, setData] = useState<PicksFile>(bundled);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${REMOTE}?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: PicksFile | null) => { if (d?.themes?.length && d.updated >= bundled.updated) setData(d); })
      .catch(() => {});
  }, []);

  return (
    <Card style={{ gap: 12 }} testID="picks">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ color: t.fg, fontSize: 16, fontWeight: '700' }}>AI 종목 추천</Text>
        <Text style={{ color: t.muted, fontSize: 11 }}>{data.updated.replace(/-/g, '.')} 기준</Text>
      </View>
      <View style={{ backgroundColor: t.bg, borderRadius: 12, padding: 12, gap: 4 }}>
        <Text style={{ color: t.muted, fontSize: 12 }}>지금 세계 흐름</Text>
        {data.macro.map((m) => <Text key={m} style={{ color: t.fg, fontSize: 13, lineHeight: 19 }}>• {m}</Text>)}
      </View>
      <View>
        {data.themes.map((x) => {
          const on = open === x.id;
          return (
            <View key={x.id} style={{ borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Pressable testID={`pick-${x.id}`} onPress={() => setOpen(on ? null : x.id)} accessibilityRole="button" accessibilityState={{ expanded: on }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }}>
                <Text style={{ fontSize: 20 }}>{x.icon}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: t.fg, fontSize: 15, fontWeight: '700' }}>{x.name}</Text>
                  <Text numberOfLines={1} style={{ color: t.muted, fontSize: 12 }}>{x.picks.map((p) => p.name).join(' · ')}</Text>
                </View>
                <Text style={{ color: x.view === '높음' ? t.up : t.muted, fontSize: 12, fontWeight: '700' }}>기대 {x.view}</Text>
                <Chevron open={on} color={t.muted} />
              </Pressable>
              {on && (
                <View style={{ gap: 10, paddingBottom: 14 }}>
                  <Text style={{ color: t.fg, fontSize: 14, lineHeight: 21 }}>{x.why}</Text>
                  {x.picks.map((p) => (
                    <Pressable key={p.name} onPress={() => Linking.openURL(p.url)} accessibilityRole="link"
                      style={({ pressed }) => ({ backgroundColor: t.bg, borderRadius: 12, padding: 12, gap: 3, opacity: pressed ? 0.6 : 1 })}>
                      <Text style={{ color: t.fg, fontSize: 14, fontWeight: '700' }}>{p.name} <Text style={{ color: t.muted, fontSize: 12, fontWeight: '400' }}>{p.market} · 시세 보기 ›</Text></Text>
                      <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>{p.reason}</Text>
                    </Pressable>
                  ))}
                  <Text style={{ color: t.fg, fontSize: 13, lineHeight: 19 }}><Text style={{ fontWeight: '700' }}>주의 </Text>{x.risk}</Text>
                  <Pressable onPress={() => Linking.openURL(x.source.url)} hitSlop={6} accessibilityRole="link">
                    <Text style={{ color: t.down, fontSize: 13 }}>출처: {x.source.name} ›</Text>
                  </Pressable>
                </View>
              )}
            </View>
          );
        })}
      </View>
      <View style={{ gap: 4 }}>
        <Text style={{ color: t.muted, fontSize: 12 }}>지금은 조심할 분야</Text>
        {data.avoid.map((a) => <Text key={a.name} style={{ color: t.fg, fontSize: 13, lineHeight: 19 }}><Text style={{ fontWeight: '700' }}>{a.name}</Text> {a.why}</Text>)}
      </View>
      <Text style={{ color: t.muted, fontSize: 11, lineHeight: 16 }}>{data.note}</Text>
    </Card>
  );
}
