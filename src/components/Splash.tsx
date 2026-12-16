/**
 * 로딩 화면: Leafy Wealth 아이콘(새싹 저금통)이 살짝 숨 쉬듯 커졌다 작아지고, 위로 빛이 비스듬히 지나간다.
 * 저장된 데이터를 다 불러오고, 최소 1.4초가 지나면 서서히 사라진다.
 */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';

const BG = '#eef5df';
const ICON = require('../../assets/icon.png');
const native = Platform.OS !== 'web';

export function SplashArt({ size = 168 }: { size?: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.quad), useNativeDriver: native }));
    loop.start();
    return () => loop.stop();
  }, [t]);
  const scale = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.05, 1] });
  const shine = t.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [-size, -size, size * 1.2, size * 1.2] });
  return (
    <Animated.View style={{ width: size, height: size, borderRadius: size * 0.225, overflow: 'hidden', transform: [{ scale }],
      shadowColor: '#3f7a2c', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
      <Image source={ICON} style={{ width: size, height: size }} />
      <Animated.View style={{ position: 'absolute', top: -size * 0.25, bottom: -size * 0.25, width: size * 0.28, backgroundColor: '#ffffff', opacity: 0.35,
        transform: [{ translateX: shine }, { rotate: '20deg' }] }} />
    </Animated.View>
  );
}

/** 데이터 준비가 끝나고 최소 시간이 지나면 서서히 사라지는 로딩 화면 */
export function SplashOverlay({ ready }: { ready: boolean }) {
  const fade = useRef(new Animated.Value(1)).current;
  const [minDone, setMinDone] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => { const id = setTimeout(() => setMinDone(true), 1400); return () => clearTimeout(id); }, []);
  useEffect(() => {
    if (!ready || !minDone) return;
    Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: Platform.OS !== 'web' }).start(() => setGone(true));
  }, [ready, minDone, fade]);
  if (gone) return null;
  return (
    <Animated.View testID="splash" pointerEvents={ready && minDone ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, { backgroundColor: BG, alignItems: 'center', justifyContent: 'center', gap: 22, opacity: fade, zIndex: 100 }]}>
      <SplashArt />
      <Text style={{ color: '#3f7a2c', fontSize: 22, fontWeight: '800', letterSpacing: 0.5 }}>Leafy Wealth</Text>
    </Animated.View>
  );
}
