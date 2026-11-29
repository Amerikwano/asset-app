/**
 * 카드 승인·은행 입출금 문자를 읽어 가계부 내역으로 바꾼다.
 * 카드사·은행마다 문자 모양이 조금씩 달라서, 정해진 틀 대신 단서(승인/입금/금액/날짜/가게 이름)를 찾아 읽는다.
 */

export type TxType = 'out' | 'in';

export type Tx = {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  type: TxType;
  amount: number;
  category: string;
  memo: string; // 가게 이름이나 보낸 사람
  source: 'sms' | 'manual';
  /** 어느 카드·은행 문자인지 */
  from?: string;
  /** 같은 문자를 두 번 넣지 않기 위한 표시 */
  key?: string;
};

export const OUT_CATEGORIES = ['식비', '카페·간식', '교통', '쇼핑', '생활', '주거·통신', '의료', '육아·교육', '문화·여가', '경조사', '기타'] as const;
export const IN_CATEGORIES = ['월급', '지원금', '용돈', '이자·배당', '환불', '기타수입'] as const;

const ISSUERS = [
  '신한', 'KB국민', '국민', '삼성', '현대', '롯데', '하나', '우리', 'NH농협', '농협', 'BC', '비씨', 'IBK', '기업', '씨티', '카카오뱅크', '카카오페이',
  '토스뱅크', '토스', '케이뱅크', '새마을', '우체국', '수협', '부산', '경남', '광주', '전북', '제주', 'iM', '대구', 'SC', '신협', '저축',
];

/** 가게·보낸 사람 이름으로 분류 짐작 */
const CATEGORY_RULES: [string, RegExp][] = [
  // 지원금을 먼저 본다 ('부모급여', '실업급여'가 월급으로 잡히지 않게)
  ['지원금', /지원금|수당|장려금|부모급여|실업급여|아동수당|양육|보조금|바우처|환급금|재난|청년|국민연금공단|고용노동부|복지/],
  ['월급', /급여|월급|상여|성과급|PAY ?ROLL/i],
  ['이자·배당', /이자|배당|결산/],
  ['환불', /환불|취소환급/],
  ['카페·간식', /스타벅스|커피|카페|투썸|이디야|메가|빽다방|컴포즈|폴바셋|베이커리|파리바게|뚜레쥬르|던킨|배스킨|설빙/],
  ['쇼핑', /하이마트|전자랜드|삼성스토어|LG베스트샵/],
  ['식비', /배달의민족|배민|요기요|쿠팡이츠|식당|김밥|치킨|피자|버거|맥도날드|롯데리아|맘스터치|분식|국밥|한식|중식|일식|고기|마트|이마트|홈플러스|롯데마트|하나로|GS25|CU|세븐일레븐|이마트24|편의점|코스트코|노브랜드|정육|반찬/],
  ['교통', /택시|카카오T|티머니|교통|버스|지하철|코레일|SRT|주유|오일|에너지|GS칼텍스|SK에너지|S-OIL|현대오일|하이패스|주차/],
  ['쇼핑', /쿠팡|11번가|G마켓|지마켓|옥션|SSG|무신사|올리브영|다이소|네이버페이|카카오페이|29CM|지그재그|에이블리|백화점|아울렛|이케아/],
  ['주거·통신', /관리비|도시가스|전기|한전|수도|SKT|KT|LG ?U|통신|인터넷|월세/],
  ['의료', /병원|의원|약국|치과|한의원|안과|소아과|산부인과/],
  ['육아·교육', /학원|유치원|어린이집|키즈|아기|베이비|유아|교육|교재|문구/],
  ['문화·여가', /CGV|메가박스|롯데시네마|넷플릭스|유튜브|멜론|스포티파이|헬스|PT|여행|호텔|숙박|야놀자|여기어때|항공/],
  ['생활', /세탁|미용|헤어|네일|생활|철물/],
];

export function guessCategory(memo: string, type: TxType): string {
  for (const [cat, re] of CATEGORY_RULES) {
    if (!re.test(memo)) continue;
    const isIn = (IN_CATEGORIES as readonly string[]).includes(cat);
    if (isIn === (type === 'in')) return cat;
  }
  return type === 'in' ? '기타수입' : '기타';
}

const pad = (n: number) => String(n).padStart(2, '0');
const toNum = (s: string) => Number(s.replace(/[^0-9]/g, ''));

/** 문자 하나를 읽는다. 결제·입금 문자가 아니면 null. 취소 문자는 amount가 음수 */
export function parseSms(raw: string, now: Date): Omit<Tx, 'id' | 'category'> & { category: string; canceled: boolean } | null {
  const text = raw.replace(/\[Web발신\]|\(광고\)/g, '').replace(/\r/g, '').trim();
  if (!text) return null;
  const flat = text.replace(/\s+/g, ' ');

  const isIn = /입금|입금됨|받으셨|이체입금|급여입금|님이 .*보냈어요/.test(flat) && !/출금|승인|결제|사용/.test(flat.replace(/입금/g, ''));
  const isOut = /승인|결제|사용|출금|체크/.test(flat);
  if (!isIn && !isOut) return null;
  const canceled = /취소|환불/.test(flat) && !isIn;
  const type: TxType = isIn ? 'in' : 'out';

  // 금액: 누적·잔액·한도 금액은 빼고 찾는다
  const cleaned = flat
    .replace(/(누적|잔액|잔고|한도|가능|이용가능|총)\s*:?\s*-?[\d,]+\s*원?/g, ' ')
    .replace(/\d{2,6}[-*]+[\d*-]+/g, ' '); // 계좌·카드 번호
  let amount = 0;
  const withWon = cleaned.match(/([\d]{1,3}(?:,\d{3})+|\d+)\s*원/);
  if (withWon) amount = toNum(withWon[1]);
  if (!amount) {
    const afterKw = cleaned.match(/(?:입금|출금|승인|결제)\s*:?\s*([\d]{1,3}(?:,\d{3})+|\d{3,})/);
    if (afterKw) amount = toNum(afterKw[1]);
  }
  if (!amount) {
    // 은행 문자: 줄 하나에 금액만 있는 경우 ("입금\n3,000,000")
    const lines = text.split('\n').map((l) => l.trim());
    const i = lines.findIndex((l) => /^(입금|출금)$/.test(l));
    if (i >= 0 && lines[i + 1] && /^[\d,]+$/.test(lines[i + 1])) amount = toNum(lines[i + 1]);
  }
  if (!amount) return null;

  // 날짜·시간: MM/DD HH:MM (연도는 오늘 기준, 미래 달이면 작년)
  // 연도가 붙은 날짜(2026/11/20, 2026.11.20)는 연도를 떼고 읽는다
  const dm = flat.replace(/\b20\d{2}[/.-](?=\d{1,2}[/.-]\d{1,2})/g, '').match(/(\d{1,2})[/.-](\d{1,2})\s*(\d{1,2}:\d{2})?/);
  let y = now.getFullYear(), mo = now.getMonth() + 1, d = now.getDate(), time: string | undefined;
  if (dm && +dm[1] >= 1 && +dm[1] <= 12 && +dm[2] >= 1 && +dm[2] <= 31) {
    mo = +dm[1]; d = +dm[2]; time = dm[3];
    if (mo > now.getMonth() + 1) y -= 1;
  } else {
    const tm = flat.match(/(\d{1,2}:\d{2})/);
    if (tm) time = tm[1];
  }
  if (time) time = time.split(':').map((x) => pad(+x)).join(':');

  const from = ISSUERS.find((n) => flat.includes(n)) ?? '';

  return {
    date: `${y}-${pad(mo)}-${pad(d)}`,
    time,
    type,
    amount: canceled ? -amount : amount,
    memo: findMemo(text, type),
    category: '',
    source: 'sms',
    from: from ? from + (/카드|체크/.test(flat) ? '카드' : /은행|뱅크/.test(flat) ? '' : '') : undefined,
    key: flat,
    canceled,
  };
}

/** 가게 이름(지출) 또는 보낸 사람(입금) 찾기 */
function findMemo(text: string, type: TxType): string {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const junk = (l: string) =>
    /^(누적|잔액|잔고|한도|입금|출금|승인|일시불|할부)/.test(l) || /^[\d,]+\s*원?$/.test(l) || /^\[.*\]$/.test(l) ||
    /^\d{2,6}[-*][\d*-]+$/.test(l) || /^\d{1,2}[/.-]\d{1,2}(\s+\d{1,2}:\d{2})?$/.test(l) || /\*/.test(l) && l.length <= 5;

  // 한 줄 문자: 시간 뒤에 오는 글자 (예: "... 11/29 12:34 스타벅스 누적...")
  const one = text.replace(/\n/g, ' ').replace(/\b20\d{2}[/.-](?=\d{1,2}[/.-]\d{1,2})/g, '');
  const afterTime = one.match(/\d{1,2}[/.-]\d{1,2}\s+\d{1,2}:\d{2}\s+(.+?)(?:\s+(?:누적|잔액|잔고)|$)/);
  if (afterTime && !/입금|출금/.test(afterTime[1])) { // 은행 입출금 문자는 아래 규칙으로
    const m = stripRef(afterTime[1].replace(/[\d,]+\s*원.*$/, '')).replace(/\(?(일시불|할부\d*개?월?)\)?/g, '').trim();
    if (m && !/^(입금|출금|승인)/.test(m) && !/^[\d,\s원]+$/.test(m)) return clean(m);
  }
  // 시간 없이 날짜 뒤에 가게 이름이 오는 카드 문자: "... 11/28 가게이름 누적..."
  const afterDate = type === 'out' && !/입금|출금/.test(one) ? one.match(/\d{1,2}[/.-]\d{1,2}\s+([^\d\s][^\n]*?)(?:\s+(?:누적|잔액|잔고)|$)/) : null;
  if (afterDate) {
    const m = clean(stripRef(afterDate[1]));
    if (m) return m;
  }
  // 여러 줄 문자: 의미 있는 줄 중 마지막(카드) 또는 이름처럼 보이는 줄(입금)
  const cands = lines.filter((l) => !junk(l) && !ISSUERS.some((n) => l.startsWith(n) && /승인|카드|은행|뱅크|입금|출금/.test(l)));
  // 토스 등: "김철수님이 50,000원을 보냈어요"
  const sender = one.match(/([^\s\]]+)님이\s/);
  if (sender && /보냈어요/.test(one)) return clean(sender[1]);
  // 은행 한 줄 문자: 금액 뒤 ~ 잔액 앞이 보낸 곳·내용 ("출금 55,000원 SKT통신요금 잔액 …")
  const bank = one.match(/(?:입금|출금)\s*:?\s*[\d,]+\s*원?\s+(.+?)(?:\s+(?:잔액|잔고)\S*.*)?$/);
  if (bank) {
    const m = clean(stripRef(bank[1]));
    if (m && !/^(잔액|잔고)/.test(m)) return m;
  }
  // 금액 앞에 내용이 있는 경우 ("[국민은행] 11/20 이자 입금 1,234원", "[KB]11/20 14:30 123456**789 아동수당 입금 100,000")
  const before = one.match(/(?:\d{1,2}:\d{2}|\d{1,2}[/.]\d{1,2})\s+(.*?)\s*(?:입금|출금)/);
  if (before) {
    const m = clean(stripRef(before[1]));
    if (m) return m;
  }
  return clean(cands[cands.length - 1] ?? '');
}

/** 계좌번호·날짜·시간·[은행] 꼬리표 지우기 */
const stripRef = (s: string) =>
  s.replace(/\[[^\]]*\]/g, ' ').replace(/\d{2,6}[-*]+[\d*-]+/g, ' ').replace(/\d{1,2}[/.]\d{1,2}/g, ' ').replace(/\d{1,2}:\d{2}/g, ' ')
    .replace(/(입금|출금|잔액|잔고)\S*/g, ' ').replace(/\s{2,}/g, ' ').trim();

const clean = (s: string) => {
  let x = s.replace(/[\d,]+\s*원/g, '').replace(/\s*(일시불|할부\s*\d*\s*개?월?)\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  // 짝이 맞는 괄호는 둔다: "(주)한빛전자" 유지, "(일시불" 같은 짝 없는 괄호만 지움
  if (x.startsWith('(') && !x.includes(')')) x = x.slice(1);
  if (x.endsWith(')') && !x.includes('(')) x = x.slice(0, -1);
  return x.trim().slice(0, 40);
};

/** 여러 문자를 한꺼번에 붙여 넣었을 때 문자별로 나눈다 */
export function splitMessages(raw: string): string[] {
  const parts = raw.split(/\n\s*\n|(?=\[Web발신\])/).map((s) => s.trim()).filter(Boolean);
  return parts.length ? parts : [raw];
}

export function parseMany(raw: string, now: Date) {
  return splitMessages(raw)
    .map((m) => parseSms(m, now))
    .filter((x): x is NonNullable<ReturnType<typeof parseSms>> => !!x)
    .map((x) => ({ ...x, category: guessCategory(x.memo, x.type) }));
}
