import { useColorScheme } from 'react-native';
import type { CatKey, SubKey } from './data/categories';

const chartLight: Record<CatKey | SubKey, string> = {
  cash: '#1d4ed8', deposit: '#2563eb', cma: '#9333ea',
  pension: '#e11d48', irp: '#e11d48', dc: '#f59e0b',
  stock: '#16a34a', isa: '#16a34a', general: '#0891b2',
};
const chartDark: Record<CatKey | SubKey, string> = {
  cash: '#3b82f6', deposit: '#60a5fa', cma: '#c084fc',
  pension: '#fb3f6c', irp: '#fb3f6c', dc: '#fbbf24',
  stock: '#22c55e', isa: '#22c55e', general: '#22d3ee',
};

const light = {
  dark: false,
  bg: '#f3f4f6', card: '#ffffff', fg: '#16181d', muted: '#6b7280', line: '#e7e8ec', track: '#e2e4e9',
  accent: '#16181d', accentFg: '#ffffff', up: '#d9452b', down: '#2f6fd6', ok: '#1f9d55',
  scrim: 'rgba(0,0,0,0.45)', chart: chartLight,
};
const dark: typeof light = {
  dark: true,
  bg: '#0f1115', card: '#191c22', fg: '#eef0f4', muted: '#9aa1ad', line: '#2a2e36', track: '#2c3039',
  accent: '#eef0f4', accentFg: '#16181d', up: '#ff6b55', down: '#5b9bff', ok: '#3cc47a',
  scrim: 'rgba(0,0,0,0.6)', chart: chartDark,
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

/** 숫자는 고정폭으로 맞춰 보이게 */
export const num = { fontVariant: ['tabular-nums' as const] };
