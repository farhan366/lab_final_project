// MEMBER 3 owns this file: Monthly summary & budget warnings.
import { useEffect, useState } from 'react';
import api from '../api.js';

// Tailwind needs full class names, so colors live in lookup tables keyed by warning_status.
const BANNER_STYLES = {
  Exceeded: 'border-red-300 bg-red-50 text-red-800',
  Warning: 'border-amber-300 bg-amber-50 text-amber-800',
};
const BAR_STYLES = {
  Exceeded: 'bg-red-500',
  Warning: 'bg-amber-500',
  OK: 'bg-green-500',
};

const money = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// 'YYYY-MM' for today (local time) - the default for <input type="month">.
const getCurrentMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export default function SummaryPage() {
  const [month, setMonth] = useState(getCurrentMonth);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Refetch whenever the month changes.
  useEffect(() => {
    let ignore = false; // drops stale responses if the user switches months quickly
    setLoading(true);
    setError('');
    api
      .get('/summary', { params: { month } })
      .then((res) => !ignore && setSummary(res.data))
      .catch((err) => !ignore && setError(err.response?.data?.error || 'Could not load the summary.'))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [month]);

  const handleMonthChange = (e) => {
    if (e.target.value) setMonth(e.target.value); // ignore the empty value when the field is cleared
  };

  const isEmpty = summary && summary.total_spent === 0;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Monthly Summary</h1>
        <input
          type="month"
          value={month}
          onChange={handleMonthChange}
          className="rounded border bg-white px-3 py-1.5"
        />
      </div>

      {loading && <p className="text-gray-500">Loading summary...</p>}
      {error && <p className="rounded border border-red-300 bg-red-50 p-3 text-red-700">{error}</p>}

      {!loading && !error && summary && (
        <>
          {/* Budget warning banner (nothing is shown when status is "OK") */}
          {BANNER_STYLES[summary.warning_status] && (
            <div role="alert" className={`rounded border p-4 font-medium ${BANNER_STYLES[summary.warning_status]}`}>
              {summary.warning_status === 'Exceeded' ? '🚨 Budget exceeded: ' : '⚠️ Budget warning: '}
              {summary.warning_message}
            </div>
          )}

          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded border bg-white p-4">
              <p className="text-sm text-gray-500">Monthly Budget</p>
              <p className="text-2xl font-semibold">{money(summary.monthly_budget)}</p>
            </div>
            <div className="rounded border bg-white p-4">
              <p className="text-sm text-gray-500">Total Spent</p>
              <p className="text-2xl font-semibold">{money(summary.total_spent)}</p>
            </div>
            <div className="rounded border bg-white p-4">
              <p className="text-sm text-gray-500">Percentage Used</p>
              <p className="text-2xl font-semibold">{summary.budget_used_percentage}%</p>
              <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-gray-200">
                <div
                  className={`h-full rounded-full transition-all ${BAR_STYLES[summary.warning_status]}`}
                  style={{ width: `${Math.min(summary.budget_used_percentage, 100)}%` }}
                />
              </div>
              {summary.monthly_budget <= 0 && <p className="mt-1 text-xs text-gray-500">No budget set. Add one in Profile.</p>}
            </div>
          </div>

          {/* Category breakdown */}
          <div className="rounded border bg-white p-4">
            <h2 className="mb-3 text-lg font-semibold">Category Breakdown</h2>
            {isEmpty ? (
              <p className="text-gray-500">No expenses recorded for this month.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="py-2">Category</th>
                    <th className="py-2 text-right">Total Spent</th>
                    <th className="py-2 text-right">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.by_category.map((c) => (
                    <tr key={c.category_id} className="border-b last:border-0">
                      <td className="py-2">{c.category_name}</td>
                      <td className="py-2 text-right">{money(c.total)}</td>
                      <td className="py-2 text-right">{((c.total / summary.total_spent) * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </section>
  );
}
