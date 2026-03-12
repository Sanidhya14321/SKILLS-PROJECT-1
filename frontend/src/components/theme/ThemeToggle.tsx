import { useEffect, useState } from 'react';

type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'neuralhire-theme';

const resolveInitialTheme = (): ThemeMode => {
  if (typeof window === 'undefined') {
    return 'dark';
  }

  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === 'dark' || stored === 'light') {
    return stored;
  }

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
};

export function ThemeToggle(): JSX.Element {
  const [theme, setTheme] = useState<ThemeMode>(resolveInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    window.localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = (): void => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className="inline-flex items-center gap-2 border border-border bg-surface px-3 py-2 font-body text-xs uppercase tracking-[0.12em] text-text shadow-sm transition-colors duration-fast ease-standard hover:border-primary-600 hover:text-primary-400"
    >
      <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
      <span className="inline-flex h-2 w-2 rounded-full bg-primary-500" aria-hidden="true" />
    </button>
  );
}

export default ThemeToggle;
