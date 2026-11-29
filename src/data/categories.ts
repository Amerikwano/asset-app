export type CatKey = 'cash' | 'pension' | 'stock';
export type SubKey = 'deposit' | 'cma' | 'irp' | 'dc' | 'isa' | 'general';

export type Category = { key: CatKey; name: string; subs: { key: SubKey; name: string }[] };

export const CATS: Category[] = [
  { key: 'cash', name: '현금', subs: [{ key: 'deposit', name: '예·적금' }, { key: 'cma', name: 'CMA·파킹' }] },
  { key: 'pension', name: '연금', subs: [{ key: 'irp', name: 'IRP' }, { key: 'dc', name: '퇴직연금 DC' }] },
  { key: 'stock', name: '주식', subs: [{ key: 'isa', name: 'ISA' }, { key: 'general', name: '일반 계좌' }] },
];

export const SUB_NAME: Record<SubKey, string> = Object.fromEntries(
  CATS.flatMap((c) => c.subs.map((s) => [s.key, s.name])),
) as Record<SubKey, string>;

export const CAT_OF: Record<SubKey, CatKey> = Object.fromEntries(
  CATS.flatMap((c) => c.subs.map((s) => [s.key, c.key])),
) as Record<SubKey, CatKey>;
