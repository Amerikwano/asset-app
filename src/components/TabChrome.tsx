/**
 * 하단 메뉴와 탭 넘기기 (육아 캘린더 앱의 아래 메뉴와 같은 방식)
 * - 화면 위에 떠 있는 반투명 유리 캡슐, 고른 칸은 둥근 바탕
 * - 아래로 내리면 메뉴가 숨고, 위로 올리면 다시 나옴
 * - 화면을 좌우로 밀면 옆 탭으로 이동 (짧고 분명하게 옆으로 민 것만)
 */
import { BlurView } from 'expo-blur';
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  Animated, Keyboard, PanResponder, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions,
  type NativeScrollEvent, type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

/** 메뉴 캡슐 높이 + 아래 여백. 화면 내용이 메뉴에 가리지 않도록 이만큼 비워 둔다 */
export const NAV_HEIGHT = 68;
export const NAV_GAP = 10;
export const useNavSpace = () => NAV_HEIGHT + NAV_GAP + useSafeAreaInsets().bottom + 12;

type TabsApi = { index: number; keys: string[]; go: (key: string) => void };

type Chrome = {
  hidden: Animated.Value;
  tabs: React.MutableRefObject<TabsApi | null>;
  onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  show: () => void;
};

const Ctx = createContext<Chrome | null>(null);
const useChrome = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('TabChrome 안에서만 써요');
  return c;
};

/** 메뉴가 숨는 정도(0 보임 ~ 1 숨음). + 버튼처럼 메뉴와 같이 움직일 것에 쓴다 */
export const useNavHidden = () => useChrome().hidden;

/** 스크롤하는 화면에 붙이면 내릴 때 메뉴가 숨고 올릴 때 나온다 */
export const useNavScroll = () => useChrome().onScroll;

/** 판정: 짧고 분명하게 옆으로 민 것만 넘긴다(위아래로 훑는 것과 구별). 1 = 다음 탭, -1 = 이전 탭 */
export const judgeSwipe = (dx: number, dy: number, ms: number) => {
  const x = Math.abs(dx), y = Math.abs(dy);
  return ms < 800 && x > 60 && x > y * 2.5 ? (dx < 0 ? 1 : -1) : 0;
};

export function TabChrome({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const hidden = useRef(new Animated.Value(0)).current;
  const tabs = useRef<TabsApi | null>(null);
  const state = useRef({ y: 0, hidden: false, start: 0, kb: false });

  const animate = (hide: boolean) => {
    if (state.current.hidden === hide) return;
    state.current.hidden = hide;
    Animated.timing(hidden, { toValue: hide ? 1 : 0, duration: 260, useNativeDriver: Platform.OS !== 'web' }).start();
  };

  // 키보드가 열리면 하단 메뉴를 숨긴다 (아이폰 웹에서 메뉴가 키보드 위로 떠오르지 않게)
  useEffect(() => {
    if (Platform.OS !== 'web') {
      const a = Keyboard.addListener('keyboardDidShow', () => { state.current.kb = true; animate(true); });
      const b = Keyboard.addListener('keyboardDidHide', () => { state.current.kb = false; animate(false); });
      return () => { a.remove(); b.remove(); };
    }
    const vv = (globalThis as { visualViewport?: VisualViewport }).visualViewport;
    if (!vv) return;
    // 안드로이드 크롬은 키보드가 열리면 화면 전체(innerHeight)도 줄어서, 키보드 없을 때의 가장 큰 높이와 비교한다
    let full = Math.max(window.innerHeight, vv.height);
    const onResize = () => {
      const kb = vv.height < full * 0.75;
      if (!kb) full = Math.max(window.innerHeight, vv.height);
      state.current.kb = kb;
      animate(kb);
    };
    const onRotate = () => { full = 0; setTimeout(() => { full = Math.max(window.innerHeight, vv.height); }, 300); };
    window.addEventListener('orientationchange', onRotate);
    vv.addEventListener('resize', onResize);
    return () => { vv.removeEventListener('resize', onResize); window.removeEventListener('orientationchange', onRotate); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const value = useMemo<Chrome>(() => ({
    hidden,
    tabs,
    show: () => animate(false),
    onScroll: (e) => {
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      const y = Math.max(0, contentOffset.y);
      const dy = y - state.current.y;
      const atEnd = y + layoutMeasurement.height >= contentSize.height - 4;
      // 키보드가 열려 있으면 스크롤해도 메뉴를 다시 띄우지 않는다 (입력칸·표를 가리지 않게)
      if (state.current.kb) { animate(true); state.current.y = y; return; }
      if (y < 40 || atEnd) animate(false);
      else if (dy > 10) animate(true);
      else if (dy < -10) animate(false);
      state.current.y = y;
    },
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // 화면 맨 가장자리(아이폰 뒤로 가기 자리)에서 시작한 밀기는 무시
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (e, g) => {
      // 시작 위치: 지금 손가락 위치 - 움직인 거리 (웹에서는 g.x0가 0으로 와서 직접 계산)
      const x0 = e.nativeEvent.pageX - g.dx;
      if (x0 < 24 || x0 > width - 24) return false;
      if (Math.abs(g.dx) < 20 || Math.abs(g.dx) < Math.abs(g.dy) * 2.5) return false;
      state.current.start = Date.now() - 120;
      return true;
    },
    onPanResponderRelease: (_e, g) => {
      const dir = judgeSwipe(g.dx, g.dy, Date.now() - state.current.start);
      const t = tabs.current;
      if (!dir || !t) return;
      const next = t.keys[t.index + dir];
      if (next) { animate(false); t.go(next); }
    },
    onPanResponderTerminationRequest: () => true,
  }), [width]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Ctx.Provider value={value}>
      <View style={{ flex: 1 }} {...pan.panHandlers}>{children}</View>
    </Ctx.Provider>
  );
}

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, { options: { title?: string; tabBarIcon?: (p: { focused: boolean; color: string; size: number }) => ReactNode; tabBarButtonTestID?: string } }>;
  navigateToTab: (routeKey: string) => void;
};

export function GlassTabBar({ state, descriptors, navigateToTab }: TabBarProps) {
  const t = useTheme();
  const inset = useSafeAreaInsets();
  const chrome = useChrome();

  // 좌우로 밀 때 쓸 현재 탭 정보
  chrome.tabs.current = { index: state.index, keys: state.routes.map((r) => r.key), go: navigateToTab };

  const translateY = chrome.hidden.interpolate({ inputRange: [0, 1], outputRange: [0, NAV_HEIGHT + NAV_GAP + inset.bottom + 14] });
  const opacity = chrome.hidden.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const fg = t.dark ? '#f2f3f6' : '#2b2f36';

  return (
    <Animated.View pointerEvents="box-none"
      style={[styles.wrap, { bottom: NAV_GAP + inset.bottom, transform: [{ translateY }], opacity }]}>
      <View style={[styles.shadow, { shadowColor: t.dark ? '#000' : '#28323c' }]}>
      <View style={[styles.capsule, { borderColor: t.dark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.75)' }]}>
        {/* 뒤가 살짝 흐리게 비치는 유리 */}
        <BlurView intensity={t.dark ? 40 : 30} tint={t.dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: t.dark ? 'rgba(28,31,38,0.86)' : 'rgba(255,255,255,0.78)' },
          Platform.OS === 'web' && ({ backdropFilter: 'blur(18px) saturate(1.6)', WebkitBackdropFilter: 'blur(18px) saturate(1.6)' } as object)]} />
        {/* 위쪽 가장자리에 맺히는 빛 */}
        <View style={[styles.shine, { backgroundColor: t.dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.9)' }]} />

        {state.routes.map((r, i) => {
          const o = descriptors[r.key].options;
          const on = i === state.index;
          const color = on ? fg : t.dark ? '#b9bec8' : '#5d636d';
          return (
            <Pressable key={r.key} testID={o.tabBarButtonTestID ?? `tab-${r.name}`} accessibilityRole="tab" accessibilityState={{ selected: on }}
              onPress={() => { if (!on) navigateToTab(r.key); }}
              style={({ pressed }) => [styles.item, on && { backgroundColor: t.dark ? 'rgba(255,255,255,0.16)' : 'rgba(120,120,120,0.22)' }, pressed && { opacity: 0.7 }]}>
              {o.tabBarIcon?.({ focused: on, color, size: 24 })}
              <Text numberOfLines={1} style={{ color, fontSize: 11.5, lineHeight: 15, fontWeight: on ? '800' : '700', letterSpacing: -0.3 }}>{o.title}</Text>
            </Pressable>
          );
        })}
      </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  shadow: {
    width: '100%', maxWidth: 560, borderRadius: 999,
    shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  capsule: {
    height: NAV_HEIGHT, padding: 5, borderRadius: 999, borderWidth: 1, overflow: 'hidden', flexDirection: 'row', gap: 2,
  },
  shine: { position: 'absolute', top: 0, left: 24, right: 24, height: 1 },
  item: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', gap: 2 },
});
