/**
 * 목표 금액까지 몇 년이 걸리는지 달마다 굴려 보는 시뮬레이션.
 *
 * - 시작: 지금 순자산(자산 − 대출)을 현금(예·적금·CMA) / 연금 / 주식으로 나눠서 시작한다.
 * - 매달: 각 묶음에 기대 수익률(연 %)의 1/12만큼 불어난다.
 * - 매달 모으는 돈:
 *   · 월급과 생활비를 넣었으면 (월급 − 생활비 − 대출 상환액)을 모은다. 그중 매달 납입하는 적금·연금은
 *     각자 묶음으로, 나머지는 현금으로 간다.
 *   · 안 넣었으면 매달 납입하는 적금·연금만 모은다.
 *   · 만기가 지난 적금은 그 돈이 현금으로 계속 모인다고 본다(월급에서 나가던 돈이니까).
 * - 대출은 상환일마다 줄어들어 순자산이 늘어난다.
 */
import { CAT_OF, type CatKey } from '../data/categories.ts';
import { balanceOf, isCover, loanInfo, parseDate, type Asset, type Loan } from './schedule.ts';

export type Goal = {
  name: string;
  amount: number;
  /** 월 실수령액 (없으면 매달 납입만으로 계산) */
  salary: number | null;
  /** 한 달 생활비 */
  spend: number | null;
  /** 기대 연 수익률(%) */
  rates: Record<CatKey, number>;
};

export const DEFAULT_RATES: Record<CatKey, number> = { cash: 3, pension: 4, stock: 6, insurance: 2 };

export type SimInput = { goal: Pick<Goal, 'amount' | 'salary' | 'spend' | 'rates'>; assets: Asset[]; loans: Loan[]; now: Date };

export type SimResult = {
  start: number;
  /** 목표에 닿는 달 (못 닿으면 null) */
  reachedAt: Date | null;
  months: number | null;
  /** 첫 달에 모으는 돈 */
  monthlySave: number;
  recurring: number;
  loanPay: number;
  /** 보장형 보험료 (모으는 돈에서 뺌) */
  coverPay: number;
  /** 그래프용: 한 달마다 순자산 */
  path: { date: Date; net: number }[];
};

const MAX_MONTHS = 50 * 12;

export function simulate({ goal, assets, loans, now }: SimInput): SimResult {
  const bal: Record<CatKey, number> = { cash: 0, pension: 0, stock: 0, insurance: 0 };
  for (const a of assets) bal[CAT_OF[a.sub]] += balanceOf(a, now);
  const debtOf = (d: Date) => loans.reduce((t, l) => t + loanInfo(l, d).balance, 0);
  const sum = () => bal.cash + bal.pension + bal.stock + bal.insurance;
  const start = sum() - debtOf(now);

  const rec = assets.filter((a) => a.kind === 'rec' && a.monthly && !isCover(a));
  const covers = assets.filter((a) => isCover(a) && a.monthly);
  const activeAt = (a: Asset, d: Date) => {
    const s = parseDate(a.start), e = parseDate(a.end);
    return !!s && s <= d && (!e || d < e);
  };
  const loanPayAt = (d: Date) => loans.filter((l) => l.monthly && !loanInfo(l, d).done).reduce((t, l) => t + l.monthly, 0);

  const coverPayAt = (d: Date) => covers.filter((a) => activeAt(a, d)).reduce((t, a) => t + (a.monthly ?? 0), 0);
  const recurringNow = rec.filter((a) => activeAt(a, now)).reduce((t, a) => t + (a.monthly ?? 0), 0);
  const useSalary = goal.salary != null && goal.spend != null;
  const monthlySaveAt = (d: Date) => {
    if (useSalary) return Math.max(0, (goal.salary ?? 0) - (goal.spend ?? 0) - loanPayAt(d) - coverPayAt(d));
    // 월급을 모르면: 지금 매달 넣는 돈이 계속 모인다고 본다
    return recurringNow;
  };

  // 시뮬레이션 안에서 매달 들어오는 돈(대출 상환 전). 대출 상환·만기 일시상환은 줄어든 부채만큼 현금에서 빠진다
  const incomeAt = (d: Date) => (useSalary ? Math.max(0, (goal.salary ?? 0) - (goal.spend ?? 0) - coverPayAt(d)) : recurringNow);

  const path = [{ date: now, net: start }];
  let prevDebt = debtOf(now);
  let reachedAt: Date | null = start >= goal.amount ? now : null;
  let months: number | null = reachedAt ? 0 : null;

  for (let m = 1; m <= MAX_MONTHS && !reachedAt; m++) {
    const d = new Date(now.getFullYear(), now.getMonth() + m, now.getDate());
    // 수익
    (Object.keys(bal) as CatKey[]).forEach((k) => { bal[k] *= 1 + (goal.rates[k] ?? 0) / 100 / 12; });
    // 매달 모으는 돈: 진행 중인 적금·연금은 각자 묶음으로, 나머지는 현금
    let save = incomeAt(d);
    for (const a of rec) {
      if (!activeAt(a, d)) continue;
      const amt = Math.min(save, a.monthly ?? 0);
      bal[CAT_OF[a.sub]] += amt;
      save -= amt;
    }
    bal.cash += save;
    // 이번 달 줄어든 부채(매달 상환 + 만기에 남은 금액)는 모은 돈으로 갚는다 → 만기에 순자산이 튀지 않음
    const debt = debtOf(d);
    bal.cash -= Math.max(0, prevDebt - debt);
    prevDebt = debt;
    const net = sum() - debt;
    path.push({ date: d, net });
    if (net >= goal.amount) { reachedAt = d; months = m; }
  }

  return { start, reachedAt, months, monthlySave: monthlySaveAt(now), recurring: recurringNow, loanPay: loanPayAt(now), coverPay: coverPayAt(now), path };
}

export const durationText = (months: number) => {
  const y = Math.floor(months / 12), m = months % 12;
  return [y ? `${y}년` : '', m ? `${m}개월` : ''].filter(Boolean).join(' ') || '지금';
};
