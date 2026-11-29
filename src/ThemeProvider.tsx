// 화면 모드 설정을 기기에 저장하고 앱 전체에 알려 준다
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { load, save } from './storage';
import { ThemePrefContext, type ThemePref } from './theme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>('system');
  useEffect(() => { load<ThemePref>('themePref', 'system').then(setPrefState); }, []);
  const value = useMemo(() => ({
    pref,
    setPref: (p: ThemePref) => { setPrefState(p); save('themePref', p); },
  }), [pref]);

  // 웹: 브라우저 기본 요소(스크롤바·날짜 칸)도 같은 모드로
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const root = document.documentElement;
    root.style.colorScheme = pref === 'system' ? 'light dark' : pref;
  }, [pref]);

  return <ThemePrefContext.Provider value={value}>{children}</ThemePrefContext.Provider>;
}
