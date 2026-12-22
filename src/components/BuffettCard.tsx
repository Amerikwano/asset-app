/**
 * 버핏식 장기 투자: 유망 사업, 국내·미국 10종목씩, 매도 규칙과 종목별 '팔아야 할 신호'.
 * 내용은 public/buffett.json. 매일 바뀌는 picks.json과 달리 분기 실적 때만 고친다.
 */
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import bundled from '../../public/buffett.json';
import { useTheme } from '../theme';
import { Card, Chevron } from './ui';

type BuffettFile = typeof bundled;

const REMOTE = `${Platform.OS === 'web' ? '/asset-app' : 'https://amerikwano.github.io/asset-app'}/buffett.json`;

export function BuffettCard() {
  const t = useTheme();
  const [data, setData] = useState<BuffettFile>(bundled);
  const [open, setOpen] = useState<string | null>(null);
  const [market, setMarket] = useState('국내');

  useEffect(() => {
    fetch(`${REMOTE}?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: BuffettFile | null) => { if (d?.stocks?.length && d.groups?.length && d.sectors?.length && d.updated >= bundled.updated) setData(d); })
      .catch(() => {});
  }, []);

  const line = (label: string, text: string, color = t.fg) => (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Text style={{ color, fontSize: 13, lineHeight: 19, fontWeight: '700', width: 64 }}>{label}</Text>
      <Text style={{ color: t.fg, fontSize: 13, lineHeight: 19, flex: 1 }}>{text}</Text>
    </View>
  );

  return (
    <Card style={{ gap: 12 }} testID="buffett">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ color: t.fg, fontSize: 16, fontWeight: '700' }}>버핏식 장기 투자</Text>
        <Text style={{ color: t.muted, fontSize: 11 }}>{data.updated.replace(/-/g, '.')} 기준</Text>
      </View>
      <Text style={{ color: t.fg, fontSize: 14, lineHeight: 20 }}>{data.principle}</Text>
      <View style={{ backgroundColor: t.bg, borderRadius: 12, padding: 12, gap: 6 }}>
        <Text style={{ color: t.muted, fontSize: 12 }}>앞으로 클 사업</Text>
        {data.sectors.map((x) => <View key={x.name}>{line(x.name, x.why)}</View>)}
      </View>
      <View style={{ flexDirection: 'row', backgroundColor: t.bg, borderRadius: 12, padding: 4 }}>
        {['국내', '미국'].map((m) => (
          <Pressable key={m} testID={`buffett-market-${m === '국내' ? 'kr' : 'us'}`} onPress={() => { setMarket(m); setOpen(null); }}
            accessibilityRole="tab" accessibilityState={{ selected: market === m }}
            style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: market === m ? t.card : 'transparent' }}>
            <Text style={{ color: market === m ? t.fg : t.muted, fontSize: 14, fontWeight: '700' }}>{m} {data.stocks.filter((x) => x.market === m).length}개</Text>
          </Pressable>
        ))}
      </View>
      {data.groups.map((g) => (
        <View key={g.id}>
          <Text style={{ color: t.fg, fontSize: 14, fontWeight: '700' }}>{g.title}</Text>
          <Text style={{ color: t.muted, fontSize: 12, marginTop: 2 }}>{g.desc}</Text>
          {data.stocks.filter((x) => x.market === market && x.group === g.id).map((x) => {
            const on = open === x.id;
            return (
              <View key={x.id} style={{ borderBottomWidth: 1, borderBottomColor: t.line }}>
                <Pressable testID={`buffett-${x.id}`} onPress={() => setOpen(on ? null : x.id)} accessibilityRole="button" accessibilityState={{ expanded: on }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
                  <Text style={{ color: t.fg, fontSize: 15, fontWeight: '700', flex: 1 }}>{x.name}</Text>
                  <Text style={{ color: t.muted, fontSize: 12 }}>{x.sector}</Text>
                  <Chevron open={on} color={t.muted} />
                </Pressable>
                {on && (
                  <View style={{ gap: 8, paddingBottom: 14 }}>
                    {line('전망', x.good)}
                    {line('지금 가격', x.price)}
                    {line('약점', x.weak)}
                    {line('팔 신호', x.sell, t.up)}
                    <Pressable onPress={() => Linking.openURL(x.url)} hitSlop={8} accessibilityRole="link">
                      <Text style={{ color: t.down, fontSize: 13 }}>시세·실적 보기 ›</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ))}
      <Text style={{ color: t.fg, fontSize: 13, lineHeight: 19 }}>{data.risk}</Text>
      <View style={{ backgroundColor: t.bg, borderRadius: 12, padding: 12, gap: 8 }}>
        <Text style={{ color: t.muted, fontSize: 12 }}>언제 팔까</Text>
        {data.rules.map((r) => (
          <View key={r.title} style={{ gap: 1 }}>
            <Text style={{ color: t.fg, fontSize: 13, lineHeight: 19, fontWeight: '700' }}>{r.title}</Text>
            <Text style={{ color: t.fg, fontSize: 13, lineHeight: 19 }}>{r.text}</Text>
          </View>
        ))}
      </View>
      <Text style={{ color: t.muted, fontSize: 11, lineHeight: 16 }}>{data.note}</Text>
      <Pressable onPress={() => Linking.openURL(data.source.url)} hitSlop={8} accessibilityRole="link">
        <Text style={{ color: t.muted, fontSize: 11 }}>참고: {data.source.name} ›</Text>
      </Pressable>
    </Card>
  );
}
