/**
 * 로딩 화면: 앱 아이콘(오르락내리락하다 솟구치는 차트 화살표) 위로 흰 빛이 선을 따라 지나간다.
 * 저장된 데이터를 다 불러오고, 최소 1.4초가 지나면 서서히 사라진다.
 * 모양은 design/icon-source.js 의 아이콘과 같은 좌표를 쓴다.
 */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

const BG = '#0f1b3d';
const PTS: [number, number][] = [[200, 700], [330, 575], [430, 655], [545, 500], [645, 590], [812, 262]];

// 아이콘과 같은 계산: 화살촉과 그 밑동까지의 선
const [ex, ey] = PTS[5], [px, py] = PTS[4];
const ang = Math.atan2(ey - py, ex - px);
const bx = ex - Math.cos(ang) * 150, by = ey - Math.sin(ang) * 150;
const nx = -Math.sin(ang) * 62.5, ny = Math.cos(ang) * 62.5;
const tip = [ex + Math.cos(ang) * 30, ey + Math.sin(ang) * 30];
const HEAD = `M${tip[0]},${tip[1]} L${bx + nx},${by + ny} L${bx - nx},${by - ny} Z`;
const LINE_PTS: [number, number][] = [...PTS.slice(0, -1), [bx + Math.cos(ang) * 20, by + Math.sin(ang) * 20], [tip[0], tip[1]]];
const LINE = LINE_PTS.slice(0, -1).map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
// 빛은 화살촉 끝까지 지나간다
const GLOW = LINE_PTS.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ');
const LEN = LINE_PTS.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - LINE_PTS[i][0], p[1] - LINE_PTS[i][1]), 0);
const SPOT = 170; // 빛 줄기 길이

const AnimatedPath = Animated.createAnimatedComponent(Path);

export function SplashArt({ size = 168 }: { size?: number }) {
  const run = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(run, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [run]);
  // 빛 줄기를 선의 시작 앞에서 끝 뒤까지 움직인다
  const offset = run.interpolate({ inputRange: [0, 1], outputRange: [SPOT, -LEN] });
  // 빛이 화살촉에 닿을 때 화살촉이 반짝
  const flash = run.interpolate({ inputRange: [0, 0.75, 0.88, 1], outputRange: [0, 0, 0.9, 0] });

  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.225, overflow: 'hidden', backgroundColor: BG }}>
      <Svg width={size} height={size} viewBox="0 0 1024 1024">
        <Defs>
          <LinearGradient id="g" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor="#f87171" />
            <Stop offset="1" stopColor="#ef4444" />
          </LinearGradient>
        </Defs>
        {/* 차트 눈금선과 축 */}
        {[300, 420, 540, 660].map((y) => <Line key={y} x1={170} x2={860} y1={y} y2={y} stroke="#ffffff" strokeOpacity={0.1} strokeWidth={6} strokeDasharray="18 16" />)}
        <Line x1={170} x2={860} y1={800} y2={800} stroke="#ffffff" strokeOpacity={0.28} strokeWidth={8} strokeLinecap="round" />
        <Line x1={170} x2={170} y1={240} y2={800} stroke="#ffffff" strokeOpacity={0.28} strokeWidth={8} strokeLinecap="round" />
        <Path d={LINE} fill="none" stroke="url(#g)" strokeWidth={64} strokeLinecap="round" strokeLinejoin="round" />
        <Path d={HEAD} fill="#ef4444" stroke="#ef4444" strokeWidth={18} strokeLinejoin="round" />
        {/* 흰 빛: 넓고 옅은 번짐 + 가운데 밝은 줄기 */}
        <AnimatedPath d={GLOW} fill="none" stroke="#ffffff" strokeOpacity={0.25} strokeWidth={110} strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray={`${SPOT} ${LEN + SPOT * 2}`} strokeDashoffset={offset} />
        <AnimatedPath d={GLOW} fill="none" stroke="#ffffff" strokeOpacity={0.9} strokeWidth={40} strokeLinecap="round" strokeLinejoin="round"
          strokeDasharray={`${SPOT * 0.6} ${LEN + SPOT * 2}`} strokeDashoffset={offset} />
        <AnimatedPath d={HEAD} fill="#ffffff" fillOpacity={flash} />
      </Svg>
    </View>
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
      <Text style={{ color: '#e8eefc', fontSize: 20, fontWeight: '700', letterSpacing: 1 }}>Leafy Wealth</Text>
    </Animated.View>
  );
}
