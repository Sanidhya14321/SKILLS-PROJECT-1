import type { PropsWithChildren } from 'react';

export function Card({ children }: PropsWithChildren): JSX.Element {
  return (
    <section
      style={{
        border: '1px solid var(--color-border)',
        background: 'linear-gradient(180deg, rgba(255,255,255,0.02), transparent), var(--color-surface)',
        boxShadow: 'var(--shadow-lg)',
        padding: '20px',
      }}
    >
      {children}
    </section>
  );
}
