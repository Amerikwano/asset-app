// 웹용 날짜 선택: 브라우저 기본 날짜 입력
// 아이폰 사파리는 날짜 칸이 자기 고유 폭을 고집해서 카드 밖으로 튀어나오고 글자가 가운데로 가며,
// 비어 있으면 아무것도 안 보인다. 그래서 감싸는 칸을 두고 폭을 강제로 맞추고, 빈 칸에는 안내 글을 겹쳐 보여 준다.
import { createElement, useState } from 'react';
import { useTheme } from '../theme';

type Props = { value: string; onChange: (iso: string) => void; optional?: boolean; placeholder?: string; testID?: string };

export function DateField({ value, onChange, testID, optional, placeholder = '날짜 선택' }: Props) {
  const t = useTheme();
  const [focus, setFocus] = useState(false);
  const input = createElement('input', {
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    type: 'date',
    value,
    'data-testid': testID,
    'aria-label': placeholder,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    style: {
      WebkitAppearance: 'none', appearance: 'none', display: 'block',
      position: 'absolute', inset: 0, width: '100%', height: '100%', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box',
      margin: 0, border: 'none', background: 'transparent', color: value || focus ? t.fg : 'transparent',
      padding: optional && value ? '0 70px 0 12px' : '0 12px', fontSize: 16, fontFamily: 'inherit', textAlign: 'left', colorScheme: t.dark ? 'dark' : 'light',
    },
  });
  const hint = !value && !focus
    ? createElement('span', {
        style: { position: 'absolute', left: 12, top: 0, bottom: 0, display: 'flex', alignItems: 'center', color: t.muted, fontSize: 16, pointerEvents: 'none' },
      }, placeholder)
    : null;
  const clear = optional && value
    ? createElement('button', {
        type: 'button', 'aria-label': '날짜 지우기', onClick: () => onChange(''),
        style: { position: 'absolute', right: 34, top: 4, bottom: 4, width: 32, border: 'none', background: 'transparent', color: t.muted, fontSize: 16, cursor: 'pointer', zIndex: 1 },
      }, '✕')
    : null;
  return createElement('div', {
    style: {
      position: 'relative', height: 44, width: '100%', minWidth: 0, maxWidth: '100%', boxSizing: 'border-box', overflow: 'hidden',
      borderRadius: 10, border: `1px solid ${t.line}`, background: t.bg,
    },
  }, input, hint, clear);
}
