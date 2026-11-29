import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SUB_NAME, type SubKey } from '../data/categories';
import { ALLOW, instOf } from '../data/institutions';
import { fmtD, won } from '../logic/format';
import { loanInfo, recInfo, toISO, type Asset, type Loan } from '../logic/schedule';
import { newId, useStore } from '../store';
import { useTheme } from '../theme';
import { DateField } from './DateField';
import { CategoryPanel, DayPanel, InstitutionPanel } from './Pickers';
import { Btn, Field, Input, Logo, MoneyInput, Preview, Row, Seg, SelectButton } from './ui';

/** 화면 가운데에 뜨는 팝업. 내용이 길면 화면 높이까지 늘어나고 그 안에서 스크롤 */
export function CenterModal({ visible, onClose, title, children, footer, testID }: {
  visible: boolean; onClose: () => void; title: string; children: ReactNode; footer: ReactNode; testID?: string;
}) {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable onPress={onClose} accessibilityLabel="닫기"
          style={{ flex: 1, backgroundColor: t.scrim, justifyContent: 'center', alignItems: 'center',
            paddingTop: inset.top + 16, paddingBottom: inset.bottom + 16, paddingHorizontal: 16 }}>
          <Pressable testID={testID} onPress={() => {}} style={{ width: '100%', maxWidth: 440, maxHeight: '100%', backgroundColor: t.card, borderRadius: 20, overflow: 'hidden' }}>
            <ScrollView contentContainerStyle={{ padding: 18, gap: 10 }} keyboardShouldPersistTaps="handled" bounces={false}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: t.fg }}>{title}</Text>
              {children}
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>{footer}</View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function ErrorText({ children }: { children?: string }) {
  const t = useTheme();
  return children ? <Text testID="form-error" style={{ color: t.up, fontSize: 13 }}>{children}</Text> : null;
}

function InstButtonContent({ inst }: { inst: string }) {
  const t = useTheme();
  if (!inst) return null;
  return (
    <>
      <Logo inst={inst} size={26} />
      <Text numberOfLines={1} style={{ flex: 1, fontSize: 16, color: t.fg }}>{inst}</Text>
    </>
  );
}

/* ------------------------------ 자산 ------------------------------ */

type AssetDraft = {
  name: string; inst: string; sub: SubKey; kind: 'fixed' | 'rec';
  amt: number | null; init: number | null; monthly: number | null; day: number; start: string; end: string; skips: string[];
};
const emptyAsset: AssetDraft = { name: '', inst: '', sub: 'deposit', kind: 'fixed', amt: null, init: null, monthly: null, day: 25, start: '', end: '', skips: [] };

export function AssetForm({ editing, visible, onClose }: { editing: Asset | null; visible: boolean; onClose: () => void }) {
  const t = useTheme();
  const { now, saveAsset, removeAsset } = useStore();
  const [f, setF] = useState<AssetDraft>(emptyAsset);
  const [panel, setPanel] = useState<'sub' | 'inst' | 'day' | null>(null);
  const [histOpen, setHistOpen] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    const a = editing;
    setF(a ? {
      name: a.name, inst: a.inst, sub: a.sub, kind: a.kind,
      amt: a.kind === 'fixed' ? a.amt : null, init: a.kind === 'rec' && a.amt ? a.amt : null,
      monthly: a.monthly ?? null, day: a.day ?? 25, start: a.start ?? '', end: a.end ?? '', skips: a.skips ?? [],
    } : emptyAsset);
    setPanel(null); setHistOpen(false); setConfirmDel(false); setError('');
  }, [visible, editing]);

  const set = (p: Partial<AssetDraft>) => { setF((x) => ({ ...x, ...p })); setError(''); };
  const toggle = (p: typeof panel) => setPanel((x) => (x === p ? null : p));

  const pickSub = (sub: SubKey) => {
    // 새 분류에 없는 기관이면 선택을 풀어 줌
    const i = instOf(f.inst);
    const inst = i && !ALLOW[sub].includes(i.t) ? '' : f.inst;
    set({ sub, inst });
    setPanel(inst ? null : 'inst'); // 기관이 비었으면 바로 다시 고르게
  };

  const sched = { amt: f.init ?? 0, monthly: f.monthly ?? 0, day: f.day, start: f.start, end: f.end, skips: f.skips };
  const badRange = !!f.end && !!f.start && f.end < f.start;
  const info = f.kind === 'rec' && f.start && f.monthly && !badRange ? recInfo(sched, now) : null;

  const submit = () => {
    if (!f.name.trim()) return setError('이름을 입력해 주세요');
    if (!f.inst) { setPanel('inst'); return setError('기관을 선택해 주세요'); }
    if (f.kind === 'fixed' && f.amt == null) return setError('현재 잔액을 입력해 주세요');
    if (f.kind === 'rec') {
      if (!f.monthly) return setError('월 납입액을 입력해 주세요');
      if (!f.start) return setError('시작일을 선택해 주세요');
      if (badRange) return; // 안내는 바로 위 미리보기에 이미 나와 있음
    }
    const base = { id: editing?.id ?? newId(), name: f.name.trim(), inst: f.inst, sub: f.sub };
    saveAsset(f.kind === 'fixed'
      ? { ...base, kind: 'fixed', amt: f.amt ?? 0 }
      : { ...base, kind: 'rec', amt: f.init ?? 0, monthly: f.monthly ?? 0, day: f.day, start: f.start, end: f.end, skips: f.skips });
    onClose();
  };

  const footer = confirmDel ? (
    <>
      <Btn title="취소" onPress={() => setConfirmDel(false)} />
      <Btn testID="confirm-delete" title="정말 삭제" kind="danger" onPress={() => { if (editing) removeAsset(editing.id); onClose(); }} />
    </>
  ) : (
    <>
      {editing && <Btn testID="delete" title="삭제" kind="danger" onPress={() => setConfirmDel(true)} />}
      <Btn testID="cancel" title="취소" onPress={onClose} />
      <Btn testID="save" title="저장" kind="primary" onPress={submit} />
    </>
  );

  return (
    <CenterModal testID="asset-form" visible={visible} onClose={onClose} title={editing ? '자산 수정' : '자산 추가'} footer={footer}>
      <Field label="이름">
        <Input testID="name" value={f.name} onChangeText={(name) => set({ name })} placeholder="예: 청년도약계좌" />
      </Field>
      <Row>
        <Field label="분류">
          <SelectButton testID="sub-button" open={panel === 'sub'} onPress={() => toggle('sub')}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: t.chart[f.sub] }} />
            <Text style={{ fontSize: 16, color: t.fg }}>{SUB_NAME[f.sub]}</Text>
          </SelectButton>
        </Field>
        <Field label="기관">
          <SelectButton testID="inst-button" open={panel === 'inst'} onPress={() => toggle('inst')} placeholder="기관 선택">
            {f.inst ? <InstButtonContent inst={f.inst} /> : undefined}
          </SelectButton>
        </Field>
      </Row>
      {panel === 'sub' && <CategoryPanel value={f.sub} onPick={pickSub} />}
      {panel === 'inst' && <InstitutionPanel group={f.sub} value={f.inst} onPick={(inst) => { set({ inst, name: !f.name || f.name === f.inst ? inst : f.name }); setPanel(null); }} />}

      <Seg fill testID="kind" value={f.kind} onChange={(kind) => set({ kind, start: kind === 'rec' && !f.start ? toISO(now) : f.start })}
        options={[{ key: 'fixed', label: '잔액 직접 입력' }, { key: 'rec', label: '매달 납입' }]} />

      {f.kind === 'fixed' ? (
        <Field label="현재 잔액(원)">
          <MoneyInput testID="amt" value={f.amt} onChange={(amt) => set({ amt })} placeholder="0" />
        </Field>
      ) : (
        <>
          <Row>
            <Field label="월 납입액(원)">
              <MoneyInput testID="monthly" value={f.monthly} onChange={(monthly) => set({ monthly })} placeholder="700,000" />
            </Field>
            <Field label="매달 납입일">
              <SelectButton testID="day-button" open={panel === 'day'} onPress={() => toggle('day')}>
                <Text style={{ fontSize: 16, color: t.fg }}>{f.day}일</Text>
              </SelectButton>
            </Field>
          </Row>
          {panel === 'day' && <DayPanel value={f.day} onPick={(day) => { set({ day }); setPanel(null); }} />}
          <Row>
            <Field label="시작일"><DateField testID="start" value={f.start} onChange={(start) => set({ start })} /></Field>
            <Field label="만기일 (없으면 비움)"><DateField testID="end" value={f.end} onChange={(end) => set({ end })} optional placeholder="만기 없음" /></Field>
          </Row>
          <Field label="시작 전 금액(원, 선택)">
            <MoneyInput testID="init" value={f.init} onChange={(init) => set({ init })} placeholder="0" />
          </Field>
          {badRange ? <Preview message={{ text: '만기일이 시작일보다 빨라요', error: true }} />
            : !info ? <Preview message={{ text: '월 납입액과 시작일을 넣으면 매달 그날 자동으로 납입돼요' }} />
            : <Preview items={[
                ['다음 자동 납입', info.next ? fmtD(info.next) : '없음 (만기)'],
                ['지금까지 납입', `${info.paid}회${info.totalN ? ` / ${info.totalN}회` : ''}`],
                ['현재 잔액', won(info.balance)],
                ...(info.maturity != null ? [['만기 시 원금', won(info.maturity)] as [string, string]] : []),
              ]} />}
          {info && info.past.length > 0 && (
            <History open={histOpen} onToggle={() => setHistOpen((x) => !x)} past={info.past}
              onSkip={(key) => set({ skips: f.skips.includes(key) ? f.skips.filter((k) => k !== key) : [...f.skips, key] })} />
          )}
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </CenterModal>
  );
}

function History({ open, onToggle, past, onSkip }: { open: boolean; onToggle: () => void; past: ReturnType<typeof recInfo>['past']; onSkip: (key: string) => void }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Pressable testID="history-toggle" onPress={onToggle}
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: t.line, borderRadius: 12 }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: t.fg }}>자동 납입 내역 {past.length}건</Text>
        <Text style={{ fontSize: 12, color: t.muted }}>{open ? '접기 ▲' : '보기 · 건너뛰기 ▼'}</Text>
      </Pressable>
      {open && (
        <ScrollView style={{ maxHeight: 220, borderWidth: 1, borderColor: t.line, borderRadius: 12 }} nestedScrollEnabled>
          {[...past].reverse().map((p) => (
            <View key={p.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Text style={{ flex: 1, fontSize: 13, color: p.skipped ? t.muted : t.fg, textDecorationLine: p.skipped ? 'line-through' : 'none' }}>{fmtD(p.date)}</Text>
              <Text style={{ fontSize: 13, color: p.skipped ? t.muted : t.ok, fontVariant: ['tabular-nums'] }}>{p.skipped ? '건너뜀' : '+' + won(p.amt)}</Text>
              <Pressable testID={`skip-${p.key}`} onPress={() => onSkip(p.key)} hitSlop={4} style={{ backgroundColor: t.bg, borderRadius: 8, minHeight: 36, justifyContent: 'center', paddingHorizontal: 12 }}>
                <Text style={{ fontSize: 13, color: t.fg }}>{p.skipped ? '되돌리기' : '건너뛰기'}</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

/* ------------------------------ 대출 ------------------------------ */

type LoanDraft = { name: string; inst: string; principal: number | null; monthly: number | null; day: number; start: string; end: string };
const emptyLoan: LoanDraft = { name: '', inst: '', principal: null, monthly: null, day: 25, start: '', end: '' };

export function LoanForm({ editing, visible, onClose }: { editing: Loan | null; visible: boolean; onClose: () => void }) {
  const t = useTheme();
  const { now, saveLoan, removeLoan } = useStore();
  const [f, setF] = useState<LoanDraft>(emptyLoan);
  const [panel, setPanel] = useState<'inst' | 'day' | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setF(editing ? { ...editing, monthly: editing.monthly || null } : { ...emptyLoan, start: toISO(now) });
    setPanel(null); setConfirmDel(false); setError('');
  }, [visible, editing]);

  const set = (p: Partial<LoanDraft>) => { setF((x) => ({ ...x, ...p })); setError(''); };
  const toggle = (p: typeof panel) => setPanel((x) => (x === p ? null : p));
  const badRange = !!f.end && !!f.start && f.end < f.start;
  const info = f.principal && f.start && !badRange ? loanInfo({ principal: f.principal, monthly: f.monthly ?? 0, day: f.day, start: f.start, end: f.end }, now) : null;

  const submit = () => {
    if (!f.name.trim()) return setError('이름을 입력해 주세요');
    if (!f.inst) { setPanel('inst'); return setError('기관을 선택해 주세요'); }
    if (!f.principal) return setError('대출 금액을 입력해 주세요');
    if (!f.start) return setError('시작일을 선택해 주세요');
    if (badRange) return;
    saveLoan({ id: editing?.id ?? newId(), name: f.name.trim(), inst: f.inst, principal: f.principal, monthly: f.monthly ?? 0, day: f.day, start: f.start, end: f.end });
    onClose();
  };

  const footer = confirmDel ? (
    <>
      <Btn title="취소" onPress={() => setConfirmDel(false)} />
      <Btn testID="confirm-delete" title="정말 삭제" kind="danger" onPress={() => { if (editing) removeLoan(editing.id); onClose(); }} />
    </>
  ) : (
    <>
      {editing && <Btn testID="delete" title="삭제" kind="danger" onPress={() => setConfirmDel(true)} />}
      <Btn testID="cancel" title="취소" onPress={onClose} />
      <Btn testID="save" title="저장" kind="primary" onPress={submit} />
    </>
  );

  return (
    <CenterModal testID="loan-form" visible={visible} onClose={onClose} title={editing ? '대출 수정' : '대출 추가'} footer={footer}>
      <Field label="이름">
        <Input testID="name" value={f.name} onChangeText={(name) => set({ name })} placeholder="예: 전세자금대출" />
      </Field>
      <Row>
        <Field label="기관">
          <SelectButton testID="inst-button" open={panel === 'inst'} onPress={() => toggle('inst')} placeholder="기관 선택">
            {f.inst ? <InstButtonContent inst={f.inst} /> : undefined}
          </SelectButton>
        </Field>
        <Field label="대출 금액(원)">
          <MoneyInput testID="principal" value={f.principal} onChange={(principal) => set({ principal })} placeholder="0" />
        </Field>
      </Row>
      {panel === 'inst' && <InstitutionPanel group="loan" value={f.inst} onPick={(inst) => { set({ inst, name: !f.name || f.name === f.inst + ' 대출' ? inst + ' 대출' : f.name }); setPanel(null); }} />}
      <Row>
        <Field label="매달 상환액(원)">
          <MoneyInput testID="monthly" value={f.monthly} onChange={(monthly) => set({ monthly })} placeholder="0 = 일시상환" />
        </Field>
        <Field label="매달 상환일">
          <SelectButton testID="day-button" open={panel === 'day'} onPress={() => toggle('day')}>
            <Text style={{ fontSize: 16, color: t.fg }}>{f.day}일</Text>
          </SelectButton>
        </Field>
      </Row>
      {panel === 'day' && <DayPanel value={f.day} onPick={(day) => { set({ day }); setPanel(null); }} />}
      <Row>
        <Field label="시작일"><DateField testID="start" value={f.start} onChange={(start) => set({ start })} /></Field>
        <Field label="만기일 (선택)"><DateField testID="end" value={f.end} onChange={(end) => set({ end })} optional placeholder="없음" /></Field>
      </Row>
      {badRange ? <Preview message={{ text: '만기일이 시작일보다 빨라요', error: true }} />
        : !info ? <Preview message={{ text: '대출 금액과 시작일을 넣으면 매달 그날 자동으로 상환돼요' }} />
        : <Preview items={[
            ['지금까지 상환', `${info.paid}회${info.totalN ? ` / ${info.totalN}회` : ''}`],
            ['남은 금액', info.done ? '0원 (상환 완료)' : won(info.balance)],
            ...(info.done ? [] : info.lumpAtEnd ? [['만기 일시상환', won(info.lumpAtEnd)] as [string, string]]
              : info.finish ? [['다 갚는 날', fmtD(info.finish)] as [string, string]] : []),
          ]} />}
      <ErrorText>{error}</ErrorText>
    </CenterModal>
  );
}
