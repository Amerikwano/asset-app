/**
 * 팁 탭: 자산관리·적금·연금·주식(ETF) 팁.
 * 내용은 public/tips.json 하나로 관리하고, 매주 월·목요일 자동 작업이 이 파일을 새로 써서 배포한다.
 * 앱은 배포된 최신 파일을 받아 오고, 못 받으면 앱에 들어 있는 파일을 보여 준다.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import bundled from '../../../public/tips.json';
import bundledMarket from '../../../public/market.json';
import { BuffettCard } from '../../components/BuffettCard';
import { PicksCard } from '../../components/PicksCard';
import { fetchLiveBtc, fetchLiveIndices, fetchLiveMetals, fetchLiveUS, type Metal, type Quote } from '../../logic/naverLive';
import { useNavScroll, useNavSpace } from '../../components/TabChrome';
import { Card } from '../../components/ui';
import { useTheme } from '../../theme';

type Tip = { id: string; cat: string; hot?: boolean; title: string; summary: string; body: string[]; source?: { name: string; url: string } };
type TipsFile = { updated: string; note: string; items: Tip[] };

const ROOT = Platform.OS === 'web' ? '/asset-app' : 'https://amerikwano.github.io/asset-app';
const REMOTE = `${ROOT}/tips.json`;

type Market = {
  updated: string;
  indices: Quote[];
  /** 미국 지수 (S&P 500·나스닥) */
  us?: Quote[];
  btc?: Quote;
  /** 금·은 1g 값(원) */
  metals?: Metal[];
  news: { title: string; summary: string; press: string; time: string; url: string }[];
};

/** 기준 시각 'M.D HH:MM' (시세가 나온 곳의 시각 그대로) */
const stampOf = (at?: string) => (at && at.length >= 16 ? `${+at.slice(5, 7)}.${+at.slice(8, 10)} ${at.slice(11, 16)}` : '');
const DON = 3.75; // 한 돈 = 3.75g

/** 오늘의 시장: 지수와 주요 뉴스 (매일 자동 갱신되는 market.json) */
function MarketCard() {
  const t = useTheme();
  const narrow = useWindowDimensions().width < 360; // 아이폰 SE 1세대 등
  const [m, setM] = useState<Market>(bundledMarket as Market);
  const [all, setAll] = useState(false);
  const [liveAt, setLiveAt] = useState('');
  const openRef = useRef(false);

  // 탭에 들어올 때마다 새로 받고, 장 중이면 30초마다 다시 받는다 (탭을 떠나면 멈춤)
  useFocusEffect(useCallback(() => {
    let alive = true;
    const load = async () => {
      const file = await fetch(`${ROOT}/market.json?t=${Date.now()}`).then((r) => (r.ok ? r.json() : null)).catch(() => null) as Market | null;
      if (!alive) return;
      const base = file?.updated && file.updated >= (bundledMarket as Market).updated ? file : null;
      // 코스피·비트코인: 웹·휴대폰 실시간 / 미국 지수·금·은: 휴대폰만 실시간 (웹은 market.json)
      const [live, us, btc, metals] = await Promise.all([fetchLiveIndices(), fetchLiveUS(), fetchLiveBtc(), fetchLiveMetals()]);
      if (!alive) return;
      setM((prev) => {
        const cur = base ?? prev;
        return { ...cur, ...(live ? { indices: live } : {}), ...(us ? { us } : {}), ...(btc ? { btc } : {}), ...(metals ? { metals } : {}) };
      });
      if (live) setLiveAt(new Date().toTimeString().slice(0, 5));
      openRef.current = (live ?? base?.indices ?? []).some((x) => x.open);
    };
    load();
    const id = setInterval(() => { if (openRef.current) load(); }, 30_000);
    return () => { alive = false; clearInterval(id); };
  }, []));

  const open = m.indices.some((x) => x.open);
  const closeDay = m.indices[0]?.at ? `${+m.indices[0].at.slice(5, 7)}.${+m.indices[0].at.slice(8, 10)}` : '';
  const stamp = open
    ? (liveAt ? `실시간 · ${liveAt}` : `${m.updated.slice(11)} 기준`)
    : `장 마감${closeDay ? ` · ${closeDay} 종가` : ''}`;
  const color = (dir: number) => (dir > 0 ? t.up : dir < 0 ? t.down : t.muted);
  const sign = (dir: number) => (dir > 0 ? '▲' : dir < 0 ? '▼' : '');
  const quoteRow = (list: Quote[], id: string) => (
    <View testID={id} style={{ flexDirection: 'row', gap: 8 }}>
      {list.map((x) => (
        <View key={x.name} style={{ flex: 1, backgroundColor: t.bg, borderRadius: 12, padding: 10, gap: 2 }}>
          <Text numberOfLines={1} style={{ color: t.muted, fontSize: narrow ? 10.5 : 12 }}>{x.name}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: t.fg, fontSize: narrow ? (x.value.length > 8 ? 10.5 : 12) : 14, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{x.value}</Text>
          <Text numberOfLines={2} style={{ color: color(x.dir), fontSize: 11, fontVariant: ['tabular-nums'] }}>{sign(x.dir)}{x.change}{'\n'}{x.dir < 0 ? '−' : x.dir > 0 ? '+' : ''}{x.ratio}%</Text>
        </View>
      ))}
    </View>
  );
  return (
    <Card style={{ gap: 12 }} testID="market">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ color: t.fg, fontSize: 16, fontWeight: '700' }}>오늘의 시장</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          {open && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.up }} />}
          <Text testID="market-stamp" style={{ color: open ? t.up : t.muted, fontSize: 11, fontWeight: open ? '700' : '400' }}>{stamp}</Text>
        </View>
      </View>
      {quoteRow(m.indices, 'indices')}
      {(m.us?.length || m.btc) ? (
        <View style={{ gap: 6 }}>
          <Text style={{ color: t.muted, fontSize: 12 }}>미국 증시 · 비트코인</Text>
          {quoteRow([...(m.us ?? []), ...(m.btc ? [m.btc] : [])], 'world')}
        </View>
      ) : null}
      {m.metals?.length ? (
        <View style={{ gap: 6 }} testID="metals">
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ color: t.muted, fontSize: 12 }}>금·은 시세 (한 돈 3.75g)</Text>
            <Text style={{ color: t.muted, fontSize: 11 }}>{stampOf(m.metals[0].at)} 기준</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {m.metals.map((g) => (
              <View key={g.name} testID={`metal-${g.name}`} style={{ flex: 1, backgroundColor: t.bg, borderRadius: 12, padding: 10, gap: 2 }}>
                <Text numberOfLines={1} style={{ color: t.muted, fontSize: narrow ? 10.5 : 12 }}>{g.name} 한 돈</Text>
                <Text numberOfLines={1} style={{ color: t.fg, fontSize: narrow ? 10.5 : 14, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{Math.round(g.gram * DON).toLocaleString('ko-KR')}원</Text>
                <Text numberOfLines={2} style={{ color: color(g.dir), fontSize: 11, fontVariant: ['tabular-nums'] }}>{sign(g.dir)}{g.dir < 0 ? '−' : g.dir > 0 ? '+' : ''}{g.ratio}%{'\n'}<Text style={{ color: t.muted, fontSize: narrow ? 9.5 : 11 }}>1g {g.gram.toLocaleString('ko-KR')}{narrow ? '' : '원'}</Text></Text>
              </View>
            ))}
            {m.metals.length < 3 ? <View style={{ flex: 3 - m.metals.length, padding: 10 }} /> : null}
          </View>
        </View>
      ) : null}
      <View style={{ gap: 2 }}>
        <Text style={{ color: t.muted, fontSize: 12, marginBottom: 2 }}>주요 증시 뉴스</Text>
        {m.news.slice(0, all ? 8 : 4).map((n) => (
          <Pressable key={n.url} onPress={() => Linking.openURL(n.url)} style={({ pressed }) => ({ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
            <Text numberOfLines={2} style={{ color: t.fg, fontSize: 14, lineHeight: 20 }}>{n.title}</Text>
            <Text style={{ color: t.muted, fontSize: 11, marginTop: 2 }}>{n.press} · {n.time.slice(5).replace('-', '.')}</Text>
          </Pressable>
        ))}
        {m.news.length > 4 && (
          <Pressable onPress={() => setAll((x) => !x)} style={{ paddingTop: 8 }}>
            <Text style={{ color: t.muted, fontSize: 12, textAlign: 'center' }}>{all ? '접기 ▲' : `뉴스 ${m.news.length - 4}개 더 보기 ▼`}</Text>
          </Pressable>
        )}
      </View>
    </Card>
  );
}
const CATS = ['전체', '자산관리', '적금·예금', '연금', '주식·ETF', '세금·혜택'];

export default function TipsScreen() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const onScroll = useNavScroll();
  const navSpace = useNavSpace();
  const [data, setData] = useState<TipsFile>(bundled as TipsFile);
  const [seg, setSeg] = useState<'tips' | 'picks'>('tips');
  const [cat, setCat] = useState('전체');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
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
      <ScrollView ref={scroll} onScroll={onScroll} scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: inset.top + 12, paddingBottom: navSpace + 16, paddingHorizontal: 16, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <View style={{ marginHorizontal: 4 }}>
          <Text style={{ color: t.fg, fontSize: 22, fontWeight: '700' }}>팁</Text>
          <Text testID="tips-updated" style={{ color: t.muted, fontSize: 13, marginTop: 4 }}>
            {seg === 'tips' ? `시장 정보 매일 · 팁 매주 월·목 업데이트 · 마지막 ${data.updated.replace(/-/g, '.')}` : '세계 뉴스와 시장 흐름으로 고른 분야와 종목'}
          </Text>
        </View>

        {/* 팁 / 종목 추천 나누기 */}
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: t.card, borderRadius: 14, padding: 4 }}>
          {([['tips', '팁'], ['picks', '종목 추천']] as const).map(([k, label]) => {
            const on = seg === k;
            return (
              <Pressable key={k} testID={`tipseg-${k}`} accessibilityRole="tab" accessibilityState={{ selected: on }}
                onPress={() => { setSeg(k); scroll.current?.scrollTo({ y: 0, animated: false }); }}
                style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: on ? t.accent : 'transparent' }}>
                <Text style={{ color: on ? t.accentFg : t.muted, fontSize: 14, fontWeight: on ? '700' : '400' }}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        {seg === 'picks' ? <><PicksCard /><BuffettCard /></> : <>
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

        <MarketCard />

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
        </>}
      </ScrollView>
    </View>
  );
}
