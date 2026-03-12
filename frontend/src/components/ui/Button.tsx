import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'destructive';
}

export function Button({ children, variant = 'primary', ...props }: PropsWithChildren<ButtonProps>): JSX.Element {
  const palette = {
    primary: {
      background: 'var(--color-primary-500)',
      color: 'var(--color-on-primary)',
      border: 'var(--color-primary-700)',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--color-text)',
      border: 'var(--color-border)',
    },
    destructive: {
      background: 'rgba(239,68,68,0.12)',
      color: 'var(--color-text)',
      border: 'rgba(239,68,68,0.4)',
    },
  }[variant];

  return (
    <button
      {...props}
      style={{
        padding: '12px 16px',
        border: `1px solid ${palette.border}`,
        background: palette.background,
        color: palette.color,
        fontFamily: 'var(--font-body)',
        fontSize: '12px',
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
      }}
    >
      {children}
    </button>
  );
}
