/**
 * 문자 자동 연결 주소: assetapp://sms?text=문자내용  (웹: .../asset-app/sms?text=문자내용)
 * 휴대폰 자동화(아이폰 단축어, 안드로이드 MacroDroid)가 카드·은행 문자를 받으면 이 주소를 연다.
 * 문자를 읽어 가계부에 넣고 가계부 화면으로 넘어간다. 같은 문자는 두 번 넣지 않는다.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { parseMany } from '../logic/sms';
import { newId, useStore } from '../store';
import { useTheme } from '../theme';

export default function SmsLink() {
  const t = useTheme();
  const { text } = useLocalSearchParams<{ text?: string }>();
  const { ready, now, addTxs } = useStore();
  const done = useRef(false);

  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    const parsed = parseMany(String(text ?? ''), now);
    const n = addTxs(parsed.map(({ canceled: _c, ...x }) => ({ ...x, id: newId() })));
    // -1: 결제·입금 문자가 아님, 0: 이미 넣은 문자
    router.replace({ pathname: '/ledger', params: { added: String(parsed.length ? n : -1), month: parsed[0]?.date.slice(0, 7) ?? '' } });
  }, [ready, text, now, addTxs]);

  return <View style={{ flex: 1, backgroundColor: t.bg, justifyContent: 'center' }}><ActivityIndicator /></View>;
}
