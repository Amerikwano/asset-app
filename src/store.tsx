import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { load, save } from './storage';
import { today, type Asset, type Loan } from './logic/schedule';
import type { Tx } from './logic/sms';
import type { Goal } from './logic/goal';
import { fetchPrices, holdingsValue, type Prices } from './logic/stocks';

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** 처음 써 볼 때 '예시로 채우기'를 누르면 들어가는 데이터 */
export const SAMPLE_ASSETS: Asset[] = [
  { id: 's1', name: 'NH농협은행', inst: 'NH농협은행', sub: 'deposit', kind: 'fixed', amt: 24_000_000 },
  { id: 's2', name: '청년도약계좌', inst: 'NH농협은행', sub: 'deposit', kind: 'rec', amt: 0, monthly: 700_000, day: 25, start: '2024-06-25', end: '2029-06-25' },
  { id: 's3', name: '케이뱅크', inst: '케이뱅크', sub: 'deposit', kind: 'fixed', amt: 12_500_000 },
  { id: 's4', name: '사회복지공제회', inst: '한국사회복지공제회', sub: 'deposit', kind: 'rec', amt: 0, monthly: 200_000, day: 10, start: '2024-12-10', end: '' },
  { id: 's5', name: '웰뱅적금', inst: '웰컴저축은행', sub: 'deposit', kind: 'rec', amt: 0, monthly: 200_000, day: 5, start: '2025-12-05', end: '2026-12-05' },
  { id: 's6', name: '플러스박스', inst: '케이뱅크', sub: 'cma', kind: 'fixed', amt: 8_300_000 },
  { id: 's7', name: 'KB국민은행 연금', inst: 'KB국민은행', sub: 'irp', kind: 'rec', amt: 10_000_000, monthly: 300_000, day: 20, start: '2025-03-20', end: '' },
  { id: 's8', name: 'KB국민은행 연금', inst: 'KB국민은행', sub: 'dc', kind: 'fixed', amt: 2_800_000 },
  { id: 's9', name: '삼성증권', inst: '삼성증권', sub: 'isa', kind: 'fixed', amt: 120_000 },
];

/** 예시 자산인지: 표시가 있거나(새 방식) 예시와 이름·기관·분류가 같으면(표시 전에 넣은 예시) */
const isSample = (a: Asset) => !!a.sample || SAMPLE_ASSETS.some((s) => s.name === a.name && s.inst === a.inst && s.sub === a.sub && s.kind === a.kind && s.amt === a.amt);

type Store = {
  ready: boolean;
  now: Date;
  assets: Asset[];
  loans: Loan[];
  txs: Tx[];
  goal: Goal | null;
  saveTx: (t: Tx) => void;
  removeTx: (id: string) => void;
  /** 문자에서 읽은 내역 추가. 이미 넣은 문자는 건너뛰고 새로 넣은 개수를 돌려준다 */
  addTxs: (list: Tx[]) => number;
  saveGoal: (g: Goal | null) => void;
  /** 보유 종목 현재가 (앱을 열 때 받음) */
  prices: Prices;
  pricedAt: string;
  /** 종목을 고를 때 아는 가격을 넣어 둠 (이미 받은 실시간 가격은 덮지 않음) */
  addPrices: (p: Prices) => void;
  saveAsset: (a: Asset) => void;
  removeAsset: (id: string) => void;
  saveLoan: (l: Loan) => void;
  removeLoan: (id: string) => void;
  fillSample: () => void;
  /** 예시로 넣은 자산이 있는지 */
  hasSample: boolean;
  clearSample: () => void;
  /** 자산·대출·가계부·목표 모두 지우기 */
  resetAll: () => void;
  /** 백업: 모든 데이터를 글자로 */
  exportData: () => string;
  /** 복원: 자산·대출·목표는 백업으로 바꾸고 가계부는 합친다. 실패하면 null */
  importData: (text: string) => { assets: number; loans: number; txs: number } | null;
};

const Ctx = createContext<Store | null>(null);

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [prices, setPrices] = useState<Prices>({});
  const [pricedAt, setPricedAt] = useState('');
  const [wake, setWake] = useState(0);
  const [now, setNow] = useState(today);

  useEffect(() => {
    (async () => {
      setAssets(await load<Asset[]>('assets', []));
      setLoans(await load<Loan[]>('loans', []));
      setTxs(await load<Tx[]>('txs', []));
      setGoal(await load<Goal | null>('goal', null));
      setReady(true);
    })();
  }, []);

  useEffect(() => { if (ready) save('assets', assets); }, [assets, ready]);
  useEffect(() => { if (ready) save('loans', loans); }, [loans, ready]);
  useEffect(() => { if (ready) save('txs', txs); }, [txs, ready]);
  useEffect(() => { if (ready) save('goal', goal); }, [goal, ready]);

  // 앱을 열 때(그리고 다시 켤 때) 보유 종목 현재가를 받아 주식 자산 금액을 다시 계산
  const codes = [...new Set(assets.flatMap((a) => a.holdings?.filter((h) => !h.manual).map((h) => h.code) ?? []))].sort().join(',');
  useEffect(() => {
    if (!ready || !codes) return;
    let alive = true;
    fetchPrices(codes.split(',')).then((r) => {
      if (!alive || !r) return;
      setPrices((p) => ({ ...p, ...r.prices }));
      setPricedAt(r.at);
      setAssets((list) => list.map((a) => (a.holdings?.length
        ? { ...a, amt: (a.cash ?? 0) + holdingsValue(a.holdings, r.prices), priced: r.at } : a)));
    });
    return () => { alive = false; };
  }, [ready, now, codes, wake]); // wake: 앱을 다시 켤 때마다 현재가 새로

  // 앱을 다시 열면 오늘 날짜로 갱신 → 그사이 지난 납입일이 자동 반영
  useEffect(() => {
    const refresh = () => setNow((prev) => (today().getTime() === prev.getTime() ? prev : today()));
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') { refresh(); setWake((w) => w + 1); } });
    const timer = setInterval(refresh, 60_000);
    return () => { sub.remove(); clearInterval(timer); };
  }, []);

  const value = useMemo<Store>(() => ({
    ready, now, assets, loans, txs, goal,
    saveTx: (t) => setTxs((p) => upsert(p, t)),
    removeTx: (id) => setTxs((p) => p.filter((x) => x.id !== id)),
    addTxs: (list) => {
      const keys = new Set(txs.map((x) => x.key).filter(Boolean));
      const fresh = list.filter((x) => { if (!x.key) return true; if (keys.has(x.key)) return false; keys.add(x.key); return true; });
      if (fresh.length) setTxs((p) => [...p, ...fresh]);
      return fresh.length;
    },
    saveGoal: setGoal,
    prices,
    pricedAt,
    addPrices: (p) => setPrices((x) => ({ ...p, ...x })),
    saveAsset: (a) => setAssets((p) => upsert(p, a)),
    removeAsset: (id) => setAssets((p) => p.filter((x) => x.id !== id)),
    saveLoan: (l) => setLoans((p) => upsert(p, l)),
    removeLoan: (id) => setLoans((p) => p.filter((x) => x.id !== id)),
    fillSample: () => setAssets((p) => [...p.filter((a) => !isSample(a)), ...SAMPLE_ASSETS.map((a) => ({ ...a, id: newId(), sample: true }))]),
    hasSample: assets.some(isSample),
    clearSample: () => setAssets((p) => p.filter((a) => !isSample(a))),
    resetAll: () => { setAssets([]); setLoans([]); setTxs([]); setGoal(null); setPrices({}); },
    exportData: () => JSON.stringify({ app: 'my-assets', v: 1, at: new Date().toISOString(), assets, loans, txs, goal }),
    importData: (text) => {
      let d: { app?: string; assets?: Asset[]; loans?: Loan[]; txs?: Tx[]; goal?: Goal | null };
      try {
        const raw = text.trim();
        d = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
      } catch {
        return null;
      }
      if (d?.app !== 'my-assets' || !Array.isArray(d.assets) || !Array.isArray(d.loans) || !Array.isArray(d.txs)) return null;
      // 모양이 맞는 항목만 (손으로 고친 백업이나 다른 버전 대비)
      const str = (v: unknown) => typeof v === 'string';
      const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
      const okAsset = (a: Asset) => a && str(a.id) && str(a.name) && str(a.inst) && str(a.sub) && (a.kind === 'fixed' || a.kind === 'rec') && num(a.amt);
      const okLoan = (l: Loan) => l && str(l.id) && str(l.name) && num(l.principal);
      const okTx = (x: Tx) => x && str(x.id) && str(x.date) && (x.type === 'in' || x.type === 'out') && num(x.amount) && str(x.memo) && str(x.category);
      if (!d.assets.every(okAsset) || !d.loans.every(okLoan) || !d.txs.every(okTx)) return null;
      if (d.goal != null && typeof d.goal !== 'object') return null;
      const ids = new Set(txs.map((x) => x.id));
      const keys = new Set(txs.map((x) => x.key).filter(Boolean));
      const add: Tx[] = [];
      for (const x of d.txs) {
        if (ids.has(x.id) || (x.key && keys.has(x.key))) continue;
        ids.add(x.id);
        if (x.key) keys.add(x.key);
        add.push(x);
      }
      setAssets(d.assets);
      setLoans(d.loans);
      setGoal(d.goal ?? null);
      setTxs((p) => [...p, ...add]);
      setPrices({});
      setWake((w) => w + 1);
      return { assets: d.assets.length, loans: d.loans.length, txs: add.length };
    },
  }), [ready, now, assets, loans, txs, goal, prices, pricedAt]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider가 필요해요');
  return s;
}
