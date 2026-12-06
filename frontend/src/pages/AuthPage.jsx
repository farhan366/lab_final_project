// MEMBER 1 owns this file: Login / Signup page.
import { useState } from 'react';
import api, { setToken } from '../api.js';

const inputCls = 'mt-1 w-full rounded border px-3 py-2';

export default function AuthPage() {
  const expired = new URLSearchParams(window.location.search).has('expired');
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [form, setForm] = useState({ display_name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup') {
      if (!form.display_name.trim()) return setError('Display name is required');
      if (form.password.length < 6) return setError('Password must be at least 6 characters');
    }

    setBusy(true);
    try {
      const body =
        mode === 'signup'
          ? form
          : { email: form.email, password: form.password };
      const { data } = await api.post(`/auth/${mode}`, body);
      setToken(data.token);
      window.location.assign('/expenses'); // full reload so the navbar picks up the new session
    } catch (err) {
      setError(err.response?.data?.error || 'Could not reach the server');
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-sm">
      <h1 className="text-2xl font-bold">{mode === 'login' ? 'Login' : 'Create account'}</h1>

      {expired && (
        <p className="mt-3 rounded bg-yellow-100 p-2 text-sm text-yellow-800">
          Your session expired. Please log in again.
        </p>
      )}

      <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
        {mode === 'signup' && (
          <label className="block text-sm">
            Display name
            <input className={inputCls} value={form.display_name} onChange={set('display_name')} />
          </label>
        )}
        <label className="block text-sm">
          Email
          <input type="email" className={inputCls} value={form.email} onChange={set('email')} />
        </label>
        <label className="block text-sm">
          Password
          <input type="password" className={inputCls} value={form.password} onChange={set('password')} />
        </label>

        {error && <p className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}

        <button
          disabled={busy}
          className="w-full rounded bg-blue-600 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Sign up'}
        </button>
      </form>

      <p className="mt-4 text-sm text-gray-600">
        {mode === 'login' ? "Don't have an account? " : 'Already registered? '}
        <button
          type="button"
          className="text-blue-600 underline"
          onClick={() => {
            setMode(mode === 'login' ? 'signup' : 'login');
            setError('');
          }}
        >
          {mode === 'login' ? 'Sign up' : 'Login'}
        </button>
      </p>
    </section>
  );
}
