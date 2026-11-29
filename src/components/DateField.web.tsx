// 웹용 날짜 선택: 브라우저 기본 날짜 입력
import { createElement } from 'react';
import { useTheme } from '../theme';

type Props = { value: string; onChange: (iso: string) => void; optional?: boolean; placeholder?: string; testID?: string };

export function DateField({ value, onChange, testID }: Props) {
  const t = useTheme();
  return createElement('input', {
    type: 'date',
    value,
    'data-testid': testID,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    style: {
      height: 44, boxSizing: 'border-box', width: '100%', minWidth: 0, borderRadius: 10, border: `1px solid ${t.line}`,
      background: t.bg, color: t.fg, padding: '0 10px', fontSize: 16, fontFamily: 'inherit', colorScheme: t.dark ? 'dark' : 'light',
    },
  });
}
