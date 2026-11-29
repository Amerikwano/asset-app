/**
 * 주식 보유 종목과 현재가.
 * - 종목 목록: public/stocks.json (코스피·코스닥·ETF, 배포할 때마다 새로 받음)
 * - 현재가: 휴대폰은 앱을 열 때 네이버 증권에서 바로 받고, 웹은 브라우저가 직접 못 불러서 stocks.json의 마지막 종가를 쓴다.
 */
import { Platform } from 'react-native';

/**
 * 보유 종목. manual이면 목록에 없는 펀드·채권·예금 등을 직접 넣은 것: qty 1, buy = 넣은 원금, value = 지금 평가금액
 */
export type Holding = { code: string; name: string; market: string; qty: number; buy: number; manual?: boolean; value?: number };
/** [종목코드, 이름, 시장, 마지막 종가] */
export type StockRow = [string, string, string, number];
export type StockList = { updated: string; items: StockRow[] };
export type Prices = Record<string, number>;

const PAGES = 'https://amerikwano.github.io/asset-app';
const LIST_URL = Platform.OS === 'web' ? '/asset-app/stocks.json' : `${PAGES}/stocks.json`;

let listCache: Promise<StockList | null> | null = null;
/** 종목 목록 (한 번만 받아 둠) */
export function loadStockList(): Promise<StockList | null> {
  listCache ??= fetch(`${LIST_URL}?d=${new Date().toISOString().slice(0, 13)}`)
    .then((r) => (r.ok ? (r.json() as Promise<StockList>) : null))
    .catch(() => null)
    .then((d) => {
      if (!d) listCache = null; // 실패하면 다음에 다시 시도
      return d;
    });
  return listCache;
}

/** 현재가: 휴대폰은 실시간, 실패하거나 웹이면 목록의 마지막 종가 */
export async function fetchPrices(codes: string[]): Promise<{ prices: Prices; at: string } | null> {
  if (!codes.length) return null;
  if (Platform.OS !== 'web') {
    try {
      const r = await fetch(`https://polling.finance.naver.com/api/realtime/domestic/stock/${codes.join(',')}`);
      const d = (await r.json()) as { datas?: { itemCode: string; closePrice: string; localTradedAt?: string }[] };
      const prices: Prices = {};
      for (const x of d.datas ?? []) prices[x.itemCode] = Number(x.closePrice.replace(/[^0-9.]/g, '')) || 0;
      if (Object.keys(prices).length) return { prices, at: new Date().toISOString() };
    } catch {
      // 아래 목록 종가로
    }
  }
  const list = await loadStockList();
  if (!list) return null;
  const want = new Set(codes);
  const prices: Prices = {};
  for (const [c, , , p] of list.items) if (want.has(c)) prices[c] = p;
  return { prices, at: list.updated };
}

export const holdingValue = (h: Holding, prices: Prices) => (h.manual ? h.value ?? h.buy * h.qty : h.qty * (prices[h.code] ?? h.buy));
export const holdingsValue = (hs: Holding[], prices: Prices) => hs.reduce((t, h) => t + holdingValue(h, prices), 0);
export const holdingsCost = (hs: Holding[]) => hs.reduce((t, h) => t + h.qty * h.buy, 0);

/** 이름·코드로 찾기 (띄어쓰기·대소문자 무시) */
export function searchStocks(items: StockRow[], q: string, limit = 40): StockRow[] {
  const k = q.replace(/\s/g, '').toLowerCase();
  if (!k) return items.slice(0, limit);
  const starts: StockRow[] = [], has: StockRow[] = [];
  for (const it of items) {
    const n = it[1].replace(/\s/g, '').toLowerCase();
    if (it[0] === k || n.startsWith(k)) starts.push(it);
    else if (n.includes(k) || it[0].includes(k)) has.push(it);
    if (starts.length >= limit) break;
  }
  return [...starts, ...has].slice(0, limit);
}
