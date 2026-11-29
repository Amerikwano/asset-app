import { Tabs } from 'expo-router/tabs';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../theme';

type IconProps = { color: ColorValue };
const stroke = (color: ColorValue) => ({ stroke: color, strokeWidth: 1.8, fill: 'none' });

const icons = {
  home: ({ color }: IconProps) => <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" {...stroke(color)} /></Svg>,
  ledger: ({ color }: IconProps) => <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" {...stroke(color)} /></Svg>,
  assets: ({ color }: IconProps) => <Svg width={22} height={22} viewBox="0 0 24 24"><Rect x={3} y={6} width={18} height={13} rx={2} {...stroke(color)} /><Path d="M3 10h18" {...stroke(color)} /></Svg>,
  goals: ({ color }: IconProps) => <Svg width={22} height={22} viewBox="0 0 24 24"><Circle cx={12} cy={12} r={8} {...stroke(color)} /><Circle cx={12} cy={12} r={3} {...stroke(color)} /></Svg>,
};

export default function TabLayout() {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.fg,
        tabBarInactiveTintColor: t.muted,
        // 아이콘 22 + 글자 14 + 여백이 들어가도록 탭 칸 높이를 따로 확보
        tabBarStyle: { backgroundColor: t.card, borderTopColor: t.line, height: 64 + inset.bottom, paddingTop: 0, paddingBottom: inset.bottom },
        tabBarItemStyle: { height: 64, paddingVertical: 6 },
        // 글자 칸이 아이콘에 밀려 줄어들지 않게
        tabBarLabelStyle: { fontSize: 11, lineHeight: 14, marginTop: 2, flexShrink: 0 },
        tabBarIconStyle: { flexShrink: 0 },
        sceneStyle: { backgroundColor: t.bg },
      }}>
      <Tabs.Screen name="home" options={{ title: '홈', tabBarIcon: icons.home }} />
      <Tabs.Screen name="ledger" options={{ title: '가계부', tabBarIcon: icons.ledger }} />
      <Tabs.Screen name="index" options={{ title: '자산', tabBarIcon: icons.assets }} />
      <Tabs.Screen name="goals" options={{ title: '목표', tabBarIcon: icons.goals }} />
    </Tabs>
  );
}
