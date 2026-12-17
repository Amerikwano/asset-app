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

export type LiveGold = { name: string; value: string; unit: string; change: string; ratio: string; dir: number; open: boolean; at: string };

/**
 * 금 시세 (국내 금 원/g, 국제 금 달러/온스). 이 주소는 JSONP가 없어 웹에서는 못 부르므로
 * 휴대폰 앱에서만 실시간으로 받고, 웹은 배포 때 저장한 market.json 값을 쓴다.
 */
export async function fetchLiveGold(): Promise<LiveGold[] | null> {
  if (Platform.OS === 'web') return null;
  try {
    const out: LiveGold[] = [];
    for (const [code, name] of [['M04020000', '국내 금'], ['GCcv1', '국제 금']]) {
      const r = await fetch(`https://m.stock.naver.com/front-api/marketIndex/productDetail?category=metals&reutersCode=${code}`);
      const d = (await r.json()).result;
      out.push({ name, value: d.closePrice, unit: d.unit, change: String(d.fluctuations).replace(/^-/, ''), ratio: String(d.fluctuationsRatio).replace(/^-/, ''),
        dir: DIR[String(d.fluctuationsType?.code)] ?? 0, at: d.localTradedAt, open: d.marketStatus === 'OPEN' });
    }
    return out;
  } catch {
    return null;
  }
}
