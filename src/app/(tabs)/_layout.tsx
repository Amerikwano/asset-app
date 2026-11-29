import { Tabs } from 'expo-router/tabs';
import type { ColorValue } from 'react-native';
import { GlassTabBar, TabChrome } from '../../components/TabChrome';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../theme';

type IconProps = { color: ColorValue };
const stroke = (color: ColorValue) => ({ stroke: color, strokeWidth: 1.8, fill: 'none' });

const icons = {
  home: ({ color }: IconProps) => <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" {...stroke(color)} /></Svg>,
  ledger: ({ color }: IconProps) => <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" {...stroke(color)} /></Svg>,
  assets: ({ color }: IconProps) => <Svg width={24} height={24} viewBox="0 0 24 24"><Rect x={3} y={6} width={18} height={13} rx={2} {...stroke(color)} /><Path d="M3 10h18" {...stroke(color)} /></Svg>,
  tips: ({ color }: IconProps) => <Svg width={24} height={24} viewBox="0 0 24 24"><Path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" {...stroke(color)} /></Svg>,
  goals: ({ color }: IconProps) => <Svg width={24} height={24} viewBox="0 0 24 24"><Circle cx={12} cy={12} r={8} {...stroke(color)} /><Circle cx={12} cy={12} r={3} {...stroke(color)} /></Svg>,
};

export default function TabLayout() {
  const t = useTheme();
  return (
    <TabChrome>
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'shift', // 옆 탭으로 밀려 들어오는 효과
        sceneStyle: { backgroundColor: t.bg },
      }}>
      {/* 첫 화면은 홈(index) */}
      <Tabs.Screen name="index" options={{ title: '홈', tabBarIcon: icons.home }} />
      <Tabs.Screen name="ledger" options={{ title: '가계부', tabBarIcon: icons.ledger }} />
      <Tabs.Screen name="assets" options={{ title: '자산', tabBarIcon: icons.assets }} />
      <Tabs.Screen name="goals" options={{ title: '목표', tabBarIcon: icons.goals }} />
      <Tabs.Screen name="tips" options={{ title: '팁', tabBarIcon: icons.tips }} />
    </Tabs>
    </TabChrome>
  );
}
