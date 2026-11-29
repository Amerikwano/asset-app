// 코스피·코스닥 종목과 ETF 목록 + 마지막 종가를 public/stocks.json으로 저장한다.
// 앱의 종목 검색 목록과, 웹(브라우저는 네이버 증권을 직접 못 불러옴)의 현재가로 쓴다.
// 실행: node scripts/update-stocks.mjs   (GitHub Actions가 배포할 때마다 실행)
import { writeFileSync } from 'node:fs';

const BASE = 'https://m.stock.naver.com/api/stocks';
// ETF를 먼저 받아야 코스피 목록에 섞인 ETF가 'ETF'로 표시된다
const LISTS = [['ETF', `${BASE}/etf`], ['KOSPI', `${BASE}/marketValue/KOSPI`], ['KOSDAQ', `${BASE}/marketValue/KOSDAQ`]];
const num = (s) => Number(String(s ?? '').replace(/[^0-9.]/g, '')) || 0;

const items = [];
for (const [market, url] of LISTS) {
  for (let page = 1; page < 100; page++) {
    const r = await fetch(`${url}?page=${page}&pageSize=100`, { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error(`${market} ${page}: HTTP ${r.status}`);
    const { stocks = [] } = await r.json();
    for (const s of stocks) items.push([s.itemCode, s.stockName, market, num(s.closePrice)]);
    if (stocks.length < 100) break;
  }
}
if (items.length < 1000) throw new Error(`종목이 너무 적어요: ${items.length}`);
const seen = new Set();
const out = items.filter(([c]) => !seen.has(c) && seen.add(c));
const kst = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
writeFileSync(new URL('../public/stocks.json', import.meta.url), JSON.stringify({ updated: kst, items: out }));
console.log(`stocks.json: ${out.length}개 (${kst})`);
