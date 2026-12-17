// 팁 탭 '오늘의 시장': 코스피·코스닥 지수, 금 시세, 주요 증시 뉴스를 public/market.json으로 저장한다.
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

// 금 시세: 국내 금(KRX, 원/g)·국제 금(COMEX, 달러/온스)
const gold = [];
for (const [code, name] of [['M04020000', '국내 금'], ['GCcv1', '국제 금']]) {
  try {
    const d = (await get(`https://m.stock.naver.com/front-api/marketIndex/productDetail?category=metals&reutersCode=${code}`)).result;
    gold.push({ name, value: d.closePrice, unit: d.unit, change: String(d.fluctuations).replace(/^-/, ''), ratio: String(d.fluctuationsRatio).replace(/^-/, ''),
      dir: DIR[d.fluctuationsType?.code] ?? 0, at: d.localTradedAt, open: d.marketStatus === 'OPEN' });
  } catch (e) { console.warn(String(e)); }
}

const raw = await get('https://m.stock.naver.com/api/news/list?category=mainnews&page=1&pageSize=8');
const fmt = (dt) => `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)} ${dt.slice(8, 10)}:${dt.slice(10, 12)}`;
const news = raw.map((n) => ({
  title: n.tit, summary: (n.subcontent ?? '').trim().slice(0, 120), press: n.ohnm, time: fmt(n.dt),
  url: `https://n.news.naver.com/mnews/article/${n.oid}/${n.aid}`,
}));
if (!indices.length && !news.length) throw new Error('시장 정보를 하나도 받지 못했어요');

const kst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
writeFileSync(new URL('../public/market.json', import.meta.url), JSON.stringify({ updated: kst, indices, gold, news }, null, 1));
console.log(`market.json: 지수 ${indices.length}개, 금 ${gold.length}개, 뉴스 ${news.length}개 (${kst})`);
