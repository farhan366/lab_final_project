// MEMBER 2 owns this file: Expenses list / add / edit / delete.
import { useEffect, useState } from 'react';
import api from '../api.js';


const pad = (n) => String(n).padStart(2, '0');
const getToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const money = (n) => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const errorMessage = (err, fallback) => err.response?.data?.error || fallback;

const emptyForm = () => ({ amount: '', category_id: '', date: getToday(), note: '' });

// Member 3's budget_warning is an object ({ warning_status, warning_message }); a plain string also works.
const BANNER_STYLES = {
  Exceeded: 'border-red-300 bg-red-50 text-red-800',
  Warning: 'border-amber-300 bg-amber-50 text-amber-800',
};
const parseWarning = (bw) => {
  if (!bw) return null;
  const status = typeof bw === 'string' ? bw : bw.warning_status;
  if (!BANNER_STYLES[status]) return null; // "OK" (or unknown) -> no banner
  const message = typeof bw === 'string' ? `Budget status: ${bw}.` : bw.warning_message;
  return { status, message };
};

export default function ExpensesPage() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null); // null = Add mode, number = Edit mode
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [warning, setWarning] = useState(null);
  const [actionError, setActionError] = useState(''); // errors from delete

  const today = getToday();

  const loadExpenses = () => api.get('/expenses').then((res) => setExpenses(res.data));

  // Fetch categories + this user's expenses once on mount.
  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/expenses')])
      .then(([catRes, expRes]) => {
        setCategories(catRes.data);
        setExpenses(expRes.data);
      })
      .catch((err) => setLoadError(errorMessage(err, 'Could not load expenses.')))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
    setFormError('');
  };

  const startEdit = (expense) => {
    setEditingId(expense.id);
    setForm({
      amount: String(expense.amount),
      category_id: String(expense.category_id),
      date: expense.date,
      note: expense.note || '',
    });
    setFormError('');
    setWarning(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Quick checks for instant feedback. The backend re-validates everything.
  const validate = () => {
    const amount = Number(form.amount);
    if (!form.amount || !Number.isFinite(amount) || amount <= 0) return 'Amount must be greater than 0.';
    if (!form.category_id) return 'Please choose a category.';
    if (!form.date) return 'Please choose a date.';
    if (form.date > today) return 'Date cannot be in the future.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setWarning(null);
    const problem = validate();
    if (problem) return setFormError(problem);

    setSaving(true);
    setFormError('');
    const payload = { ...form, amount: Number(form.amount), category_id: Number(form.category_id) };
    try {
      if (editingId) {
        await api.put(`/expenses/${editingId}`, payload);
      } else {
        const res = await api.post('/expenses', payload);
        setWarning(parseWarning(res.data.budget_warning)); // present once Member 3's check is hooked in
      }
      resetForm();
      await loadExpenses();
    } catch (err) {
      setFormError(errorMessage(err, 'Could not save the expense.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (expense) => {
    if (!window.confirm(`Delete this expense (${money(expense.amount)} - ${expense.category_name})?`)) return;
    setActionError('');
    try {
      await api.delete(`/expenses/${expense.id}`);
      if (editingId === expense.id) resetForm();
      await loadExpenses();
    } catch (err) {
      setActionError(errorMessage(err, 'Could not delete the expense.'));
    }
  };

  const inputClass = 'w-full rounded border bg-white px-3 py-1.5';

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold">Expenses</h1>

      {warning && (
        <div role="alert" className={`flex items-start justify-between gap-3 rounded border p-4 font-medium ${BANNER_STYLES[warning.status]}`}>
          <span>
            {warning.status === 'Exceeded' ? '🚨 Budget exceeded: ' : '⚠️ Budget warning: '}
            {warning.message}
          </span>
          <button type="button" onClick={() => setWarning(null)} className="text-sm underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Add / Edit form */}
      <form onSubmit={handleSubmit} className="space-y-4 rounded border bg-white p-4">
        <h2 className="text-lg font-semibold">{editingId ? 'Edit Expense' : 'Add Expense'}</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            Amount
            <input
              type="number"
              name="amount"
              step="0.01"
              min="0.01"
              value={form.amount}
              onChange={handleChange}
              className={inputClass}
              placeholder="0.00"
            />
          </label>

          <label className="block text-sm">
            Category
            <select name="category_id" value={form.category_id} onChange={handleChange} className={inputClass}>
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            Date
            <input type="date" name="date" max={today} value={form.date} onChange={handleChange} className={inputClass} />
          </label>

          <label className="block text-sm">
            Note (optional)
            <input type="text" name="note" value={form.note} onChange={handleChange} className={inputClass} placeholder="e.g. Lunch" />
          </label>
        </div>

        {formError && <p className="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{formError}</p>}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-blue-600 px-4 py-1.5 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : editingId ? 'Update Expense' : 'Add Expense'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="rounded border px-4 py-1.5 hover:bg-gray-100">
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Expense list */}
      <div className="rounded border bg-white p-4">
        <h2 className="mb-3 text-lg font-semibold">Your Expenses</h2>

        {actionError && <p className="mb-3 rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{actionError}</p>}

        {loading ? (
          <p className="text-gray-500">Loading expenses...</p>
        ) : loadError ? (
          <p className="text-red-700">{loadError}</p>
        ) : expenses.length === 0 ? (
          <p className="text-gray-500">No expenses yet. Add your first one above.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="py-2">Date</th>
                  <th className="py-2">Category</th>
                  <th className="py-2">Note</th>
                  <th className="py-2 text-right">Amount</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e.id} className={`border-b last:border-0 ${editingId === e.id ? 'bg-blue-50' : ''}`}>
                    <td className="py-2">{e.date}</td>
                    <td className="py-2">{e.category_name}</td>
                    <td className="py-2 text-gray-600">{e.note || '-'}</td>
                    <td className="py-2 text-right">{money(e.amount)}</td>
                    <td className="py-2 text-right">
                      <button type="button" onClick={() => startEdit(e)} className="mr-3 text-blue-600 hover:underline">
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(e)} className="text-red-600 hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
