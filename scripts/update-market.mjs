// 팁 탭 '오늘의 시장': 코스피·코스닥·미국 지수, 비트코인, 금·은 시세, 주요 증시 뉴스를 public/market.json으로 저장한다.
// 실행: node scripts/update-market.mjs   (GitHub Actions가 매일 실행)
import { writeFileSync } from 'node:fs';

const H = { headers: { 'user-agent': 'Mozilla/5.0' } };
const get = async (u) => { const r = await fetch(u, H); if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`); return r.json(); };
const DIR = { 1: 1, 2: 1, 3: 0, 4: -1, 5: -1 }; // 네이버: 1 상한, 2 상승, 3 보합, 4 하한, 5 하락

const indices = [];
for (const [code, name] of [['KOSPI', '코스피'], ['KOSDAQ', '코스닥'], ['KPI200', '코스피 200']]) {
  try {
    const d = await get(`https://m.stock.naver.com/api/index/${code}/basic`);
    const dir = DIR[d.compareToPreviousPrice?.code] ?? 0;
    indices.push({ name, value: d.closePrice, change: d.compareToPreviousClosePrice.replace(/^-/, ''), ratio: d.fluctuationsRatio.replace(/^-/, ''), dir, at: d.localTradedAt, open: d.marketStatus === 'OPEN' });
  } catch (e) { console.warn(String(e)); }
}

// 미국 지수(S&P 500·나스닥)
const us = [];
try {
  const d = await get('https://polling.finance.naver.com/api/realtime/worldstock/index/.INX,.IXIC');
  const names = { '.INX': 'S&P 500', '.IXIC': '나스닥' };
  for (const x of d.datas ?? []) us.push({ name: names[x.reutersCode] ?? x.indexName, value: x.closePrice, change: String(x.compareToPreviousClosePrice).replace(/^-/, ''),
    ratio: String(x.fluctuationsRatio).replace(/^-/, ''), dir: DIR[x.compareToPreviousPrice?.code] ?? 0, open: x.marketStatus === 'OPEN', at: x.localTradedAt });
} catch (e) { console.warn(String(e)); }

// 비트코인(업비트 원화)
const shortWon = (n) => { const eok = Math.floor(n / 1e8), man = Math.round((n % 1e8) / 1e4); return eok ? `${eok}억${man ? ` ${man.toLocaleString('ko-KR')}만` : ''}` : `${man.toLocaleString('ko-KR')}만`; };
let btc;
try {
  const [x] = await get('https://api.upbit.com/v1/ticker?markets=KRW-BTC');
  btc = { name: '비트코인', value: shortWon(x.trade_price), change: shortWon(Math.abs(x.signed_change_price)), ratio: Math.abs(x.signed_change_rate * 100).toFixed(2),
    dir: x.change === 'RISE' ? 1 : x.change === 'FALL' ? -1 : 0, open: true, at: new Date(x.trade_timestamp).toISOString() };
} catch (e) { console.warn(String(e)); }

// 금·은 1g 값(원): 금은 국내 금(KRX), 은은 국제 은(달러/온스)을 환율로 환산
const metals = [];
try {
  const mi = async (cat, code) => (await get(`https://m.stock.naver.com/front-api/marketIndex/productDetail?category=${cat}&reutersCode=${code}`)).result;
  const n = (v) => Number(String(v).replace(/,/g, '')) || 0;
  const [g, sv, fx] = [await mi('metals', 'M04020000'), await mi('metals', 'SIcv1'), await mi('exchange', 'FX_USDKRW')];
  metals.push({ name: '금', gram: n(g.closePrice), ratio: String(g.fluctuationsRatio).replace(/^-/, ''), dir: DIR[g.fluctuationsType?.code] ?? 0, at: g.localTradedAt, note: '국내 금 시세' });
  metals.push({ name: '은', gram: Math.round((n(sv.closePrice) * n(fx.closePrice)) / 31.1035), ratio: String(sv.fluctuationsRatio).replace(/^-/, ''), dir: DIR[sv.fluctuationsType?.code] ?? 0, at: sv.localTradedAt, note: '국제 시세·환율 환산' });
} catch (e) { console.warn(String(e)); }

const raw = await get('https://m.stock.naver.com/api/news/list?category=mainnews&page=1&pageSize=8');
const fmt = (dt) => `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)} ${dt.slice(8, 10)}:${dt.slice(10, 12)}`;
const news = raw.map((n) => ({
  title: n.tit, summary: (n.subcontent ?? '').trim().slice(0, 120), press: n.ohnm, time: fmt(n.dt),
  url: `https://n.news.naver.com/mnews/article/${n.oid}/${n.aid}`,
}));
if (!indices.length && !news.length) throw new Error('시장 정보를 하나도 받지 못했어요');

const kst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
writeFileSync(new URL('../public/market.json', import.meta.url), JSON.stringify({ updated: kst, indices, us, btc, metals, news }, null, 1));
console.log(`market.json: 지수 ${indices.length}개, 미국 ${us.length}개, 금·은 ${metals.length}개, 비트코인 ${btc ? 1 : 0}, 뉴스 ${news.length}개 (${kst})`);
