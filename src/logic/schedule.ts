/**
 * 매달 납입·상환 계산.
 * 설정(월 금액, 매달 며칠, 시작일, 만기일)만 저장하고, 오늘 날짜까지 지난 납입일을 세서 잔액을 구한다.
 * 그래서 앱을 안 켠 달이 있어도 빠지는 달 없이 자동으로 반영된다. 이자는 계산하지 않는다.
 */
import type { SubKey } from '../data/categories';
import type { Holding } from './stocks';

export type Asset = {
  id: string;
  name: string;
  inst: string;
  sub: SubKey;
  kind: 'fixed' | 'rec';
  /** fixed: 현재 잔액, rec: 시작 전에 이미 있던 금액 */
  amt: number;
  monthly?: number;
  day?: number;
  start?: string;
  end?: string;
  /** 건너뛴 달 'YYYY-MM' */
  skips?: string[];
  /** 저축·환급형 보험: 낸 돈 중 돌려받는 비율(%) */
  refund?: number;
  /** 주식: 보유 종목. 있으면 amt = 예수금 + 종목 평가금액(앱을 열 때 현재가로 다시 계산) */
  holdings?: Holding[];
  /** 주식: 예수금(현금) */
  cash?: number;
  /** 주식: 현재가 기준 시각 */
  priced?: string;
  /** '예시로 채워 보기'로 넣은 항목 */
  sample?: boolean;
};

export type Loan = {
  id: string;
  name: string;
  inst: string;
  principal: number;
  /** 0이면 만기 일시상환 */
  monthly: number;
  day: number;
  start: string;
  end: string;
};

export type Schedule = { monthly: number; day: number; start: string; end?: string; skips?: string[] };
export type Payment = { date: Date; key: string; amt: number; skipped: boolean };

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const today = () => startOfDay(new Date());

export function parseDate(s?: string): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const lastDay = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
/** 그 달의 납입일. 31일로 정했는데 30일까지인 달이면 말일 */
export const payDate = (y: number, m: number, day: number) => new Date(y, m, Math.min(day, lastDay(y, m)));

/** 시작일부터 upto(포함)까지의 납입일 목록. 만기일 당일은 돈을 받는 날이라 넣지 않는다 */
export function payments(s: Schedule, upto: Date | null): Payment[] {
  const start = parseDate(s.start);
  if (!start || !upto || !s.day) return [];
  const end = parseDate(s.end);
  const skips = s.skips ?? [];
  const out: Payment[] = [];
  for (let y = start.getFullYear(), m = start.getMonth(); out.length < 1200; m++) {
    if (m > 11) { m = 0; y++; }
    const d = payDate(y, m, s.day);
    if (d > upto || (end && d >= end)) break;
    if (d >= start) out.push({ date: d, key: monthKey(d), amt: s.monthly, skipped: skips.includes(monthKey(d)) });
  }
  return out;
}

export function recInfo(a: Pick<Asset, 'amt' | 'monthly' | 'day' | 'start' | 'end' | 'skips'>, now: Date) {
  const s: Schedule = { monthly: a.monthly ?? 0, day: a.day ?? 1, start: a.start ?? '', end: a.end, skips: a.skips };
  const past = payments(s, now);
  const paid = past.filter((p) => !p.skipped).length;
  const end = parseDate(a.end);
  // 만기까지 실제로 납입할 횟수 (건너뛴 달 제외) → 진행률이 100%에 닿을 수 있게
  const allPaid = end ? payments(s, end).filter((p) => !p.skipped).length : null;
  const balance = (a.amt || 0) + s.monthly * paid;
  const maturity = allPaid != null ? (a.amt || 0) + s.monthly * allPaid : null;
  const thisMonth = payDate(now.getFullYear(), now.getMonth(), s.day);
  const start = parseDate(a.start);
  // 시작일이 미래여도 첫 납입일을 찾을 수 있게, 오늘과 시작일 중 늦은 날부터 두 달 뒤까지 본다
  const from = start && start > now ? start : now;
  const next = payments(s, new Date(from.getFullYear(), from.getMonth() + 2, 0)).find((p) => p.date > now && !p.skipped)?.date ?? null;
  return {
    past,
    paid,
    totalN: allPaid,
    balance,
    maturity,
    ended: !!end && end < now,
    thisMonth,
    activeThisMonth: !!start && thisMonth >= start && (!end || thisMonth < end),
    doneThisMonth: thisMonth <= now,
    skippedThisMonth: (a.skips ?? []).includes(monthKey(thisMonth)),
    dday: end ? Math.round((end.getTime() - now.getTime()) / 864e5) : null,
    next,
  };
}

/** 보장형 보험: 돌려받지 않는 돈이라 자산에 넣지 않는다 */
export const isCover = (a: Pick<Asset, 'sub'>) => a.sub === 'ins_cover';

export function balanceOf(a: Asset, now: Date) {
  if (isCover(a)) return 0;
  if (a.kind !== 'rec') return a.amt;
  const b = recInfo(a, now).balance;
  return a.sub === 'ins_save' ? Math.round((b * (a.refund ?? 100)) / 100) : b;
}

export function loanInfo(l: Pick<Loan, 'principal' | 'monthly' | 'day' | 'start' | 'end'>, now: Date) {
  const m = l.monthly || 0;
  const end = parseDate(l.end);
  const needN = m > 0 ? Math.ceil(l.principal / m) : 0;
  // 만기일 당일은 상환일로 세지 않는다 (자산과 같은 규칙). 만기일이 지나면 남은 금액은 일시상환된 것으로 본다
  const sched = m > 0 ? payments({ monthly: m, day: l.day, start: l.start, end: l.end }, new Date(9999, 0, 1)).slice(0, needN) : [];
  const past = sched.filter((p) => p.date <= now);
  const matured = !!end && end <= now;
  const balance = matured ? 0 : Math.max(0, l.principal - m * past.length);
  const thisPay = sched.find((p) => p.key === monthKey(now)) ?? null;
  return {
    paid: past.length,
    totalN: sched.length,
    balance,
    finish: sched.length ? sched[sched.length - 1].date : null,
    /** 만기에 한 번에 갚을 금액 */
    lumpAtEnd: end ? Math.max(0, l.principal - m * sched.length) : 0,
    thisPay,
    done: balance <= 0,
    doneThisMonth: !!thisPay && thisPay.date <= now,
  };
}
