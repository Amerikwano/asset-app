/**
 * 네이버 증권 실시간 시세 (지수·종목).
 * 웹 브라우저는 네이버 API를 fetch로 못 부르지만(CORS), 이 주소는 JSONP(스크립트 태그 + 콜백)를 지원해서
 * 웹에서도 실시간으로 받을 수 있다. 휴대폰 앱은 그냥 fetch로 받는다.
 */
import { Platform } from 'react-native';

const BASE = 'https://polling.finance.naver.com/api/realtime';

type Area = { name: string; datas: Record<string, unknown>[] };
type Resp = { resultCode: string; result?: { areas?: Area[] } };

let seq = 0;
function jsonp(url: string, timeoutMs = 8000): Promise<Resp> {
  return new Promise((resolve, reject) => {
    const name = `__naver_cb_${Date.now().toString(36)}_${seq++}`;
    const w = window as unknown as Record<string, unknown>;
    const s = document.createElement('script');
    const done = () => { delete w[name]; s.remove(); clearTimeout(timer); };
    const timer = setTimeout(() => { done(); reject(new Error('timeout')); }, timeoutMs);
    w[name] = (d: Resp) => { done(); resolve(d); };
    s.onerror = () => { done(); reject(new Error('load error')); };
    s.src = `${url}&_callback=${name}`;
    document.head.appendChild(s);
  });
}

async function realtime(query: string): Promise<Area[]> {
  const url = `${BASE}?query=${query}`;
  const d = Platform.OS === 'web' ? await jsonp(url) : ((await (await fetch(url)).json()) as Resp);
  if (d.resultCode !== 'success') throw new Error(d.resultCode);
  return d.result?.areas ?? [];
}

const DIR: Record<string, number> = { '1': 1, '2': 1, '3': 0, '4': -1, '5': -1 };
const fmt2 = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export type LiveIndex = { name: string; value: string; change: string; ratio: string; dir: number; open: boolean; at: string };

/** 코스피·코스닥·코스피200 지수 (지수 값은 100배로 오므로 나눈다) */
export async function fetchLiveIndices(): Promise<LiveIndex[] | null> {
  try {
    const areas = await realtime('SERVICE_INDEX:KOSPI,KOSDAQ,KPI200');
    const names: Record<string, string> = { KOSPI: '코스피', KOSDAQ: '코스닥', KPI200: '코스피 200' };
    const at = new Date().toISOString();
    const list = (areas[0]?.datas ?? []).map((x) => ({
      name: names[String(x.cd)] ?? String(x.cd),
      value: fmt2(Number(x.nv) / 100),
      change: fmt2(Math.abs(Number(x.cv)) / 100),
      ratio: Math.abs(Number(x.cr)).toFixed(2),
      dir: DIR[String(x.rf)] ?? 0,
      open: x.ms === 'OPEN',
      at,
    }));
    return list.length ? list : null;
  } catch {
    return null;
  }
}

/** 종목 현재가 (원) */
export async function fetchLivePrices(codes: string[]): Promise<Record<string, number> | null> {
  if (!codes.length) return null;
  try {
    const out: Record<string, number> = {};
    // 한 번에 너무 많이 묻지 않게 50개씩
    for (let i = 0; i < codes.length; i += 50) {
      const areas = await realtime(`SERVICE_ITEM:${codes.slice(i, i + 50).join(',')}`);
      for (const x of areas[0]?.datas ?? []) out[String(x.cd)] = Number(x.nv) || 0;
    }
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

/** 지수·코인 한 칸 (표시용 글자) */
export type Quote = { name: string; value: string; change: string; ratio: string; dir: number; open: boolean; at?: string };
/** 금·은: 1g 값(원)과 등락률 */
export type Metal = { name: string; gram: number; ratio: string; dir: number; at: string; note: string };

const MI = 'https://m.stock.naver.com/front-api/marketIndex/productDetail';
const num = (v: unknown) => Number(String(v ?? '').replace(/,/g, '')) || 0;
const abs = (v: unknown) => String(v ?? '').replace(/^-/, '');

/** 미국 지수(S&P 500·나스닥). 웹에서는 못 부르는 주소라 휴대폰 앱에서만 실시간 */
export async function fetchLiveUS(): Promise<Quote[] | null> {
  if (Platform.OS === 'web') return null;
  try {
    const d = await (await fetch('https://polling.finance.naver.com/api/realtime/worldstock/index/.INX,.IXIC')).json();
    const names: Record<string, string> = { '.INX': 'S&P 500', '.IXIC': '나스닥' };
    const list = (d.datas ?? []).map((x: Record<string, any>) => ({
      name: names[x.reutersCode] ?? x.indexName, value: x.closePrice, change: abs(x.compareToPreviousClosePrice), ratio: abs(x.fluctuationsRatio),
      dir: DIR[String(x.compareToPreviousPrice?.code)] ?? 0, open: x.marketStatus === 'OPEN', at: x.localTradedAt,
    }));
    return list.length ? list : null;
  } catch {
    return null;
  }
}

/** 원화 금액을 '1억 4,325만'처럼 짧게 */
export const shortWon = (n: number) => {
  const eok = Math.floor(n / 1e8), man = Math.round((n % 1e8) / 1e4);
  return eok ? `${eok}억${man ? ` ${man.toLocaleString('ko-KR')}만` : ''}` : `${man.toLocaleString('ko-KR')}만`;
};

/** 비트코인(업비트 원화). 업비트는 웹에서도 바로 부를 수 있어 웹·휴대폰 모두 실시간 */
export async function fetchLiveBtc(): Promise<Quote | null> {
  try {
    const [x] = await (await fetch('https://api.upbit.com/v1/ticker?markets=KRW-BTC')).json();
    if (!x?.trade_price) return null;
    const dir = x.change === 'RISE' ? 1 : x.change === 'FALL' ? -1 : 0;
    return { name: '비트코인', value: shortWon(x.trade_price), change: shortWon(Math.abs(x.signed_change_price)), ratio: Math.abs(x.signed_change_rate * 100).toFixed(2),
      dir, open: true, at: new Date(x.trade_timestamp ?? Date.now()).toISOString() };
  } catch {
    return null;
  }
}

/**
 * 금·은 1g 값(원). 금은 국내 금 시세(KRX), 은은 국제 은 시세(달러/온스)를 환율로 바꿔 계산.
 * 웹에서는 못 부르는 주소라 휴대폰 앱에서만 실시간
 */
export async function fetchLiveMetals(): Promise<Metal[] | null> {
  if (Platform.OS === 'web') return null;
  try {
    const get = async (cat: string, code: string) => (await (await fetch(`${MI}?category=${cat}&reutersCode=${code}`)).json()).result;
    const [gold, silver, fx] = await Promise.all([get('metals', 'M04020000'), get('metals', 'SIcv1'), get('exchange', 'FX_USDKRW')]);
    const d = (x: Record<string, any>) => DIR[String(x.fluctuationsType?.code)] ?? 0;
    return [
      { name: '금', gram: num(gold.closePrice), ratio: abs(gold.fluctuationsRatio), dir: d(gold), at: gold.localTradedAt, note: '국내 금 시세' },
      { name: '은', gram: Math.round((num(silver.closePrice) * num(fx.closePrice)) / 31.1035), ratio: abs(silver.fluctuationsRatio), dir: d(silver), at: silver.localTradedAt, note: '국제 시세·환율 환산' },
    ];
  } catch {
    return null;
  }
}
