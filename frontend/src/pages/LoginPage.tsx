import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuthStore } from '@/stores/authStore';

export function LoginPage(): JSX.Element {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch {
      setError('Login failed. Check email/password and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px' }}>
      <Card>
        <div style={{ width: '420px', display: 'grid', gap: '16px' }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '34px' }}>Log in</h1>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" style={inputStyle} />
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            type="password"
            style={inputStyle}
          />
          {error ? <div style={{ color: '#ff8d8d', fontSize: '13px' }}>{error}</div> : null}
          <Button onClick={onSubmit} disabled={loading}>{loading ? 'Signing in...' : 'Sign In'}</Button>
          <Button variant="ghost">Continue with Google</Button>
        </div>
      </Card>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  background: 'var(--color-background)',
  color: 'var(--color-text)',
  border: '1px solid var(--color-border)',
  padding: '14px',
};
