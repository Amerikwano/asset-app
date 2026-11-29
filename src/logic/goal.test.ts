// 실행: npm test
import assert from 'node:assert/strict';
import { DEFAULT_RATES, durationText, simulate } from './goal.ts';
import type { Asset } from './schedule.ts';

const now = new Date(2026, 10, 29);
const noRate = { cash: 0, pension: 0, stock: 0 };

// 1,000만원에서 시작, 월급 300 − 생활비 200 = 월 100만원, 수익률 0 → 1억까지 90개월
const cash: Asset = { id: 'a', name: '통장', inst: '', sub: 'deposit', kind: 'fixed', amt: 10_000_000 };
let r = simulate({ goal: { amount: 100_000_000, salary: 3_000_000, spend: 2_000_000, rates: noRate }, assets: [cash], loans: [], now });
assert.equal(r.start, 10_000_000);
assert.equal(r.months, 90);
assert.equal(r.monthlySave, 1_000_000);
assert.equal(durationText(90), '7년 6개월');

// 이미 넘었으면 지금
r = simulate({ goal: { amount: 5_000_000, salary: null, spend: null, rates: noRate }, assets: [cash], loans: [], now });
assert.equal(r.months, 0);

// 월급을 모르면 매달 납입하는 적금만 모은다 (월 50만원, 만기 없음)
const rec: Asset = { id: 'b', name: '적금', inst: '', sub: 'deposit', kind: 'rec', amt: 0, monthly: 500_000, day: 25, start: '2026-01-25' };
r = simulate({ goal: { amount: 20_000_000, salary: null, spend: null, rates: noRate }, assets: [rec], loans: [], now });
assert.equal(r.start, 5_500_000); // 11회 납입
assert.equal(r.recurring, 500_000);
assert.equal(r.months, 29); // (2,000만 − 550만) / 50만 = 29

// 수익률이 있으면 더 빨리 닿는다
const fast = simulate({ goal: { amount: 100_000_000, salary: 3_000_000, spend: 2_000_000, rates: DEFAULT_RATES }, assets: [cash], loans: [], now });
assert.ok(fast.months! < 90);

// 대출 상환은 모으는 돈에서 빠지지만 부채가 줄어 순자산은 그대로 늘어난다
r = simulate({
  goal: { amount: 20_000_000, salary: 3_000_000, spend: 2_000_000, rates: noRate },
  assets: [cash],
  loans: [{ id: 'l', name: '대출', inst: '', principal: 5_000_000, monthly: 500_000, day: 15, start: '2026-11-15', end: '' }],
  now,
});
assert.equal(r.start, 10_000_000 - 4_500_000);
assert.equal(r.loanPay, 500_000);
assert.equal(r.monthlySave, 500_000);
assert.ok(r.months! > 0 && r.months! <= 15);

// 못 닿는 목표
r = simulate({ goal: { amount: 1e13, salary: null, spend: null, rates: noRate }, assets: [cash], loans: [], now });
assert.equal(r.reachedAt, null);

console.log('goal tests passed');
