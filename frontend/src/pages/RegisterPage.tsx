import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useAuthStore } from '@/stores/authStore';

export function RegisterPage(): JSX.Element {
  const navigate = useNavigate();
  const register = useAuthStore((s) => s.register);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      await register(name, email, password, orgName || 'NeuralHire Org');
      navigate('/dashboard');
    } catch {
      setError('Registration failed. Try a different email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ padding: '32px', minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
      <Card>
        <div style={{ width: '640px', display: 'grid', gap: '18px' }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '36px' }}>Create your NeuralHire workspace</h1>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" style={inputStyle} />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Work email" style={inputStyle} />
            <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" type="password" style={inputStyle} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '14px' }}>
            <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Organization name" style={inputStyle} />
            <select style={inputStyle}><option>Starter</option><option>Growth</option><option>Agency</option></select>
            <input placeholder="Seats" style={inputStyle} />
          </div>
          {error ? <div style={{ color: '#ff8d8d', fontSize: '13px' }}>{error}</div> : null}
          <Button onClick={onSubmit} disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</Button>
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
