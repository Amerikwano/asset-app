import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GoalSummary } from '../../components/Goal';
import { MonthTotals, monthKeyOf } from '../../components/Ledger';
import { Summary, useTotals } from '../../components/Summary';
import { useNavScroll, useNavSpace } from '../../components/TabChrome';
import { Btn, Card, Seg } from '../../components/ui';
import { won } from '../../logic/format';
import { useStore } from '../../store';
import { useTheme, useThemePref } from '../../theme';

function ThemeCard() {
  const t = useTheme();
  const { pref, setPref } = useThemePref();
  return (
    <Card style={{ gap: 10 }} testID="theme-card">
      <Text style={{ color: t.fg, fontSize: 16, fontWeight: '700' }}>화면 모드</Text>
      <Seg fill testID="theme" value={pref} onChange={setPref}
        options={[{ key: 'system', label: '폰 설정' }, { key: 'light', label: '라이트' }, { key: 'dark', label: '다크' }]} />
      <Text style={{ color: t.muted, fontSize: 12 }}>{pref === 'system' ? '휴대폰의 다크 모드 설정을 따라가요.' : pref === 'light' ? '항상 밝은 화면으로 보여요.' : '항상 어두운 화면으로 보여요.'}</Text>
    </Card>
  );
}

function BackupCard({ onClose }: { onClose: () => void }) {
  const t = useTheme();
  const { exportData, importData } = useStore();
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [ask, setAsk] = useState(false);
  return (
    <Card style={{ gap: 10, alignSelf: 'stretch' }} testID="backup-card">
      <Text style={{ color: t.fg, fontSize: 15, fontWeight: '700' }}>백업·복원</Text>
      <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>
        {"옮기는 법: 원래 쓰던 곳에서 '백업 복사' → 옮길 곳(예: Safari)에서 '붙여넣기' → '복원'. 메모 앱에 붙여 두면 백업으로 보관할 수도 있어요."}
      </Text>
      <Btn testID="backup-copy" kind="primary" title="백업 복사" onPress={async () => {
        await Clipboard.setStringAsync(exportData());
        setMsg('백업을 복사했어요. 옮길 곳에서 붙여넣으세요.');
      }} />
      <TextInput testID="backup-text" value={text} onChangeText={(v) => { setText(v); setAsk(false); }} multiline placeholder="여기에 백업을 붙여넣으세요"
        placeholderTextColor={t.muted} style={{ minHeight: 64, maxHeight: 120, backgroundColor: t.bg, color: t.fg, borderRadius: 10, padding: 10, fontSize: 12 }} />
      {!ask ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn testID="backup-paste" title="붙여넣기" onPress={async () => {
            let c = '';
            try { c = await Clipboard.getStringAsync(); } catch { c = ''; }
            if (c) setText(c);
            else setMsg('복사한 내용을 못 읽었어요. 칸을 길게 눌러 붙여넣어 주세요.');
          }} />
          <Btn testID="backup-restore" title="복원" onPress={() => {
            if (!text.trim()) return setMsg('먼저 백업을 붙여넣어 주세요.');
            setAsk(true); setMsg('');
          }} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Text style={{ color: t.fg, fontSize: 13, lineHeight: 19 }}>자산·대출·목표는 백업 내용으로 바뀌고, 가계부는 지금 내역에 합쳐져요(같은 건 한 번만).</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn title="취소" onPress={() => setAsk(false)} />
            <Btn testID="backup-confirm" kind="primary" title="복원하기" onPress={() => {
              const r = importData(text);
              setAsk(false);
              if (!r) return setMsg('백업 내용이 아니에요. 전체를 그대로 붙여넣었는지 확인해 주세요.');
              setText('');
              setMsg(`복원했어요: 자산 ${r.assets}개 · 대출 ${r.loans}개 · 가계부 ${r.txs}건 추가 (목표도 백업대로)`);
            }} />
          </View>
        </View>
      )}
      {msg ? <Text testID="backup-msg" style={{ color: /^(복원했어요|백업을)/.test(msg) ? t.ok : t.up, fontSize: 13, lineHeight: 19 }}>{msg}</Text> : null}
      <Pressable testID="backup-close" onPress={onClose} hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 24 }}>
        <Text style={{ color: t.muted, fontSize: 13, textDecorationLine: 'underline' }}>닫기</Text>
      </Pressable>
    </Card>
  );
}

function ResetCard({ onOpen }: { onOpen: () => void }) {
  const t = useTheme();
  const { hasSample, clearSample, resetAll } = useStore();
  const [ask, setAsk] = useState(false);
  const [done, setDone] = useState('');
  const [backup, setBackup] = useState(false);
  return (
    <View style={{ gap: 8, alignItems: 'center', paddingTop: 8 }}>
      {backup && <BackupCard onClose={() => setBackup(false)} />}
      {done ? <Text style={{ color: t.ok, fontSize: 13 }}>{done}</Text> : null}
      {!ask ? (
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {hasSample && (
            <Pressable testID="home-clear-sample" onPress={() => { clearSample(); setDone('예시 데이터를 지웠어요'); }} hitSlop={8} style={{ paddingVertical: 11, paddingHorizontal: 6 }}>
              <Text style={{ color: t.muted, fontSize: 13, textDecorationLine: 'underline' }}>예시 지우기</Text>
            </Pressable>
          )}
          <Pressable testID="open-backup" onPress={() => { setBackup((b) => !b); setTimeout(onOpen, 50); }} hitSlop={8} style={{ paddingVertical: 11, paddingHorizontal: 6 }}>
            <Text style={{ color: t.muted, fontSize: 13, textDecorationLine: 'underline' }}>백업·복원</Text>
          </Pressable>
          <Pressable testID="reset-all" onPress={() => { setAsk(true); setDone(''); setTimeout(onOpen, 50); }} hitSlop={8} style={{ paddingVertical: 11, paddingHorizontal: 6 }}>
            <Text style={{ color: t.muted, fontSize: 13, textDecorationLine: 'underline' }}>데이터 초기화</Text>
          </Pressable>
        </View>
      ) : (
        <Card style={{ gap: 10, alignSelf: 'stretch' }}>
          <Text style={{ color: t.fg, fontSize: 15, fontWeight: '700' }}>모든 데이터를 지울까요?</Text>
          <Text style={{ color: t.muted, fontSize: 13, lineHeight: 19 }}>자산·보험·대출·가계부·목표가 모두 지워지고 되돌릴 수 없어요.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn title="취소" onPress={() => setAsk(false)} />
            <Btn testID="reset-confirm" title="모두 지우기" kind="danger" onPress={() => { resetAll(); setAsk(false); setDone('모든 데이터를 지웠어요'); }} />
          </View>
        </Card>
      )}
    </View>
  );
}

export default function Home() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const onScroll = useNavScroll();
  const navSpace = useNavSpace();
  const { now, txs } = useStore();
  const { total, debt } = useTotals();
  const month = monthKeyOf(now);
  const scrollRef = useRef<ScrollViewInstance>(null); // 초기화 확인 카드가 열리면 보이게 끝까지 내림
  const hasTx = txs.some((x) => x.date.startsWith(month));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView ref={scrollRef} onScroll={onScroll} scrollEventThrottle={16}
        contentContainerStyle={{ paddingTop: inset.top + 12, paddingBottom: navSpace + 16, paddingHorizontal: 16, gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <View style={{ marginHorizontal: 4 }}>
          <Text style={{ color: t.fg, fontSize: 22, fontWeight: '700' }}>홈</Text>
          <Text testID="home-net" style={{ color: t.muted, fontSize: 14, marginTop: 4 }}>순자산 {total - debt < 0 ? '−' : ''}{won(Math.abs(total - debt))}</Text>
        </View>

        {/* 전체 자산 그래프 */}
        <Summary />

        <Pressable testID="home-ledger" onPress={() => router.navigate('/ledger')} accessibilityRole="button">
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: t.fg, fontSize: 16, fontWeight: '700' }}>{now.getMonth() + 1}월 가계부</Text>
              <Text style={{ color: t.muted, fontSize: 12 }}>자세히 ›</Text>
            </View>
            {hasTx ? <MonthTotals month={month} compact /> : <Text style={{ color: t.muted, fontSize: 13 }}>아직 이번 달 내역이 없어요. 문자를 붙여 넣거나 직접 추가해 보세요.</Text>}
          </Card>
        </Pressable>

        {/* 목표 시뮬레이션 요약 */}
        <GoalSummary />
        <ThemeCard />
        <ResetCard onOpen={() => scrollRef.current?.scrollToEnd({ animated: true })} />
      </ScrollView>
    </View>
  );
}
