interface SectionHeadingProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
}

export function SectionHeading({ title, eyebrow, subtitle }: SectionHeadingProps): JSX.Element {
  return (
    <header style={{ display: 'grid', gap: '6px', marginBottom: '20px' }}>
      {eyebrow ? (
        <span style={{ fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--color-secondary-400)' }}>
          {eyebrow}
        </span>
      ) : null}
      <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '36px', letterSpacing: '-0.05em' }}>{title}</h1>
      {subtitle ? <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>{subtitle}</p> : null}
    </header>
  );
}
