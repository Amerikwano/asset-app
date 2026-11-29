export type CatKey = 'cash' | 'pension' | 'stock' | 'insurance';
export type SubKey = 'deposit' | 'cma' | 'irp' | 'dc' | 'isa' | 'general' | 'ins_save' | 'ins_cover';

export type Category = { key: CatKey; name: string; subs: { key: SubKey; name: string }[] };

export const CATS: Category[] = [
  { key: 'cash', name: '현금', subs: [{ key: 'deposit', name: '예·적금' }, { key: 'cma', name: 'CMA·파킹' }] },
  { key: 'pension', name: '연금', subs: [{ key: 'irp', name: 'IRP' }, { key: 'dc', name: '퇴직연금 DC' }] },
  { key: 'stock', name: '주식', subs: [{ key: 'isa', name: 'ISA' }, { key: 'general', name: '일반 계좌' }] },
  // 저축·환급형은 돌려받는 돈이라 자산, 보장형은 자산에서 빼고 매달 나가는 돈으로 본다
  { key: 'insurance', name: '보험', subs: [{ key: 'ins_save', name: '저축·환급형' }, { key: 'ins_cover', name: '보장형' }] },
];

export const SUB_NAME: Record<SubKey, string> = Object.fromEntries(
  CATS.flatMap((c) => c.subs.map((s) => [s.key, s.name])),
) as Record<SubKey, string>;

export const CAT_OF: Record<SubKey, CatKey> = Object.fromEntries(
  CATS.flatMap((c) => c.subs.map((s) => [s.key, c.key])),
) as Record<SubKey, CatKey>;
