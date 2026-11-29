import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

export function ComingSoon({ title, desc }: { title: string; desc: string }) {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: inset.top + 20, paddingHorizontal: 20 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: t.fg }}>{title}</Text>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Text style={{ color: t.fg, fontSize: 16, fontWeight: '600' }}>준비 중이에요</Text>
        <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>{desc}</Text>
      </View>
    </View>
  );
}
