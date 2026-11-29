// 실행: npm test
import assert from 'node:assert/strict';
import { guessCategory, parseMany, parseSms } from './sms.ts';

const now = new Date(2026, 10, 29);
const p = (s: string) => {
  const r = parseSms(s, now);
  assert.ok(r, '읽혀야 함: ' + s);
  return { ...r, category: guessCategory(r.memo, r.type) };
};

// 신한카드 한 줄
let r = p('[Web발신]\n신한카드(1234)승인 홍*동 12,500원(일시불)11/29 12:34 스타벅스 누적1,234,567원');
assert.equal(r.type, 'out'); assert.equal(r.amount, 12500); assert.equal(r.date, '2026-11-29'); assert.equal(r.time, '12:34');
assert.equal(r.memo, '스타벅스'); assert.equal(r.category, '카페·간식');

// KB국민카드 여러 줄
r = p('[Web발신]\nKB국민카드1234승인\n홍*동님\n38,000원 일시불\n11/28 19:02\n배달의민족\n누적512,300원');
assert.equal(r.amount, 38000); assert.equal(r.date, '2026-11-28'); assert.equal(r.memo, '배달의민족'); assert.equal(r.category, '식비');

// 삼성카드
r = p('[Web발신]\n삼성1234승인 홍*동\n55,000원 일시불\n11/27 10:11 쿠팡\n누적1,100,000원');
assert.equal(r.amount, 55000); assert.equal(r.memo, '쿠팡'); assert.equal(r.category, '쇼핑');

// 현대카드 할부
r = p('[Web발신]\n현대카드 승인\n홍*동\n360,000원 3개월\n11/20 15:40\n이마트\n누적 2,000,000원');
assert.equal(r.amount, 360000); assert.equal(r.memo, '이마트');

// 승인 취소 → 음수
r = p('[Web발신]\n신한카드(1234)승인취소 홍*동 12,500원(일시불)11/29 13:00 스타벅스');
assert.equal(r.amount, -12500); assert.equal(r.canceled, true);

// 은행 입금: 월급
r = p('[Web발신]\n[신한은행] 11/25 09:00\n입금 3,200,000원\n(주)한빛전자급여\n잔액 5,000,000원');
assert.equal(r.type, 'in'); assert.equal(r.amount, 3200000); assert.equal(r.category, '월급');

// 농협 입금 한 줄
r = p('[Web발신]\n농협 입금300,000원 11/25 10:12 351-****-1234 부모급여 잔액1,300,000원');
assert.equal(r.type, 'in'); assert.equal(r.amount, 300000); assert.equal(r.category, '지원금');

// KB 은행 입금 (금액만 있는 줄)
r = p('[KB]11/20 14:30\n123456**789\n아동수당\n입금\n100,000\n잔액2,100,000');
assert.equal(r.type, 'in'); assert.equal(r.amount, 100000); assert.equal(r.date, '2026-11-20'); assert.equal(r.category, '지원금');

// 출금
r = p('[Web발신]\n[하나]11/26 08:00 출금 500,000원 관리비 잔액 1,000,000원');
assert.equal(r.type, 'out'); assert.equal(r.amount, 500000); assert.equal(r.category, '주거·통신');

// 지난해 문자 (오늘보다 미래 달이면 작년)
r = p('신한카드(1234)승인 홍*동 9,000원(일시불)12/30 08:00 GS25');
assert.equal(r.date, '2025-12-30');

// 결제 문자가 아닌 것
assert.equal(parseSms('[Web발신]\n인증번호 [123456]을 입력해 주세요', now), null);
assert.equal(parseSms('(광고) 11월 혜택 안내', now), null);

// 여러 개 붙여넣기
const many = parseMany('[Web발신]\n신한카드(1234)승인 홍*동 12,500원(일시불)11/29 12:34 스타벅스 누적1,234,567원\n\n[Web발신]\n삼성1234승인 홍*동\n55,000원 일시불\n11/27 10:11 쿠팡\n누적1,100,000원', now);
assert.equal(many.length, 2);

// 6차 테스트에서 나온 문자들
r = p('[Web발신]\n[신한은행] 11/25 09:00\n입금 3,200,000원\n(주)한빛전자급여\n잔액 5,000,000원');
assert.equal(r.memo, '(주)한빛전자급여');
r = p('[Web발신]\n농협 입금300,000원 11/25 10:12 351-****-1234 부모급여 잔액1,300,000원');
assert.equal(r.memo, '부모급여');
r = p('[KB]11/24 18:30 123456**789 출금 1,000,000원 김집주인 월세 잔액2,000,000원');
assert.equal(r.memo, '김집주인 월세'); assert.equal(r.category, '주거·통신');
r = p('[신한은행] 11/26 09:00 출금 55,000원 SKT통신요금 잔액 800,000원');
assert.equal(r.memo, 'SKT통신요금');
r = p('[국민은행] 11/20 이자 입금 1,234원 잔액 100,000원');
assert.equal(r.memo, '이자'); assert.equal(r.category, '이자·배당');
r = p('[토스뱅크] 김철수님이 50,000원을 보냈어요');
assert.equal(r.type, 'in'); assert.equal(r.amount, 50000); assert.equal(r.memo, '김철수');
r = p('[KB]11/20 14:30\n123456**789\n아동수당\n입금\n100,000\n잔액2,100,000');
assert.equal(r.memo, '아동수당');

// 12차: 연도 붙은 날짜, 시간 없는 문자, 하이마트
r = p('[Web발신]\n신한카드(1234)승인 홍*동 30,000원(일시불)2026/11/20 15:20 올리브영 누적100,000원');
assert.equal(r.date, '2026-11-20'); assert.equal(r.memo, '올리브영');
r = p('삼성카드 승인 15,000원 2026.11.20 교보문고');
assert.equal(r.date, '2026-11-20'); assert.equal(r.memo, '교보문고');
r = p('KB국민카드 승인 9,900원 일시불 11/28 다이소 누적 50,000원');
assert.equal(r.memo, '다이소');
r = p('현대카드 승인 890,000원 일시불 11/27 14:00 롯데하이마트');
assert.equal(r.category, '쇼핑');

console.log('sms tests passed');
