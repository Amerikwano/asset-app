import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions, type StyleProp, type TextInputInstance, type TextInputProps, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { instOf } from '../data/institutions';
import { useTheme } from '../theme';

export function Card({ children, style, testID }: { children: ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const t = useTheme();
  return <View testID={testID} style={[{ backgroundColor: t.card, borderRadius: 18, padding: 20 }, style]}>{children}</View>;
}

export function Chevron({ open, color, size = 16 }: { open: boolean; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: [{ rotate: open ? '0deg' : '-90deg' }] }}>
      <Path d="M6 9l6 6 6-6" stroke={color} strokeWidth={2} fill="none" />
    </Svg>
  );
}

export function Logo({ inst, size = 36 }: { inst: string; size?: number }) {
  const t = useTheme();
  const i = instOf(inst);
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: i?.c ?? '#5b6270', alignItems: 'center', justifyContent: 'center',
      borderWidth: t.dark ? 1 : 0, borderColor: 'rgba(255,255,255,0.18)' }}>
      <Text style={{ color: i?.ink ?? '#fff', fontSize: size * 0.3, fontWeight: '700' }} numberOfLines={1}>
        {i?.s ?? inst.slice(0, 2)}
      </Text>
    </View>
  );
}

export function Field({ label, children, style }: { label: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{ gap: 4, minWidth: 0 }, style]}>
      <Text style={{ fontSize: 13, color: t.muted }}>{label}</Text>
      {children}
    </View>
  );
}

export function Row({ children }: { children: ReactNode }) {
  // 칸을 같은 폭으로 나눈다 (Field 자체에 flex를 주면 세로로 쌓일 때 높이를 나눠 가져 겹친다)
  const narrow = useWindowDimensions().width < 360; // 아이폰 SE 1세대 등: 한 줄에 두 칸이 안 들어가서 세로로
  return (
    <View style={{ flexDirection: narrow ? 'column' : 'row', gap: 10 }}>
      {Children.toArray(children).map((c, i) => <View key={i} style={narrow ? undefined : { flex: 1, minWidth: 0 }}>{c}</View>)}
    </View>
  );
}

export function useInputStyle() {
  const t = useTheme();
  return {
    height: 44, borderRadius: 10, borderWidth: 1, borderColor: t.line, backgroundColor: t.bg,
    paddingHorizontal: 12, fontSize: 16, color: t.fg,
  } as const;
}

export function Input(props: TextInputProps) {
  const t = useTheme();
  const s = useInputStyle();
  return <TextInput placeholderTextColor={t.muted} {...props} style={[s, props.style]} />;
}

/** 금액 입력: 숫자만 받고 1,000 단위 쉼표 표시 */
/** 지금 버튼 줄을 보여 주는 금액 칸들: 다른 칸이 포커스를 받으면 바로 닫는다(늦게 닫히면 새 버튼 줄이 위로 튄다) */
const openQuick = new Set<() => void>();

export const QUICK: [string, number][] = [['+1만', 1e4], ['+10만', 1e5], ['+100만', 1e6], ['+1000만', 1e7]];
/** 주식 주수처럼 작은 수 */
export const QUICK_COUNT: [string, number][] = [['+1', 1], ['+10', 10], ['+100', 100], ['+1000', 1000]];

/** 금액 입력: 숫자만 받고 1,000 단위 쉼표 표시. 칸을 누르면 아래에 +1만·+10만·+100만·+1000만·초기화 버튼 */
export function MoneyInput({ value, onChange, placeholder, testID, steps = QUICK, resetTo = 0 }: {
  value: number | null; onChange: (n: number | null) => void; placeholder?: string; testID?: string;
  /** 빠른 입력 버튼 (null이면 없음) */ steps?: [string, number][] | null; /** 초기화 값 (기본 0원, 비우려면 null) */ resetTo?: number | null;
}) {
  const t = useTheme();
  const [quick, setQuick] = useState(false);
  const inputStyle = useInputStyle();
  const inputRef = useRef<TextInputInstance>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shown = value == null ? '' : value.toLocaleString('ko-KR');
  const digits = (x: string) => x.replace(/[^0-9]/g, '');
  // 버튼을 누르는 순간 입력칸에서 포커스가 빠지므로, 바로 숨기지 않고 잠깐 기다린다
  const closeRef = useRef<(() => void) | null>(null);
  // 이 칸의 '닫기' 함수 (항상 같은 함수여야 목록에서 찾아 지울 수 있다)
  if (!closeRef.current) closeRef.current = () => { if (hideTimer.current) clearTimeout(hideTimer.current); setQuick(false); openQuick.delete(closeRef.current!); };
  const closeNow = closeRef.current;
  const keep = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    openQuick.forEach((close) => { if (close !== closeNow) close(); }); // 다른 칸의 버튼 줄은 즉시 닫기
    openQuick.add(closeNow);
    setQuick(true);
  };
  const hideSoon = () => { if (hideTimer.current) clearTimeout(hideTimer.current); hideTimer.current = setTimeout(closeNow, 250); };
  useEffect(() => () => { if (hideTimer.current) clearTimeout(hideTimer.current); openQuick.delete(closeNow); }, [closeNow]);
  return (
    <View style={{ gap: 6 }}>
      <TextInput
        ref={inputRef}
        placeholderTextColor={t.muted}
        style={inputStyle}
        testID={testID}
        value={shown}
        onFocus={keep}
        onBlur={hideSoon}
        onChangeText={(s) => {
          let d = digits(s);
          // 딱 한 글자(쉼표)만 지워진 경우에만 쉼표 앞 숫자를 지운 것으로: 통째로 붙여 넣은 같은 숫자는 그대로 둔다
          if (s.length === shown.length - 1 && d === digits(shown) && /,/.test(shown)) {
            let i = 0;
            while (i < s.length && s[i] === shown[i]) i++;
            d = digits(shown.slice(0, i)).slice(0, -1) + digits(shown.slice(i + 1));
          }
          onChange(d ? Math.min(Number(d), 1e13) : null);
        }}
        keyboardType="number-pad"
        inputMode="numeric"
        placeholder={placeholder}
      />
      {quick && steps && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {steps.map(([label, n]) => (
            <Pressable key={label} testID={testID ? `${testID}-add-${n}` : undefined} accessibilityRole="button" accessibilityLabel={`${label} 더하기`}
              onPressIn={keep} onPress={() => { keep(); onChange(Math.min((value ?? 0) + n, 1e13)); inputRef.current?.focus(); }}
              style={({ pressed }) => ({ flexGrow: 1, minWidth: 58, minHeight: 36, paddingHorizontal: 6, borderRadius: 8, borderWidth: 1, borderColor: t.line,
                backgroundColor: pressed ? t.bg : t.card, alignItems: 'center', justifyContent: 'center' })}>
              <Text style={{ color: t.fg, fontSize: 13, fontWeight: '700' }}>{label}</Text>
            </Pressable>
          ))}
          <Pressable testID={testID ? `${testID}-reset` : undefined} accessibilityRole="button" accessibilityLabel="초기화"
            onPressIn={keep} onPress={() => { keep(); onChange(resetTo); inputRef.current?.focus(); }}
            style={({ pressed }) => ({ flexGrow: 1, minWidth: 58, minHeight: 36, paddingHorizontal: 6, borderRadius: 8, borderWidth: 1, borderColor: t.line,
              backgroundColor: pressed ? t.bg : t.card, alignItems: 'center', justifyContent: 'center' })}>
            <Text style={{ color: t.muted, fontSize: 13 }}>초기화</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/** 입력칸처럼 생긴 버튼 (눌러서 아래 목록을 펼침) */
export function SelectButton({ children, open, onPress, testID, placeholder }: { children?: ReactNode; open: boolean; onPress: () => void; testID?: string; placeholder?: string }) {
  const t = useTheme();
  const s = useInputStyle();
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityRole="button"
      style={[s, { flexDirection: 'row', alignItems: 'center', gap: 8, borderColor: open ? t.fg : t.line }]}>
      <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {children ?? <Text style={{ fontSize: 16, color: t.muted }}>{placeholder}</Text>}
      </View>
      <Chevron open={open} color={t.muted} />
    </Pressable>
  );
}

export function Seg<K extends string>({ options, value, onChange, testID, fill }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void; testID?: string; fill?: boolean }) {
  const t = useTheme();
  return (
    <View testID={testID} style={{ flexDirection: 'row', backgroundColor: t.bg, borderRadius: 10, padding: 3 }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} testID={`${testID}-${o.key}`} onPress={() => onChange(o.key)} accessibilityState={{ selected: on }}
            style={{ flex: fill ? 1 : undefined, flexShrink: 0, minHeight: 36, justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, alignItems: 'center', backgroundColor: on ? t.card : 'transparent' }}>
            <Text numberOfLines={1} style={{ fontSize: 13, color: on ? t.fg : t.muted, fontWeight: on ? '700' : '400' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Btn({ title, onPress, kind = 'plain', testID }: { title: string; onPress: () => void; kind?: 'plain' | 'primary' | 'danger'; testID?: string }) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.accent : t.bg;
  const fg = kind === 'primary' ? t.accentFg : kind === 'danger' ? t.up : t.fg;
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => ({ flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center', backgroundColor: bg, opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ fontWeight: '700', fontSize: 15, color: fg }}>{title}</Text>
    </Pressable>
  );
}

/** 계산 결과 미리보기: 2칸씩 */
export function Preview({ items, message }: { items?: [string, string][]; message?: { text: string; error?: boolean } }) {
  const t = useTheme();
  return (
    <View style={{ backgroundColor: t.bg, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
      {message ? (
        <Text style={{ fontSize: 13, color: message.error ? t.up : t.muted }}>{message.text}</Text>
      ) : (
        items?.map(([k, v]) => (
          <View key={k} style={{ width: '50%', gap: 1 }}>
            <Text style={{ fontSize: 12, color: t.muted }}>{k}</Text>
            <Text style={{ fontSize: 14, color: t.fg, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{v}</Text>
          </View>
        ))
      )}
    </View>
  );
}

export const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
