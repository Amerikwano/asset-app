export const won = (n: number) => Math.round(n).toLocaleString('ko-KR') + '원';
export const man = (n: number) => (n >= 1e4 && n % 1e4 === 0 ? (n / 1e4).toLocaleString('ko-KR') + '만원' : won(n));
export const short = (n: number): string =>
  n < 0
    ? '−' + short(-n)
    : n >= 1e12
    ? (n / 1e12).toFixed(2).replace(/\.?0+$/, '') + '조원'
    : n >= 1e8
    ? (n / 1e8).toFixed(2).replace(/\.?0+$/, '') + '억원'
    : n >= 1e4
      ? Math.round(n / 1e4).toLocaleString('ko-KR') + '만원'
      : won(n);
export const ym = (d: Date) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
export const fmtD = (d: Date) => `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
export const signed = (n: number) => (n > 0 ? '+' : '') + n.toLocaleString('ko-KR');
