import type { SubKey } from './categories';

export type InstType = 'bank' | 'net' | 'savings' | 'sec' | 'ins' | 'mutual' | 'card';

/** n: 이름, s: 로고 글자, c: 로고 색, t: 종류, ink: 밝은 로고일 때 글자색 */
export type Institution = { n: string; s: string; c: string; t: InstType; ink?: string };

export const INSTITUTIONS: Institution[] = [
  { n: 'KB국민은행', s: 'KB', c: '#e9b200', t: 'bank', ink: '#1b1b1b' },
  { n: '신한은행', s: '신한', c: '#0046ff', t: 'bank' },
  { n: '우리은행', s: '우리', c: '#0067ac', t: 'bank' },
  { n: '하나은행', s: '하나', c: '#009490', t: 'bank' },
  { n: 'NH농협은행', s: '농협', c: '#1f9d55', t: 'bank' },
  { n: 'IBK기업은행', s: 'IBK', c: '#0d4ea2', t: 'bank' },
  { n: 'SC제일은행', s: 'SC', c: '#0473ea', t: 'bank' },
  { n: '씨티은행', s: '씨티', c: '#056dae', t: 'bank' },
  { n: 'iM뱅크', s: 'iM', c: '#00a5a8', t: 'bank' },
  { n: '부산은행', s: '부산', c: '#d71f28', t: 'bank' },
  { n: '경남은행', s: '경남', c: '#c8102e', t: 'bank' },
  { n: '광주은행', s: '광주', c: '#0055a5', t: 'bank' },
  { n: '전북은행', s: '전북', c: '#00489a', t: 'bank' },
  { n: '제주은행', s: '제주', c: '#ef7d00', t: 'bank', ink: '#1b1b1b' },
  { n: '수협은행', s: '수협', c: '#0072bc', t: 'bank' },
  { n: '우체국', s: '우체', c: '#e2231a', t: 'bank' },
  { n: '새마을금고', s: 'MG', c: '#0b5aa8', t: 'bank' },
  { n: '신협', s: '신협', c: '#0068b7', t: 'bank' },
  { n: '카카오뱅크', s: '카카', c: '#fee500', t: 'net', ink: '#1b1b1b' },
  { n: '케이뱅크', s: 'K', c: '#1e2340', t: 'net' },
  { n: '토스뱅크', s: '토스', c: '#0064ff', t: 'net' },
  { n: 'SBI저축은행', s: 'SBI', c: '#1d3f8f', t: 'savings' },
  { n: 'OK저축은행', s: 'OK', c: '#ff6600', t: 'savings' },
  { n: '웰컴저축은행', s: '웰컴', c: '#d6266e', t: 'savings' },
  { n: '페퍼저축은행', s: '페퍼', c: '#e4002b', t: 'savings' },
  { n: '삼성증권', s: '삼성', c: '#1a4fa0', t: 'sec' },
  { n: '미래에셋증권', s: '미래', c: '#f58220', t: 'sec' },
  { n: '한국투자증권', s: '한투', c: '#7b4b2a', t: 'sec' },
  { n: 'KB증권', s: 'KB', c: '#e9b200', t: 'sec', ink: '#1b1b1b' },
  { n: 'NH투자증권', s: 'NH', c: '#0a8a4f', t: 'sec' },
  { n: '키움증권', s: '키움', c: '#c4007a', t: 'sec' },
  { n: '신한투자증권', s: '신한', c: '#0046ff', t: 'sec' },
  { n: '토스증권', s: '토스', c: '#0064ff', t: 'sec' },
  { n: '하나증권', s: '하나', c: '#009490', t: 'sec' },
  { n: '대신증권', s: '대신', c: '#e60012', t: 'sec' },
  { n: '삼성생명', s: '삼성', c: '#1a4fa0', t: 'ins' },
  { n: '한화생명', s: '한화', c: '#f37321', t: 'ins' },
  { n: '교보생명', s: '교보', c: '#1c4e9d', t: 'ins' },
  { n: '미래에셋생명', s: '미래', c: '#f58220', t: 'ins' },
  { n: '신한라이프', s: '신한', c: '#0046ff', t: 'ins' },
  { n: 'NH농협생명', s: '농협', c: '#1f9d55', t: 'ins' },
  { n: '흥국생명', s: '흥국', c: '#e4002b', t: 'ins' },
  { n: '동양생명', s: '동양', c: '#f39800', t: 'ins', ink: '#1b1b1b' },
  { n: 'AIA생명', s: 'AIA', c: '#d31145', t: 'ins' },
  { n: '라이나생명', s: '라이나', c: '#0a3d7a', t: 'ins' },
  { n: '삼성화재', s: '삼성', c: '#1a4fa0', t: 'ins' },
  { n: '현대해상', s: '현대', c: '#f37021', t: 'ins' },
  { n: 'DB손해보험', s: 'DB', c: '#00854a', t: 'ins' },
  { n: 'KB손해보험', s: 'KB', c: '#e9b200', t: 'ins', ink: '#1b1b1b' },
  { n: '메리츠화재', s: '메리츠', c: '#c8102e', t: 'ins' },
  { n: '한화손해보험', s: '한화', c: '#f37321', t: 'ins' },
  { n: '롯데손해보험', s: '롯데', c: '#e60012', t: 'ins' },
  { n: '우체국보험', s: '우체', c: '#e2231a', t: 'ins' },
  { n: '한국사회복지공제회', s: '한국', c: '#8a8f99', t: 'mutual' },
  { n: '군인공제회', s: '군인', c: '#4b5d3a', t: 'mutual' },
  { n: '교직원공제회', s: '교직', c: '#2b6cb0', t: 'mutual' },
  { n: '과학기술인공제회', s: '과기', c: '#3a7bd5', t: 'mutual' },
  { n: '현대카드', s: '현대', c: '#1b1b1b', t: 'card' },
  { n: '삼성카드', s: '삼성', c: '#1a4fa0', t: 'card' },
  { n: '신한카드', s: '신한', c: '#0046ff', t: 'card' },
  { n: '현대캐피탈', s: '현캐', c: '#002c5f', t: 'card' },
];

export const TYPE_NAME: Record<InstType, string> = {
  bank: '은행', net: '인터넷은행', savings: '저축은행', sec: '증권사', ins: '보험사', mutual: '공제회', card: '카드·캐피탈',
};

export type PickerGroup = SubKey | 'loan';

/** 분류마다 고를 수 있는 기관 종류 (앞에 있는 종류가 먼저 보임) */
export const ALLOW: Record<PickerGroup, InstType[]> = {
  deposit: ['bank', 'net', 'savings', 'mutual'],
  cma: ['net', 'bank', 'sec'],
  irp: ['bank', 'sec', 'ins'],
  dc: ['bank', 'sec', 'ins'],
  isa: ['sec', 'bank'],
  general: ['sec'],
  ins_save: ['ins', 'mutual', 'bank'],
  ins_cover: ['ins', 'mutual'],
  loan: ['bank', 'net', 'savings', 'ins', 'card'],
};

export const instOf = (name: string) => INSTITUTIONS.find((i) => i.n === name);
