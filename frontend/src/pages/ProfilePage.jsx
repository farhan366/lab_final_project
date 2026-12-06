// MEMBER 1 owns this file: Profile & monthly budget.
import { useEffect, useState } from 'react';
import api from '../api.js';

const BUDGET_RE = /^\d+(\.\d{1,2})?$/;

export default function ProfilePage() {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [budget, setBudget] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/auth/profile')
      .then(({ data }) => {
        setEmail(data.email);
        setDisplayName(data.display_name);
        setBudget(Number(data.monthly_budget) > 0 ? String(data.monthly_budget) : '');
      })
      .catch(() => setError('Could not load profile'))
      .finally(() => setLoading(false));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setOk('');

    const name = displayName.trim();
    const b = budget.trim();
    if (!name) return setError('Display name is required');
    if (!BUDGET_RE.test(b) || !(Number(b) > 0)) {
      return setError('Monthly budget must be a positive number with at most 2 decimals');
    }

    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', { display_name: name, monthly_budget: b });
      setDisplayName(data.display_name);
      setBudget(String(data.monthly_budget));
      setOk('Profile saved');
      window.dispatchEvent(new Event('profile-updated'));
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p>Loading…</p>;

  return (
    <section className="max-w-sm">
      <h1 className="text-2xl font-bold">Profile &amp; Budget</h1>

      <form onSubmit={save} className="mt-4 space-y-3" noValidate>
        <label className="block text-sm">
          Email
          <input className="mt-1 w-full rounded border bg-gray-100 px-3 py-2" value={email} disabled />
        </label>
        <label className="block text-sm">
          Display name
          <input
            className="mt-1 w-full rounded border px-3 py-2"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          Monthly budget
          <input
            inputMode="decimal"
            className="mt-1 w-full rounded border px-3 py-2"
            placeholder="e.g. 1500.00"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
        </label>

        {error && <p className="rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
        {ok && <p className="rounded bg-green-100 p-2 text-sm text-green-700">{ok}</p>}

        <button
          disabled={saving}
          className="rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
      </form>
    </section>
  );
}
