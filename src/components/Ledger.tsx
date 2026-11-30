import * as Clipboard from 'expo-clipboard';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { fmtD, won } from '../logic/format';
import { parseDate, toISO } from '../logic/schedule';
import { IN_CATEGORIES, OUT_CATEGORIES, parseMany, splitMessages, type Tx, type TxType } from '../logic/sms';
import { newId, useStore } from '../store';
import { useTheme } from '../theme';
import { DateField } from './DateField';
import { CenterModal, ErrorText } from './Forms';
import { Btn, Card, Field, Input, MoneyInput, Row, Seg } from './ui';

export const monthKeyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** 그 달의 수입·지출 합계와 분류별 지출 */
export function useMonthSummary(month: string) {
  const { txs } = useStore();
  return useMemo(() => {
    const list = txs.filter((x) => x.date.startsWith(month)).sort((a, b) => (b.date + (b.time ?? '')).localeCompare(a.date + (a.time ?? '')));
    const income = list.filter((x) => x.type === 'in').reduce((t, x) => t + x.amount, 0);
    const spend = list.filter((x) => x.type === 'out').reduce((t, x) => t + x.amount, 0);
    const byCat = new Map<string, number>();
    list.filter((x) => x.type === 'out').forEach((x) => byCat.set(x.category, (byCat.get(x.category) ?? 0) + x.amount));
    const cats = [...byCat.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    return { list, income, spend, cats };
  }, [txs, month]);
}

/** 이번 달 수입·지출 요약 (가계부 화면·홈 화면에서 같이 씀) */
export function MonthTotals({ month, compact }: { month: string; compact?: boolean }) {
  const t = useTheme();
  const { income, spend, cats } = useMonthSummary(month);
  const left = income - spend;
  const max = cats[0]?.[1] ?? 1;
  return (
    <View style={{ gap: 14 }}>
      {/* 금액이 잘리지 않게 한 줄에 하나씩 */}
      <View style={{ backgroundColor: t.bg, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 14 }}>
        {([['수입', income, t.ok, '+'], ['지출', spend, t.up, '−'], ['남은 돈', left, left >= 0 ? t.fg : t.up, '']] as const).map(([k, v, c, sg], i) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingVertical: 6, borderTopWidth: i === 2 ? 1 : 0, borderTopColor: t.line }}>
            <Text style={{ color: t.muted, fontSize: 13 }}>{k}</Text>
            <Text testID={`ledger-${k}`} style={{ color: c, fontSize: i === 2 ? 17 : 15, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{sg && v ? sg : ''}{won(Math.abs(v))}{i === 2 && v < 0 ? ' 부족' : ''}</Text>
          </View>
        ))}
      </View>
      {cats.length > 0 && (
        <View style={{ gap: 8 }}>
          {cats.slice(0, compact ? 3 : 8).map(([c, v]) => (
            <View key={c} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: t.fg, fontSize: 13 }}>{c}</Text>
                <Text style={{ color: t.muted, fontSize: 13, fontVariant: ['tabular-nums'] }}>{won(v)} · {spend ? Math.round((v / spend) * 100) : 0}%</Text>
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: t.track, overflow: 'hidden' }}>
                <View style={{ height: 6, width: `${(v / max) * 100}%`, backgroundColor: t.up }} />
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/** 날짜별 내역 목록 */
export function TxList({ list, onEdit }: { list: Tx[]; onEdit: (x: Tx) => void }) {
  const t = useTheme();
  const days = useMemo(() => {
    const m = new Map<string, Tx[]>();
    list.forEach((x) => m.set(x.date, [...(m.get(x.date) ?? []), x]));
    return [...m.entries()];
  }, [list]);
  if (!list.length) return <Card><Text style={{ color: t.muted, textAlign: 'center', paddingVertical: 8 }}>이 달 내역이 없어요</Text></Card>;
  return (
    <Card style={{ padding: 0 }}>
      {days.map(([day, items], di) => {
        const d = parseDate(day)!;
        const net = items.reduce((s, x) => s + (x.type === 'in' ? x.amount : -x.amount), 0);
        return (
          <View key={day} style={di ? { borderTopWidth: 1, borderTopColor: t.line } : undefined}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, paddingHorizontal: 20 }}>
              <Text style={{ color: t.muted, fontSize: 12 }}>{d.getMonth() + 1}월 {d.getDate()}일 {'일월화수목금토'[d.getDay()]}요일</Text>
              <Text style={{ color: t.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>{net >= 0 ? '+' : '−'}{won(Math.abs(net))}</Text>
            </View>
            {items.map((x) => { const refund = x.type === 'out' && x.amount < 0; const plus = x.type === 'in' || refund; return (
              <Pressable key={x.id} testID={`tx-${x.id}`} onPress={() => onEdit(x)} accessibilityRole="button"
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 20, opacity: pressed ? 0.6 : 1 })}>
                <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: x.type === 'in' ? 'rgba(31,157,85,0.14)' : 'rgba(217,69,43,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: x.type === 'in' ? t.ok : t.up }}>{x.category.slice(0, 2)}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text numberOfLines={1} style={{ color: t.fg, fontSize: 15 }}>{x.memo || x.category}</Text>
                  <Text numberOfLines={2} style={{ color: t.muted, fontSize: 12 }}>
                    {[refund ? '승인취소' : x.category, x.time, x.from, x.source === 'sms' ? '문자' : null].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <Text style={{ color: plus ? t.ok : t.fg, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                  {plus ? '+' : '−'}{won(Math.abs(x.amount))}
                </Text>
              </Pressable>
            ); })}
          </View>
        );
      })}
    </Card>
  );
}

/* ---------------------------- 직접 추가·수정 ---------------------------- */

type Draft = { type: TxType; amount: number | null; date: string; category: string; memo: string };

export function TxForm({ visible, editing, onClose, month, onSaved }: { visible: boolean; editing: Tx | null; onClose: () => void; month?: string; onSaved?: (date: string) => void }) {
  const t = useTheme();
  const { now, saveTx, removeTx } = useStore();
  const [f, setF] = useState<Draft>({ type: 'out', amount: null, date: '', category: '식비', memo: '' });
  const [error, setError] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setF(editing ? { type: editing.type, amount: Math.abs(editing.amount), date: editing.date, category: editing.category, memo: editing.memo }
      : { type: 'out', amount: null, date: month && month !== toISO(now).slice(0, 7) ? `${month}-01` : toISO(now), category: '식비', memo: '' });
    setError(''); setConfirmDel(false);
  }, [visible, editing, now]);

  const set = (p: Partial<Draft>) => { setF((x) => ({ ...x, ...p })); setError(''); };
  const cats = f.type === 'in' ? IN_CATEGORIES : OUT_CATEGORIES;

  const submit = () => {
    if (!f.amount) return setError('금액을 입력해 주세요');
    if (!f.date) return setError('날짜를 선택해 주세요');
    const sign = editing && editing.amount < 0 ? -1 : 1; // 취소 내역은 음수 유지
    saveTx({ ...(editing ?? { id: newId(), source: 'manual' as const }), type: f.type, amount: sign * f.amount, date: f.date, category: f.category, memo: f.memo.trim() });
    onSaved?.(f.date);
    onClose();
  };

  const footer = confirmDel ? (
    <>
      <Btn title="취소" onPress={() => setConfirmDel(false)} />
      <Btn testID="confirm-delete" title="정말 삭제" kind="danger" onPress={() => { if (editing) removeTx(editing.id); onClose(); }} />
    </>
  ) : (
    <>
      {editing && <Btn testID="delete" title="삭제" kind="danger" onPress={() => setConfirmDel(true)} />}
      <Btn testID="cancel" title="취소" onPress={onClose} />
      <Btn testID="save" title="저장" kind="primary" onPress={submit} />
    </>
  );

  return (
    <CenterModal testID="tx-form" visible={visible} onClose={onClose} title={editing ? '내역 수정' : '내역 추가'} footer={footer}>
      <Seg fill testID="tx-type" value={f.type} onChange={(type) => set({ type, category: type === 'in' ? '월급' : '식비' })}
        options={[{ key: 'out', label: '지출' }, { key: 'in', label: '수입' }]} />
      <Row>
        <Field label="금액(원)"><MoneyInput testID="tx-amount" value={f.amount} onChange={(amount) => set({ amount })} placeholder="0" /></Field>
        <Field label="날짜"><DateField testID="tx-date" value={f.date} onChange={(date) => set({ date })} /></Field>
      </Row>
      <Field label={f.type === 'in' ? '보낸 곳·내용' : '사용한 곳·내용'}>
        <Input testID="tx-memo" value={f.memo} onChangeText={(memo) => set({ memo })} placeholder={f.type === 'in' ? '예: 회사 급여' : '예: 스타벅스'} />
      </Field>
      <Field label="분류">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {cats.map((c) => {
            const on = c === f.category;
            return (
              <Pressable key={c} testID={`cat-${c}`} onPress={() => set({ category: c })}
                style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 99, backgroundColor: on ? t.accent : t.bg }}>
                <Text style={{ color: on ? t.accentFg : t.fg, fontSize: 13 }}>{c}</Text>
              </Pressable>
            );
          })}
        </View>
      </Field>
      <ErrorText>{error}</ErrorText>
    </CenterModal>
  );
}

/* ---------------------------- 문자 붙여넣기 ---------------------------- */

export function SmsImport({ visible, onClose, onDone, initialText }: { visible: boolean; onClose: () => void; onDone: (added: number, month?: string) => void; initialText?: string }) {
  const t = useTheme();
  const { now, addTxs, txs } = useStore();
  const [text, setText] = useState('');
  useEffect(() => { if (visible) setText(initialText ?? ''); }, [visible, initialText]);
  const parsed = useMemo(() => (text.trim() ? parseMany(text, now) : []), [text, now]);
  const total = useMemo(() => (text.trim() ? splitMessages(text).length : 0), [text]);
  const have = useMemo(() => new Set(txs.map((x) => x.key)), [txs]);
  const seen = new Set<string>();
  const rows = parsed.map((x) => { const dup = have.has(x.key) || seen.has(x.key ?? ''); seen.add(x.key ?? ''); return { ...x, dup }; });
  const fresh = rows.filter((x) => !x.dup).length;
  const foreign = /USD|EUR|JPY|달러|해외/.test(text) && parsed.length < total;

  const add = () => {
    const n = addTxs(parsed.map(({ canceled: _c, ...x }) => ({ ...x, id: newId() })));
    onDone(n, parsed[0]?.date.slice(0, 7));
    onClose();
  };

  const footer = (
    <>
      <Btn testID="cancel" title="취소" onPress={onClose} />
      <Btn testID="sms-add" title={fresh ? `${fresh}건 추가` : '추가'} kind={fresh ? 'primary' : 'plain'} onPress={() => fresh && add()} />
    </>
  );

  return (
    <CenterModal testID="sms-import" visible={visible} onClose={onClose} title="문자로 추가" footer={footer}>
      <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
        카드 승인·은행 입출금 문자를 복사해서 붙여 넣으세요. 여러 개를 한 번에 붙여 넣어도 돼요(문자 사이에 빈 줄).
      </Text>
      <Input testID="sms-text" value={text} onChangeText={setText} multiline placeholder={'[Web발신]\n신한카드(1234)승인 홍*동 12,500원(일시불)11/29 12:34 스타벅스'}
        style={{ height: 140, paddingTop: 10, textAlignVertical: 'top', fontSize: 14 }} />
      {text.trim() !== '' && (
        <View style={{ backgroundColor: t.bg, borderRadius: 12, padding: 12, gap: 8 }}>
          {!parsed.length ? (
            <Text style={{ color: t.up, fontSize: 13 }}>결제나 입금 문자를 찾지 못했어요. 금액과 '승인'·'입금' 같은 말이 들어 있는지 확인해 주세요.{/USD|EUR|JPY|달러|해외/.test(text) ? ' 해외 결제처럼 원화가 아닌 금액은 아직 못 읽어요.' : ''}</Text>
          ) : rows.map((x, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Text style={{ color: t.muted, fontSize: 12, width: 72 }}>{fmtD(parseDate(x.date)!).slice(5)} {x.time ?? ''}</Text>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text numberOfLines={1} style={{ color: x.dup ? t.muted : t.fg, fontSize: 13 }}>{x.memo || '(내용 없음)'}</Text>
                {/* 분류와 표시는 따로 한 줄: 가게 이름이 길어도 '이미 있음'·'취소'가 보이게 */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                  <Text style={{ color: t.muted, fontSize: 11 }}>{x.category}</Text>
                  {x.canceled && <Text style={{ color: t.ok, fontSize: 11, fontWeight: '700' }}>승인취소</Text>}
                  {x.dup && <Text testID="sms-dup" style={{ color: t.warn, fontSize: 11, fontWeight: '700' }}>이미 있음 · 건너뜀</Text>}
                </View>
              </View>
              <Text style={{ color: x.type === 'in' || x.amount < 0 ? t.ok : t.fg, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                {x.type === 'in' || x.amount < 0 ? '+' : '−'}{won(Math.abs(x.amount))}
              </Text>
            </View>
          ))}
          {parsed.length > 0 && parsed.length < total && (
            <Text style={{ color: t.warn, fontSize: 12 }}>{total - parsed.length}개는 결제·입금 문자가 아니라서 건너뛰어요{foreign ? ' (해외 결제처럼 원화가 아닌 금액은 아직 못 읽어요)' : ''}</Text>
          )}
          {rows.length > 0 && !fresh && <Text style={{ color: t.warn, fontSize: 12 }}>모두 이미 가계부에 있는 문자예요</Text>}
        </View>
      )}
    </CenterModal>
  );
}

/* ---------------------------- 자동으로 받기 안내 ---------------------------- */

export const WEB_SMS_URL = 'https://amerikwano.github.io/asset-app/sms?text=';
export const APP_SMS_URL = 'assetapp://sms?text=';
export const SHORTCUT_URL = 'https://amerikwano.github.io/asset-app/sms-to-ledger.shortcut';

export function AutoGuide() {
  const t = useTheme();
  const [open, setOpen] = useState<'ios' | 'android' | null>(null);
  const [copied, setCopied] = useState(false);
  const step = (n: number, s: string) => (
    <View key={n} style={{ flexDirection: 'row', gap: 8 }}>
      <Text style={{ color: t.muted, fontSize: 13, width: 16 }}>{n}.</Text>
      <Text style={{ flex: 1, color: t.fg, fontSize: 13, lineHeight: 19 }}>{s}</Text>
    </View>
  );
  const url = Platform.OS === 'web' ? WEB_SMS_URL : APP_SMS_URL;
  const [copiedKey, setCopiedKey] = useState('');
  const makeSentence = `단축어 입력으로 받은 텍스트를 URL 인코딩하고, 텍스트 동작에 ${url} 를 쓰고 바로 뒤에 인코딩된 텍스트를 붙인 다음, 그 텍스트로 URL 열기를 해줘`;
  const linkSentence = "'승인' 또는 '입금'이 들어간 문자 메시지를 받으면 묻지 않고 즉시, 받은 메시지 내용을 입력으로 넘겨서 '문자를 가계부에' 단축어를 실행해줘";
  const copyBox = (id: string, text: string) => (
    <View style={{ backgroundColor: t.bg, borderRadius: 10, padding: 10, gap: 6 }}>
      <Text selectable testID={`${id}-text`} style={{ color: t.muted, fontSize: 12, lineHeight: 18 }}>{text}</Text>
      <Pressable testID={id} onPress={async () => { await Clipboard.setStringAsync(text); setCopiedKey(id); }}
        style={{ alignSelf: 'flex-start', backgroundColor: t.accent, borderRadius: 8, paddingVertical: 11, paddingHorizontal: 14 }}>
        <Text style={{ color: t.accentFg, fontSize: 13, fontWeight: '700' }}>{copiedKey === id ? '복사했어요' : '문장 복사'}</Text>
      </Pressable>
    </View>
  );
  const head = (s: string) => <Text style={{ color: t.fg, fontSize: 14, fontWeight: '700', marginTop: 6 }}>{s}</Text>;
  return (
    <Card style={{ gap: 10 }}>
      <Text style={{ color: t.fg, fontSize: 16, fontWeight: '700' }}>문자 오면 자동으로 채우기</Text>
      <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
        휴대폰 자동화 기능이 카드·은행 문자를 받으면 이 앱 주소로 문자를 넘겨줘요. 앱이 열리면서 내역이 바로 추가되고, 같은 문자는 두 번 들어가지 않아요.
      </Text>
      <View>
        <Seg testID="guide" value={open ?? ('none' as never)} onChange={(k) => setOpen((x) => (x === k ? null : k))}
          options={[{ key: 'ios', label: '아이폰' }, { key: 'android', label: '안드로이드' }]} fill />
      </View>
      {open === 'ios' && (
        <View style={{ gap: 6 }}>
          <Text style={{ color: t.muted, fontSize: 12 }}>{"iOS 17 이상. 어렵다면 위의 '복사한 문자 추가'만 써도 돼요."}</Text>
          {head("① '문자를 가계부에' 단축어 만들기")}
          <Pressable testID="get-shortcut" onPress={() => Linking.openURL(SHORTCUT_URL)}
            style={{ alignSelf: 'flex-start', backgroundColor: t.accent, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14 }}>
            <Text style={{ color: t.accentFg, fontSize: 14, fontWeight: '700' }}>단축어 받기</Text>
          </Pressable>
          {step(1, "버튼을 누르고 '단축어 추가'를 누르세요. 이름이 '문자를 가계부에'로 들어가요.")}
          {step(2, "버튼으로 안 되면: 아래 문장을 복사 → '단축어' 앱 오른쪽 위 '+' → '단축어 설명' 칸에 붙여넣으세요.")}
          {copyBox('copy-make', makeSentence)}
          {step(3, "문장으로 만들었다면 이름을 꼭 바꾸세요: 위쪽 제목 옆 '⌄' → '이름 변경' → '문자를 가계부에'.")}
          {head('② 문자와 연결하기 (자동화)')}
          {step(1, "아래 문장을 복사 → '단축어' 앱 오른쪽 위 '+' → '단축어 설명' 칸에 붙여넣으세요.")}
          {copyBox('copy-link', linkSentence)}
          {step(2, "만들어지면 '편집'에서 '문자를 가계부에 실행' 옆 '⌄'를 눌러 '입력'이 '단축어 입력'인지 확인하세요.")}
          {head('③ 홈 화면 아이콘')}
          {step(1, "문자는 Safari로 열려서 Safari에 저장돼요. Safari 공유 버튼 → '홈 화면에 추가'에서 '웹 앱으로 열기'를 끄고 추가하면 아이콘도 Safari로 열려요.")}
          {step(2, "전에 쓰던 홈 화면 앱 데이터는 홈 맨 아래 '백업·복원'으로 옮기세요.")}
        </View>
      )}
      {open === 'android' && (
        <View style={{ gap: 6 }}>
          {step(1, "Play 스토어에서 'MacroDroid'(무료)를 설치하세요.")}
          {step(2, "매크로 추가 → 트리거 'SMS 수신' → 내용에 '승인' 또는 '입금' 포함으로 정하세요.")}
          {step(3, "액션 'URL 열기(웹사이트 열기)'에 아래 주소를 넣고 끝에 매직 텍스트 '[sms_message]'를 붙이세요(URL 인코딩 켜기).")}
          {step(4, '카드 문자가 오면 앱이 열리면서 가계부에 추가돼요.')}
        </View>
      )}
      {open === 'android' && (
        <View style={{ backgroundColor: t.bg, borderRadius: 10, padding: 10, gap: 4 }}>
          <Text style={{ color: t.muted, fontSize: 12 }}>넘겨줄 주소</Text>
          <Pressable testID="copy-sms-url" onPress={async () => { await Clipboard.setStringAsync(url); setCopied(true); }}
            style={{ alignSelf: 'flex-start', backgroundColor: t.accent, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12, marginTop: 2 }}>
            <Text style={{ color: t.accentFg, fontSize: 13, fontWeight: '700' }}>{copied ? '복사했어요' : '주소 복사'}</Text>
          </Pressable>
          <Text selectable testID="sms-url" style={{ color: t.fg, fontSize: 13, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) }}>{url}</Text>
          {Platform.OS !== 'web' && (
            <Text style={{ color: t.muted, fontSize: 12 }}>설치한 앱이 없으면(Expo Go로 쓰는 중) 웹 주소를 쓰세요: {WEB_SMS_URL}</Text>
          )}
        </View>
      )}
    </Card>
  );
}
