// 실행: npm test  (Node 22 이상)
import assert from 'node:assert/strict';
import { loanInfo, recInfo } from './schedule.ts';

const now = new Date(2026, 10, 29); // 2026-11-29

// 청년도약계좌: 2024-06-25 시작, 5년, 월 70만원 → 오늘까지 30회, 만기까지 60회
let i = recInfo({ amt: 0, monthly: 700000, day: 25, start: '2024-06-25', end: '2029-06-25' }, now);
assert.equal(i.paid, 30);
assert.equal(i.totalN, 60);
assert.equal(i.balance, 21_000_000);
assert.equal(i.maturity, 42_000_000);
assert.equal(i.next?.getMonth(), 11);

// 한 달 건너뛰면 잔액과 만기 원금이 한 달 치 줄어든다
i = recInfo({ amt: 0, monthly: 700000, day: 25, start: '2024-06-25', end: '2029-06-25', skips: ['2025-03'] }, now);
assert.equal(i.paid, 29);
assert.equal(i.balance, 20_300_000);
assert.equal(i.maturity, 41_300_000);

// 31일 납입은 짧은 달에 말일로
i = recInfo({ amt: 0, monthly: 1, day: 31, start: '2026-01-31', end: '2026-04-30' }, now);
assert.equal(i.paid, 3);

// 만기 없음 + 시작 전 금액
i = recInfo({ amt: 1_000_000, monthly: 200000, day: 10, start: '2024-12-10' }, now);
assert.equal(i.paid, 24);
assert.equal(i.balance, 5_800_000);
assert.equal(i.maturity, null);

// 대출: 1,200만원, 월 50만원 → 11회 상환, 650만원 남음, 24회에 끝
let l = loanInfo({ principal: 12_000_000, monthly: 500000, day: 15, start: '2026-01-10', end: '' }, now);
assert.equal(l.paid, 11);
assert.equal(l.balance, 6_500_000);
assert.equal(l.totalN, 24);

// 만기에 남는 금액은 일시상환
l = loanInfo({ principal: 12_000_000, monthly: 300000, day: 15, start: '2026-01-10', end: '2027-01-10' }, now);
assert.equal(l.lumpAtEnd, 8_400_000);

// 일시상환 대출은 잔액 그대로
l = loanInfo({ principal: 50_000_000, monthly: 0, day: 1, start: '2025-01-01', end: '2027-01-01' }, now);
assert.equal(l.balance, 50_000_000);

// 건너뛰면 총 횟수도 줄어 진행률이 100%에 닿는다
i = recInfo({ amt: 0, monthly: 500000, day: 31, start: '2026-01-31', end: '2027-01-31', skips: ['2026-03'] }, now);
assert.equal(i.paid, 9);
assert.equal(i.totalN, 11);

// 시작일이 미래면 다음 납입일은 시작일
i = recInfo({ amt: 0, monthly: 100000, day: 10, start: '2027-03-10' }, now);
assert.equal(i.next?.getTime(), new Date(2027, 2, 10).getTime());
assert.equal(i.paid, 0);

// 만기가 지난 대출은 부채 0
l = loanInfo({ principal: 1_000_000, monthly: 0, day: 1, start: '2025-01-01', end: '2026-06-01' }, now);
assert.equal(l.balance, 0);
assert.equal(l.done, true);
l = loanInfo({ principal: 3_000_000, monthly: 100000, day: 1, start: '2026-01-01', end: '2026-07-01' }, now);
assert.equal(l.balance, 0);
assert.equal(l.totalN, 6); // 만기일(7/1)은 상환일이 아님

console.log('schedule tests passed');
