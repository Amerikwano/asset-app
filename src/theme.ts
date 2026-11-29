import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';
import type { CatKey, SubKey } from './data/categories';

const chartLight: Record<CatKey | SubKey, string> = {
  cash: '#1e3a8a', deposit: '#2563eb', cma: '#9333ea',
  pension: '#9f1239', irp: '#e11d48', dc: '#f59e0b',
  stock: '#14532d', isa: '#16a34a', general: '#0891b2',
  insurance: '#9a3412', ins_save: '#ea580c', ins_cover: '#78716c',
};
const chartDark: Record<CatKey | SubKey, string> = {
  cash: '#93c5fd', deposit: '#3b82f6', cma: '#c084fc',
  pension: '#fda4af', irp: '#fb3f6c', dc: '#fbbf24',
  stock: '#86efac', isa: '#22c55e', general: '#22d3ee',
  insurance: '#fdba74', ins_save: '#fb923c', ins_cover: '#a8a29e',
};

const light = {
  dark: false,
  bg: '#f3f4f6', card: '#ffffff', fg: '#16181d', muted: '#6b7280', line: '#e7e8ec', track: '#e2e4e9',
  accent: '#16181d', accentFg: '#ffffff', up: '#d9452b', down: '#2f6fd6', ok: '#1f9d55', warn: '#b45309',
  scrim: 'rgba(0,0,0,0.45)', chart: chartLight,
};
const dark: typeof light = {
  dark: true,
  bg: '#0f1115', card: '#191c22', fg: '#eef0f4', muted: '#9aa1ad', line: '#2a2e36', track: '#2c3039',
  accent: '#eef0f4', accentFg: '#16181d', up: '#ff6b55', down: '#5b9bff', ok: '#3cc47a', warn: '#fbbf24',
  scrim: 'rgba(0,0,0,0.6)', chart: chartDark,
};

export type Theme = typeof light;
/** 화면 모드: 폰 설정 따르기 / 라이트 / 다크 */
export type ThemePref = 'system' | 'light' | 'dark';
export const ThemePrefContext = createContext<{ pref: ThemePref; setPref: (p: ThemePref) => void }>({ pref: 'system', setPref: () => {} });
export const useThemePref = () => useContext(ThemePrefContext);

export const useTheme = (): Theme => {
  const system = useColorScheme();
  const { pref } = useContext(ThemePrefContext);
  return (pref === 'system' ? system : pref) === 'dark' ? dark : light;
};

/** 숫자는 고정폭으로 맞춰 보이게 */
export const num = { fontVariant: ['tabular-nums' as const] };
