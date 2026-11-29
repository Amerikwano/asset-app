import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { won } from '../logic/format';
import { holdingValue, holdingsCost, holdingsValue, loadStockList, searchStocks, type Holding, type Prices, type StockRow } from '../logic/stocks';
import { useTheme } from '../theme';
import { Btn, Field, Input, MoneyInput, QUICK_COUNT, Row } from './ui';

const pct = (v: number, cost: number) => (cost ? ((v - cost) / cost) * 100 : 0);

/** 종목 검색 목록 → 고르면 주수·매수 단가 입력 */
function StockPicker({ onAdd, onCancel, onManual }: { onAdd: (h: Holding, price: number) => void; onCancel: () => void; onManual: () => void }) {
  const t = useTheme();
  const [items, setItems] = useState<StockRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<StockRow | null>(null);
  const [qty, setQty] = useState<number | null>(null);
  const [buy, setBuy] = useState<number | null>(null);

  useEffect(() => { loadStockList().then((d) => (d ? setItems(d.items) : setFailed(true))); }, []);
  const found = useMemo(() => (items ? searchStocks(items, q) : []), [items, q]);

  if (pick) {
    return (
      <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 12, gap: 10 }}>
        <Text style={{ color: t.fg, fontSize: 15, fontWeight: '700' }}>{pick[1]} <Text style={{ color: t.muted, fontSize: 12, fontWeight: '400' }}>{pick[0]} · {pick[2]}</Text></Text>
        <Text style={{ color: t.muted, fontSize: 12 }}>현재가(최근 종가) {won(pick[3])}</Text>
        <Row>
          <Field label="몇 주"><MoneyInput testID="stock-qty" value={qty} onChange={setQty} placeholder="10" steps={QUICK_COUNT} /></Field>
          <Field label="1주 매수 단가(원)"><MoneyInput testID="stock-buy" value={buy} onChange={setBuy} placeholder={pick[3].toLocaleString('ko-KR')} /></Field>
        </Row>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn title="다른 종목" onPress={() => setPick(null)} />
          <Btn testID="stock-add" title="담기" kind="primary"
            onPress={() => qty && onAdd({ code: pick[0], name: pick[1], market: pick[2], qty, buy: buy ?? pick[3] }, pick[3])} />
        </View>
        {!qty && <Text style={{ color: t.muted, fontSize: 12 }}>주수를 넣어 주세요. 매수 단가를 비우면 현재가로 넣어요.</Text>}
      </View>
    );
  }

  return (
    <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 10, gap: 8 }}>
      <Input testID="stock-search" value={q} onChangeText={setQ} placeholder="종목 이름이나 코드 (예: 삼성전자, 360750)" autoCorrect={false} autoFocus />
      {!items && !failed && <ActivityIndicator style={{ padding: 12 }} />}
      {failed && <Text style={{ color: t.up, fontSize: 13 }}>종목 목록을 받지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요.</Text>}
      <ScrollView style={{ maxHeight: 260 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
        {found.map((s) => (
          <Pressable key={s[0]} testID={`stock-${s[0]}`} onPress={() => { setPick(s); setBuy(null); setQty(null); }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 6, gap: 8, borderBottomWidth: 1, borderBottomColor: t.line, opacity: pressed ? 0.6 : 1 })}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: t.fg, fontSize: 14 }}>{s[1]}</Text>
              <Text style={{ color: t.muted, fontSize: 11 }}>{s[0]} · {s[2]}</Text>
            </View>
            <Text style={{ color: t.fg, fontSize: 13, fontVariant: ['tabular-nums'] }}>{won(s[3])}</Text>
          </Pressable>
        ))}
        {items && !found.length && <Text style={{ color: t.muted, fontSize: 13, padding: 8 }}>찾는 종목이 없어요</Text>}
      </ScrollView>
      <Pressable testID="picker-manual" onPress={onManual} style={{ paddingVertical: 6 }}>
        <Text style={{ color: t.down, fontSize: 13, textAlign: 'center' }}>목록에 없으면 펀드·채권 직접 입력 ›</Text>
      </Pressable>
      <Btn title="닫기" onPress={onCancel} />
    </View>
  );
}

/** 목록에 없는 펀드·채권·예금(TDF, 원리금보장 상품 등): 이름, 넣은 원금, 지금 평가금액 */
function ManualForm({ onAdd, onCancel }: { onAdd: (h: Holding) => void; onCancel: () => void }) {
  const t = useTheme();
  const [name, setName] = useState('');
  const [kind, setKind] = useState('펀드');
  const [cost, setCost] = useState<number | null>(null);
  const [value, setValue] = useState<number | null>(null);
  return (
    <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 12, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {['펀드', '채권', '예금·원리금보장', '기타'].map((k) => (
          <Pressable key={k} testID={`manual-kind-${k}`} onPress={() => setKind(k)} style={{ paddingVertical: 7, paddingHorizontal: 10, borderRadius: 99, backgroundColor: k === kind ? t.accent : t.bg }}>
            <Text style={{ color: k === kind ? t.accentFg : t.fg, fontSize: 12 }}>{k}</Text>
          </Pressable>
        ))}
      </View>
      <Field label="상품 이름"><Input testID="manual-name" value={name} onChangeText={setName} placeholder="예: 미래에셋 TDF2045" /></Field>
      <Row>
        <Field label="넣은 원금(원)"><MoneyInput testID="manual-cost" value={cost} onChange={setCost} placeholder="0" /></Field>
        <Field label="지금 평가금액(원)"><MoneyInput testID="manual-value" value={value} onChange={setValue} placeholder="비우면 원금" /></Field>
      </Row>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn title="닫기" onPress={onCancel} />
        <Btn testID="manual-add" title="담기" kind="primary"
          onPress={() => name.trim() && cost && onAdd({ code: `manual-${Date.now().toString(36)}`, name: name.trim(), market: kind, qty: 1, buy: cost, manual: true, value: value ?? cost })} />
      </View>
      {(!name.trim() || !cost) && <Text style={{ color: t.muted, fontSize: 12 }}>상품 이름과 넣은 원금을 넣어 주세요.</Text>}
    </View>
  );
}

/** 보유 종목 목록 + 종목 추가 + 예수금 */
export function HoldingsEditor({ holdings, onChange, cash, onCash, prices, onPrice }: {
  holdings: Holding[]; onChange: (h: Holding[]) => void; cash: number | null; onCash: (n: number | null) => void; prices: Prices;
  onPrice: (p: Prices) => void;
}) {
  const t = useTheme();
  const [adding, setAdding] = useState(holdings.length === 0);
  const [manual, setManual] = useState(false);
  const value = holdingsValue(holdings, prices);
  const cost = holdingsCost(holdings);
  const gain = value - cost;

  return (
    <View style={{ gap: 10 }}>
      {holdings.map((h, i) => {
        const v = holdingValue(h, prices);
        const p = pct(v, h.qty * h.buy);
        return (
          <View key={h.code + i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.bg, borderRadius: 10, padding: 10 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: t.fg, fontSize: 14, fontWeight: '600' }}>{h.name}</Text>
              <Text style={{ color: t.muted, fontSize: 12 }}>{h.manual ? `${h.market} · 원금 ${won(h.buy)}` : `${h.qty.toLocaleString('ko-KR')}주 · 매수 ${won(h.buy)}`}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: t.fg, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{won(v)}</Text>
              <Text style={{ color: p >= 0 ? t.up : t.down, fontSize: 11 }}>{p >= 0 ? '+' : ''}{p.toFixed(1)}%</Text>
            </View>
            <Pressable testID={`holding-remove-${h.code}`} onPress={() => onChange(holdings.filter((_, k) => k !== i))} hitSlop={10} style={{ padding: 10, margin: -4 }} accessibilityLabel={`${h.name} 빼기`}>
              <Text style={{ color: t.muted, fontSize: 16 }}>✕</Text>
            </Pressable>
          </View>
        );
      })}
      {adding ? (
        <StockPicker onCancel={() => setAdding(false)} onManual={() => { setAdding(false); setManual(true); }}
          onAdd={(h, price) => {
            onPrice({ [h.code]: price }); // 새로 고른 종목도 현재가로 평가
            // 같은 종목이면 주수를 합치고 단가는 평균으로
            const k = holdings.findIndex((x) => x.code === h.code);
            if (k < 0) onChange([...holdings, h]);
            else {
              const o = holdings[k], qty = o.qty + h.qty;
              onChange(holdings.map((x, j) => (j === k ? { ...o, qty, buy: Math.round((o.qty * o.buy + h.qty * h.buy) / qty) } : x)));
            }
            setAdding(false);
          }} />
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable testID="holding-add" onPress={() => setAdding(true)} style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderStyle: 'dashed', borderRadius: 10, paddingVertical: 12, alignItems: 'center' }}>
          <Text style={{ color: t.fg, fontSize: 14, fontWeight: '600' }}>+ 종목 추가</Text>
        </Pressable>
        <Pressable testID="holding-manual" onPress={() => setManual(true)} style={{ flex: 1, borderWidth: 1, borderColor: t.line, borderStyle: 'dashed', borderRadius: 10, paddingVertical: 12, alignItems: 'center' }}>
          <Text style={{ color: t.fg, fontSize: 14, fontWeight: '600' }}>+ 펀드·채권 직접</Text>
        </Pressable>
        </View>
      )}
      {manual && <ManualForm onCancel={() => setManual(false)} onAdd={(h) => { onChange([...holdings, h]); setManual(false); }} />}
      <Field label="예수금·현금성 자산(MMF·RP 등, 선택)">
        <MoneyInput testID="stock-cash" value={cash} onChange={onCash} placeholder="0" />
      </Field>
      {holdings.length > 0 && (
        <View style={{ backgroundColor: t.bg, borderRadius: 12, padding: 12, gap: 4 }}>
          {([['평가금액', won(value + (cash ?? 0))], ['매수금액', won(cost)], ['수익', `${gain >= 0 ? '+' : '−'}${won(Math.abs(gain))} (${pct(value, cost).toFixed(1)}%)`]] as const).map(([k, v], i) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.muted, fontSize: 13 }}>{k}</Text>
              <Text style={{ color: i === 2 ? (gain >= 0 ? t.up : t.down) : t.fg, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{v}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
