import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import api, { getDevUserId, setDevUserId } from '../api.js';

const links = [
  { to: '/expenses', label: 'Expenses' },
  { to: '/summary', label: 'Summary' },
  { to: '/profile', label: 'Profile' },
  { to: '/login', label: 'Login' },
];

export default function Navbar() {
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/me')
      .then((res) => setMe(res.data))
      .catch(() => setError('API unreachable (is the backend running and seeded?)'));
  }, []);

  const switchUser = (e) => {
    setDevUserId(e.target.value);
    window.location.reload(); // simplest way to refetch everything as the new user
  };

  return (
    <nav className="border-b bg-white">
      <div className="mx-auto flex max-w-4xl items-center gap-4 p-4">
        <span className="font-bold">💰 Expense Tracker</span>
        <div className="flex gap-3 text-sm">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) => (isActive ? 'font-semibold text-blue-600' : 'text-gray-600 hover:text-gray-900')}
            >
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2 text-sm">
          {me && <span className="text-gray-600">{me.display_name}</span>}
          {error && <span className="text-red-600">{error}</span>}
          {/* Dev-only: switch which seeded user the stub auth treats as logged in. */}
          {import.meta.env.DEV && (
            <select value={getDevUserId() || '1'} onChange={switchUser} className="rounded border px-1 py-0.5">
              <option value="1">User 1</option>
              <option value="2">User 2</option>
              <option value="3">User 3</option>
            </select>
          )}
        </div>
      </div>
    </nav>
  );
}
