import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/ApiClient.js';
import { APP_CONFIG } from '../config/app.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    if (!email.trim() || !password.trim()) {
      setError('Enter your email and password.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await api.login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="login paper cover">
      <dl className="cover__details">
        <div><dt>Batch</dt><dd>{APP_CONFIG.batchLabel}</dd></div>
        <div><dt>Institute</dt><dd>{APP_CONFIG.instituteName}</dd></div>
      </dl>

      <h1 className="page-title">Sign in to see your marks</h1>
      <p className="lede">Your marks and remarks for every subject you’re enrolled in.</p>

      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span className="field__label">Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            aria-invalid={Boolean(error) && !email.trim()}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field__label">Password</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            aria-invalid={Boolean(error) && !password.trim()}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p className="form__error" role="alert">{error}</p>}

        <button type="submit" className="btn" aria-busy={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </section>
  );
}
