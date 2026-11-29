/**
 * 팁 탭: 자산관리·적금·연금·주식(ETF) 팁.
 * 내용은 public/tips.json 하나로 관리하고, 매주 월·목요일 자동 작업이 이 파일을 새로 써서 배포한다.
 * 앱은 배포된 최신 파일을 받아 오고, 못 받으면 앱에 들어 있는 파일을 보여 준다.
 */
import { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import bundled from '../../../public/tips.json';
import { useNavScroll, useNavSpace } from '../../components/TabChrome';
import { Card } from '../../components/ui';
import { useTheme } from '../../theme';

type Tip = { id: string; cat: string; hot?: boolean; title: string; summary: string; body: string[]; source?: { name: string; url: string } };
type TipsFile = { updated: string; note: string; items: Tip[] };

const REMOTE = Platform.OS === 'web' ? '/asset-app/tips.json' : 'https://amerikwano.github.io/asset-app/tips.json';
const CATS = ['전체', '자산관리', '적금·예금', '연금', '주식·ETF', '세금·혜택'];

export default function TipsScreen() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const onScroll = useNavScroll();
  const navSpace = useNavSpace();
  const [data, setData] = useState<TipsFile>(bundled as TipsFile);
  const [cat, setCat] = useState('전체');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${REMOTE}?t=${Date.now()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: TipsFile | null) => { if (d?.items?.length && d.updated >= (bundled as TipsFile).updated) setData(d); })
      .catch(() => {});
  }, []);

  const items = useMemo(() => data.items.filter((x) => cat === '전체' || x.cat === cat), [data, cat]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView onScroll={onScroll} scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: inset.top + 12, paddingBottom: navSpace + 16, paddingHorizontal: 16, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <View style={{ marginHorizontal: 4 }}>
          <Text style={{ color: t.fg, fontSize: 22, fontWeight: '700' }}>팁</Text>
          <Text testID="tips-updated" style={{ color: t.muted, fontSize: 13, marginTop: 4 }}>매주 월·목 업데이트 · 마지막 {data.updated.replace(/-/g, '.')}</Text>
        </View>

        {/* 가로 스크롤 줄은 좌우 밀기(탭 이동)와 겹쳐서 줄바꿈으로 */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {CATS.map((c) => {
            const on = c === cat;
            return (
              <Pressable key={c} testID={`tipcat-${c}`} onPress={() => setCat(c)}
                style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 99, backgroundColor: on ? t.accent : t.card }}>
                <Text style={{ color: on ? t.accentFg : t.fg, fontSize: 13, fontWeight: on ? '700' : '400' }}>{c}</Text>
              </Pressable>
            );
          })}
        </View>

        {items.map((x) => {
          const isOpen = open === x.id;
          return (
            <Pressable key={x.id} testID={`tip-${x.id}`} onPress={() => setOpen(isOpen ? null : x.id)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}>
              <Card style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Text style={{ color: t.muted, fontSize: 12 }}>{x.cat}</Text>
                  {x.hot && <Text style={{ color: t.up, fontSize: 11, fontWeight: '700' }}>요즘 화제</Text>}
                </View>
                <Text style={{ color: t.fg, fontSize: 16, fontWeight: '700' }}>{x.title}</Text>
                <Text style={{ color: t.muted, fontSize: 14, lineHeight: 20 }}>{x.summary}</Text>
                {isOpen && (
                  <View style={{ gap: 6, marginTop: 4 }}>
                    {x.body.map((b, i) => <Text key={i} style={{ color: t.fg, fontSize: 14, lineHeight: 21 }}>• {b}</Text>)}
                    {x.source && (
                      <Pressable onPress={() => Linking.openURL(x.source!.url)} hitSlop={6}>
                        <Text style={{ color: t.down, fontSize: 13, marginTop: 4 }}>출처: {x.source.name} ›</Text>
                      </Pressable>
                    )}
                  </View>
                )}
                {!isOpen && <Text style={{ color: t.muted, fontSize: 12 }}>자세히 ▼</Text>}
              </Card>
            </Pressable>
          );
        })}
        <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center', lineHeight: 18 }}>{data.note}</Text>
      </ScrollView>
    </View>
  );
}
