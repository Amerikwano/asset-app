/**
 * 버핏식 장기 투자: 매도 규칙과 종목별 '팔아야 할 신호'.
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

  useEffect(() => {
    fetch(`${REMOTE}?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: BuffettFile | null) => { if (d?.stocks?.length && d.updated >= bundled.updated) setData(d); })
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
      <View>
        {data.stocks.map((x) => {
          const on = open === x.id;
          return (
            <View key={x.id} style={{ borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Pressable testID={`buffett-${x.id}`} onPress={() => setOpen(on ? null : x.id)} accessibilityRole="button" accessibilityState={{ expanded: on }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
                <Text style={{ color: t.fg, fontSize: 15, fontWeight: '700', flex: 1 }}>{x.name}</Text>
                <Text style={{ color: x.tag === '추천' ? t.up : t.muted, fontSize: 12, fontWeight: '700' }}>{x.tag}</Text>
                <Chevron open={on} color={t.muted} />
              </Pressable>
              {on && (
                <View style={{ gap: 8, paddingBottom: 14 }}>
                  {line('좋은 점', x.good)}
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
    </Card>
  );
}
