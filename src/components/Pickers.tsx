import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { CATS, type SubKey } from '../data/categories';
import { ALLOW, INSTITUTIONS, TYPE_NAME, type PickerGroup } from '../data/institutions';
import { useTheme } from '../theme';
import { Input, Logo } from './ui';

function Panel({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <View style={{ borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 10, gap: 8 }}>{children}</View>;
}

function GroupTitle({ children }: { children: string }) {
  const t = useTheme();
  return <Text style={{ fontSize: 12, color: t.muted, paddingTop: 4, paddingHorizontal: 2 }}>{children}</Text>;
}

/** 분류: 현금 / 연금 / 주식 아래에 세부 항목 */
export function CategoryPanel({ value, onPick, withLoan }: { value: SubKey | 'loan'; onPick: (k: SubKey | 'loan') => void; withLoan?: boolean }) {
  const t = useTheme();
  return (
    <Panel>
      {CATS.map((c) => (
        <View key={c.key} style={{ gap: 6 }}>
          <GroupTitle>{c.name}</GroupTitle>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {c.subs.map((s) => {
              const on = s.key === value;
              return (
                <Pressable key={s.key} testID={`sub-${s.key}`} onPress={() => onPick(s.key)}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, backgroundColor: t.bg, borderWidth: 2, borderColor: on ? t.fg : 'transparent' }}>
                  <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: t.chart[s.key] }} />
                  <Text style={{ color: t.fg, fontSize: 14 }}>{s.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      {withLoan && (
        <View style={{ gap: 6 }}>
          <GroupTitle>대출</GroupTitle>
          <Pressable testID="sub-loan" onPress={() => onPick('loan')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, backgroundColor: t.bg, borderWidth: 2, borderColor: value === 'loan' ? t.fg : 'transparent' }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: t.down }} />
            <Text style={{ color: t.fg, fontSize: 14 }}>대출 (갚아야 할 돈)</Text>
          </Pressable>
        </View>
      )}
    </Panel>
  );
}

/** 기관: 분류에 맞는 기관만 종류별로. 검색, 목록에 없으면 직접 입력 */
export function InstitutionPanel({ group, value, onPick }: { group: PickerGroup; value: string; onPick: (name: string) => void }) {
  const t = useTheme();
  const [q, setQ] = useState('');
  const kw = q.trim();
  return (
    <Panel>
      <Input testID="inst-search" value={q} onChangeText={setQ} placeholder="검색하거나 목록에 없으면 직접 입력" autoCorrect={false} />
      <ScrollView style={{ maxHeight: 260 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          {ALLOW[group].map((type) => {
            const items = INSTITUTIONS.filter((i) => i.t === type && (!kw || i.n.includes(kw)));
            if (!items.length) return null;
            return (
              <View key={type} style={{ gap: 6 }}>
                <GroupTitle>{TYPE_NAME[type]}</GroupTitle>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {items.map((i) => (
                    <Pressable key={i.n} testID={`inst-${i.n}`} onPress={() => onPick(i.n)}
                      style={{ width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 10, backgroundColor: t.bg, borderWidth: 2, borderColor: i.n === value ? t.fg : 'transparent' }}>
                      <Logo inst={i.n} size={26} />
                      <Text numberOfLines={1} style={{ flex: 1, color: t.fg, fontSize: 13 }}>{i.n}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}
          <Pressable testID="inst-custom" onPress={() => kw && onPick(kw)} disabled={!kw}
            style={{ padding: 10, borderRadius: 10, backgroundColor: t.bg, alignItems: 'center' }}>
            <Text style={{ color: kw ? t.fg : t.muted, fontSize: 13 }}>{kw ? `"${kw}" 직접 입력` : '목록에 없으면 위에 이름을 입력하세요'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Panel>
  );
}

/** 매달 며칠: 1~31일 */
export function DayPanel({ value, onPick }: { value: number; onPick: (d: number) => void }) {
  const t = useTheme();
  return (
    <Panel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
          const on = d === value;
          return (
            <Pressable key={d} testID={`day-${d}`} onPress={() => onPick(d)} style={{ width: `${100 / 7}%`, padding: 2 }}>
              <View style={{ height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.accent : t.bg }}>
                <Text style={{ color: on ? t.accentFg : t.fg, fontSize: 14, fontVariant: ['tabular-nums'] }}>{d}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={{ color: t.muted, fontSize: 12 }}>29~31일을 고르면 그날이 없는 달에는 말일에 납입돼요</Text>
    </Panel>
  );
}
