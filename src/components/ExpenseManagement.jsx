
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'

const categories = [
  'Transportation',
  'Delivery',
  'Packaging',
  'Utilities',
  'Rent',
  'Supplies',
  'Maintenance',
  'Other',
]

const money = value =>
  `₱${Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const today = () => {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

export default function ExpenseManagement() {
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [filterStart, setFilterStart] = useState('')
  const [filterEnd, setFilterEnd] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')

  const emptyForm = {
    category: 'Transportation',
    amount: '',
    expense_date: today(),
    payment_method: 'cash',
    description: '',
  }

  const [form, setForm] = useState(emptyForm)

  async function loadExpenses() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) {
      setError(error.message)
    } else {
      setExpenses(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadExpenses()
  }, [])

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [expenses]
  )

  const currentMonthExpenses = useMemo(() => {
    const month = today().slice(0, 7)

    return expenses
      .filter(item => item.expense_date?.slice(0, 7) === month)
      .reduce((sum, item) => sum + Number(item.amount || 0), 0)
  }, [expenses])

  const categoryTotals = useMemo(() => {
    const totals = {}

    expenses.forEach(item => {
      totals[item.category] =
        (totals[item.category] || 0) + Number(item.amount || 0)
    })

    return Object.entries(totals).sort((a, b) => b[1] - a[1])
  }, [expenses])


  const filteredExpenses = useMemo(() => expenses.filter(item => {
    if (filterStart && item.expense_date < filterStart) return false
    if (filterEnd && item.expense_date > filterEnd) return false
    if (filterCategory !== 'all' && item.category !== filterCategory) return false
    return true
  }), [expenses, filterStart, filterEnd, filterCategory])

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [filteredExpenses]
  )

  const filteredCategoryTotals = useMemo(() => {
    const totals = {}
    filteredExpenses.forEach(item => {
      totals[item.category] = (totals[item.category] || 0) + Number(item.amount || 0)
    })
    return Object.entries(totals).sort((a, b) => b[1] - a[1])
  }, [filteredExpenses])

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character])

  function printExpenses() {
    if (!filteredExpenses.length) {
      setError('There are no expense records in the selected filters to print.')
      return
    }

    const dateLabel = value => value
      ? new Date(`${value}T00:00:00`).toLocaleDateString('en-PH')
      : 'Any date'
    const startLabel = dateLabel(filterStart)
    const endLabel = dateLabel(filterEnd)
    const categoryLabel = filterCategory === 'all' ? 'All categories' : filterCategory

    const rows = filteredExpenses.map(item => `
      <tr>
        <td>${escapeHtml(dateLabel(item.expense_date))}</td>
        <td>${escapeHtml(item.category)}</td>
        <td>${escapeHtml(item.description || '—')}</td>
        <td>${escapeHtml(item.payment_method === 'bank_transfer' ? 'Bank transfer' : item.payment_method.toUpperCase())}</td>
        <td class="amount">${escapeHtml(money(item.amount))}</td>
      </tr>
    `).join('')

    const breakdown = filteredCategoryTotals.map(([category, amount]) => `
      <tr><td>${escapeHtml(category)}</td><td class="amount">${escapeHtml(money(amount))}</td></tr>
    `).join('')

    const printWindow = window.open('', '_blank', 'width=1000,height=750')
    if (!printWindow) {
      setError('The print window was blocked. Please allow pop-ups for this site and try again.')
      return
    }

    printWindow.document.open()
    printWindow.document.write(`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>GCRICE Expense Report</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, sans-serif; color: #253c30; margin: 30px; }
  header { border-bottom: 3px solid #173d2e; padding-bottom: 14px; margin-bottom: 20px; }
  h1 { margin: 0 0 5px; font-size: 26px; }
  h2 { margin: 24px 0 10px; font-size: 17px; }
  p { margin: 5px 0; font-size: 12px; color: #53645a; }
  .summary { display: flex; gap: 14px; margin: 18px 0; }
  .summary div { flex: 1; border: 1px solid #d8dfd9; padding: 13px; }
  .summary span { display: block; font-size: 11px; margin-bottom: 7px; }
  .summary strong { font-size: 19px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border: 1px solid #d8dfd9; padding: 8px; text-align: left; }
  th { background: #edf2ee; }
  .amount { text-align: right; white-space: nowrap; }
  tfoot td { font-weight: bold; background: #f3f6f3; }
  @media print { body { margin: 14mm; } thead { display: table-header-group; } tr { break-inside: avoid; } }
</style></head><body>
<header><h1>GCRICE</h1><p><strong>EXPENSE REPORT</strong></p>
<p>Period: ${escapeHtml(startLabel)} to ${escapeHtml(endLabel)}</p>
<p>Category: ${escapeHtml(categoryLabel)}</p></header>
<div class="summary">
  <div><span>Total expenses in this report</span><strong>${escapeHtml(money(filteredTotal))}</strong></div>
  <div><span>Number of expense records</span><strong>${filteredExpenses.length}</strong></div>
</div>
<h2>Expense breakdown by category</h2>
<table><thead><tr><th>Category</th><th class="amount">Total amount</th></tr></thead>
<tbody>${breakdown}</tbody><tfoot><tr><td>Grand total</td><td class="amount">${escapeHtml(money(filteredTotal))}</td></tr></tfoot></table>
<h2>Individual expense records</h2>
<table><thead><tr><th>Date</th><th>Category</th><th>Description / Notes</th><th>Payment method</th><th class="amount">Amount</th></tr></thead>
<tbody>${rows}</tbody><tfoot><tr><td colspan="4">Grand total</td><td class="amount">${escapeHtml(money(filteredTotal))}</td></tr></tfoot></table>
<p>Generated on ${escapeHtml(new Date().toLocaleString('en-PH'))} · GCRICE Expense Management</p>
<script>window.onload = () => { window.focus(); window.print(); };</script>
</body></html>`)
    printWindow.document.close()
    setError('')
  }

  function updateField(field, value) {
    setForm(previous => ({ ...previous, [field]: value }))
  }

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
  }

  async function saveExpense(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    const amount = Number(form.amount)

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter an expense amount greater than zero.')
      return
    }

    setSaving(true)

    const record = {
      category: form.category,
      amount,
      expense_date: form.expense_date,
      payment_method: form.payment_method,
      description: form.description.trim() || null,
    }

    const result = editingId
      ? await supabase.from('expenses').update(record).eq('id', editingId)
      : await supabase.from('expenses').insert(record)

    if (result.error) {
      setError(result.error.message)
      setSaving(false)
      return
    }

    setMessage(editingId ? 'Expense updated successfully.' : 'Expense recorded successfully.')
    resetForm()
    await loadExpenses()
    setSaving(false)
  }

  function editExpense(item) {
    setEditingId(item.id)
    setForm({
      category: item.category,
      amount: String(item.amount),
      expense_date: item.expense_date,
      payment_method: item.payment_method,
      description: item.description || '',
    })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function deleteExpense(item) {
    if (!window.confirm(`Delete this ${money(item.amount)} expense record?`)) {
      return
    }

    setError('')
    setMessage('')

    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', item.id)

    if (error) {
      setError(error.message)
      return
    }

    setMessage('Expense deleted successfully.')
    if (editingId === item.id) resetForm()
    await loadExpenses()
  }

  return (
    <div className="gcr-expense-page">
      <style>{`
      .gcr-expense-page {
        --expense-green: #173d2e;
        --expense-green-2: #245b43;
        --expense-cream: #f6f7f1;
        --expense-border: #e3e9e2;
        --expense-muted: #718077;
        display: flex;
        flex-direction: column;
        gap: 22px;
        color: #253c30;
      }
      .gcr-expense-page * { box-sizing: border-box; }
      .gcr-expense-page .gcr-banner {
        border-radius: 18px;
        padding: 30px 32px;
        min-height: 154px;
        background: linear-gradient(120deg, #173d2e 0%, #285b43 100%);
        color: #fff;
        box-shadow: 0 10px 24px rgba(23, 61, 46, .12);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
      }
      .gcr-expense-page .gcr-banner .gcr-eyebrow { color: #c8dfc9; letter-spacing: 1.5px; }
      .gcr-expense-page .gcr-banner h2 { color: #fff; font-size: clamp(23px, 3vw, 31px); margin: 9px 0 7px; }
      .gcr-expense-page .gcr-banner p { color: #e0ebe2; margin: 0; }
      .gcr-expense-page .gcr-banner-mark {
        width: 76px; height: 76px; flex: 0 0 76px; border-radius: 22px;
        display: grid; place-items: center; font-size: 34px;
        background: rgba(255,255,255,.13); border: 1px solid rgba(255,255,255,.18);
      }
      .gcr-expense-page .gcr-report-stats {
        display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px;
      }
      .gcr-expense-page .gcr-report-stat {
        background: #fff; border: 1px solid var(--expense-border); border-radius: 16px;
        padding: 21px 22px; box-shadow: 0 5px 16px rgba(30, 55, 39, .045);
        min-width: 0;
      }
      .gcr-expense-page .gcr-report-stat span { color: var(--expense-muted); font-size: 13px; font-weight: 600; }
      .gcr-expense-page .gcr-report-stat strong {
        display: block; color: var(--expense-green); font-size: clamp(22px, 2.5vw, 29px);
        margin: 10px 0 5px; overflow-wrap: anywhere;
      }
      .gcr-expense-page .gcr-report-stat small { color: #89958d; font-size: 12px; }
      .gcr-expense-page .gcr-catalog-panel {
        background: #fff; border: 1px solid var(--expense-border); border-radius: 17px;
        padding: 24px; box-shadow: 0 5px 16px rgba(30, 55, 39, .04);
        min-width: 0;
      }
      .gcr-expense-page .gcr-panel-heading {
        display: flex; align-items: center; justify-content: space-between;
        gap: 16px; margin-bottom: 20px;
      }
      .gcr-expense-page .gcr-panel-heading h2 { color: var(--expense-green); font-size: 20px; margin: 6px 0; }
      .gcr-expense-page .gcr-panel-heading p { color: var(--expense-muted); margin: 0; font-size: 13px; }
      .gcr-expense-page .gcr-eyebrow { color: #6e8c76; font-size: 10px; font-weight: 800; letter-spacing: 1.3px; }
      .gcr-expense-page .gcr-add-product-grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 17px 20px;
      }
      .gcr-expense-page .gcr-add-product-grid label {
        display: flex; flex-direction: column; gap: 8px; color: #405449;
        font-size: 13px; font-weight: 650; min-width: 0;
      }
      .gcr-expense-page .gcr-add-product-grid input,
      .gcr-expense-page .gcr-add-product-grid select,
      .gcr-expense-page .gcr-add-product-grid textarea {
        width: 100%; min-height: 43px; border: 1px solid #dce5dd; border-radius: 9px;
        background: #fbfcfa; color: #253c30; padding: 10px 12px; font: inherit;
        outline: none; transition: border-color .15s, box-shadow .15s;
      }
      .gcr-expense-page .gcr-add-product-grid textarea { resize: vertical; }
      .gcr-expense-page .gcr-add-product-grid input:focus,
      .gcr-expense-page .gcr-add-product-grid select:focus,
      .gcr-expense-page .gcr-add-product-grid textarea:focus {
        border-color: #4c8764; box-shadow: 0 0 0 3px rgba(76,135,100,.12);
      }
      .gcr-expense-page .gcr-add-product-wide { grid-column: 1 / -1; }
      .gcr-expense-page .gcr-add-product-actions,
      .gcr-expense-page .gcr-expense-actions {
        display: flex; align-items: center; gap: 9px; flex-wrap: wrap;
      }
      .gcr-expense-page .gcr-add-product-actions { justify-content: flex-end; margin-top: 18px; }
      .gcr-expense-page button {
        border-radius: 9px; min-height: 39px; padding: 9px 14px; font-weight: 700;
        cursor: pointer; transition: transform .15s, filter .15s;
      }
      .gcr-expense-page button:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(.97); }
      .gcr-expense-page button:disabled { opacity: .55; cursor: not-allowed; }
      .gcr-expense-page .gcr-primary-button { background: var(--expense-green); color: #fff; border: 1px solid var(--expense-green); }
      .gcr-expense-page .gcr-secondary-button { background: #f3f7f2; color: var(--expense-green); border: 1px solid #dce7dc; }
      .gcr-expense-page .gcr-danger-button { background: #fff4f1; color: #a64232; border: 1px solid #f0d8d2; }
      .gcr-expense-page .gcr-message { color: var(--expense-muted); font-size: 13px; margin: 15px 0; }
      .gcr-expense-page .gcr-stock-error,
      .gcr-expense-page .gcr-stock-success { padding: 11px 13px; border-radius: 9px; font-size: 13px; }
      .gcr-expense-page .gcr-stock-error { background: #fff1ee; color: #a43d2d; }
      .gcr-expense-page .gcr-stock-success { background: #edf7ef; color: #27633b; }
      .gcr-expense-page .gcr-product-table-wrap { overflow-x: auto; border: 1px solid var(--expense-border); border-radius: 11px; }
      .gcr-expense-page .gcr-product-table { width: 100%; border-collapse: collapse; min-width: 740px; }
      .gcr-expense-page .gcr-product-table th {
        background: #f3f7f2; color: #52675a; font-size: 11px; text-transform: uppercase;
        letter-spacing: .55px; padding: 13px 12px; text-align: left; white-space: nowrap;
      }
      .gcr-expense-page .gcr-product-table td {
        padding: 13px 12px; border-top: 1px solid #edf0ec; color: #425449;
        font-size: 13px; vertical-align: middle;
      }
      .gcr-expense-page .gcr-product-table tbody tr:hover { background: #fbfcfa; }
      .gcr-expense-page .gcr-expense-breakdown { display: grid; gap: 17px; }
      .gcr-expense-page .gcr-expense-breakdown-row {
        display: grid; grid-template-columns: minmax(110px, 1fr) auto; gap: 8px 14px;
        align-items: center; font-size: 13px; color: #53665a;
      }
      .gcr-expense-page .gcr-expense-breakdown-row strong { color: var(--expense-green); }
      .gcr-expense-page .gcr-expense-track {
        grid-column: 1 / -1; height: 8px; background: #edf2ed; border-radius: 20px; overflow: hidden;
      }
      .gcr-expense-page .gcr-expense-bar { height: 100%; min-width: 2px; background: #4c8764; border-radius: inherit; }
      @media (max-width: 760px) {
        .gcr-expense-page .gcr-report-stats { grid-template-columns: 1fr; }
        .gcr-expense-page .gcr-banner { padding: 23px; }
        .gcr-expense-page .gcr-catalog-panel { padding: 17px; }
        .gcr-expense-page .gcr-panel-heading { align-items: flex-start; flex-direction: column; }
        .gcr-expense-page .gcr-add-product-grid { grid-template-columns: 1fr; }
        .gcr-expense-page .gcr-add-product-wide { grid-column: auto; }
      }
`}</style>
      <section className="gcr-banner">
        <div>
          <span className="gcr-eyebrow">FINANCIAL MANAGEMENT</span>
          <h2>Keep track of business expenses.</h2>
          <p>Record and review the operating costs of your rice business.</p>
        </div>
        <div className="gcr-banner-mark">💸</div>
      </section>

      <section className="gcr-report-stats">
        <article className="gcr-report-stat">
          <span>Total recorded expenses</span>
          <strong>{money(totalExpenses)}</strong>
          <small>All recorded expense entries</small>
        </article>

        <article className="gcr-report-stat">
          <span>This month's expenses</span>
          <strong>{money(currentMonthExpenses)}</strong>
          <small>Based on expense date</small>
        </article>

        <article className="gcr-report-stat">
          <span>Expense records</span>
          <strong>{expenses.length}</strong>
          <small>Total saved entries</small>
        </article>
      </section>

      <section className="gcr-catalog-panel">
        <div className="gcr-panel-heading">
          <div>
            <span className="gcr-eyebrow">EXPENSE ENTRY</span>
            <h2>{editingId ? 'Edit expense' : 'Record a new expense'}</h2>
            <p>Enter the details of a business expense.</p>
          </div>
        </div>

        <form className="gcr-add-product-form" onSubmit={saveExpense}>
          <div className="gcr-add-product-grid">
            <label>
              Expense category *
              <select
                value={form.category}
                onChange={e => updateField('category', e.target.value)}
              >
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>

            <label>
              Amount (₱) *
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={e => updateField('amount', e.target.value)}
                placeholder="e.g. 250.00"
                required
              />
            </label>

            <label>
              Expense date *
              <input
                type="date"
                value={form.expense_date}
                onChange={e => updateField('expense_date', e.target.value)}
                required
              />
            </label>

            <label>
              Payment method *
              <select
                value={form.payment_method}
                onChange={e => updateField('payment_method', e.target.value)}
              >
                <option value="cash">Cash</option>
                <option value="gcash">GCash</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="other">Other</option>
              </select>
            </label>

            <label className="gcr-add-product-wide">
              Description / Notes
              <textarea
                rows="3"
                maxLength="500"
                value={form.description}
                onChange={e => updateField('description', e.target.value)}
                placeholder="Example: Transportation cost for rice delivery"
              />
            </label>
          </div>

          {error && <p className="gcr-stock-error">{error}</p>}
          {message && <p className="gcr-stock-success">{message}</p>}

          <div className="gcr-add-product-actions">
            {editingId && (
              <button
                type="button"
                className="gcr-secondary-button"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel edit
              </button>
            )}

            <button
              type="submit"
              className="gcr-primary-button"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update expense'
                  : 'Save expense'}
            </button>
          </div>
        </form>
      </section>

      <section className="gcr-catalog-panel">
        <div className="gcr-panel-heading">
          <div>
            <span className="gcr-eyebrow">EXPENSE HISTORY</span>
            <h2>Recorded expenses</h2>
            <p>Review, edit, or delete saved expense records.</p>
          </div>

          <div className="gcr-expense-actions">
            <button
              type="button"
              className="gcr-secondary-button"
              onClick={loadExpenses}
              disabled={loading}
            >
              {loading ? 'Loading...' : '↻ Refresh'}
            </button>
            <button
              type="button"
              className="gcr-primary-button"
              onClick={printExpenses}
              disabled={loading || filteredExpenses.length === 0}
            >
              Print Report
            </button>
          </div>
        </div>

        <div className="gcr-add-product-grid">
          <label>
            Start date
            <input type="date" value={filterStart} onChange={e => setFilterStart(e.target.value)} />
          </label>
          <label>
            End date
            <input type="date" min={filterStart || undefined} value={filterEnd} onChange={e => setFilterEnd(e.target.value)} />
          </label>
          <label>
            Category
            <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
              <option value="all">All categories</option>
              {categories.map(category => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <div className="gcr-add-product-actions">
            <button
              type="button"
              className="gcr-secondary-button"
              onClick={() => {
                setFilterStart('')
                setFilterEnd('')
                setFilterCategory('all')
              }}
            >
              Clear filters
            </button>
          </div>
        </div>
        <p className="gcr-message">
          Showing {filteredExpenses.length} record(s) · Filtered total: <strong>{money(filteredTotal)}</strong>
        </p>

        {loading ? (
          <p className="gcr-message">Loading expenses...</p>
        ) : filteredExpenses.length === 0 ? (
          <p className="gcr-message">
            No expenses recorded yet. Add your first expense above.
          </p>
        ) : (
          <div className="gcr-product-table-wrap">
            <table className="gcr-product-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Payment</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map(item => (
                  <tr key={item.id}>
                    <td>{new Date(`${item.expense_date}T00:00:00`).toLocaleDateString('en-PH')}</td>
                    <td>{item.category}</td>
                    <td>{item.description || '—'}</td>
                    <td>{item.payment_method === 'bank_transfer'
                      ? 'Bank transfer'
                      : item.payment_method.toUpperCase()}</td>
                    <td>{money(item.amount)}</td>
                    <td>
                      <div className="gcr-expense-actions">
                        <button
                          type="button"
                          className="gcr-secondary-button"
                          onClick={() => editExpense(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="gcr-danger-button"
                          onClick={() => deleteExpense(item)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="gcr-catalog-panel">
        <div className="gcr-panel-heading">
          <div>
            <span className="gcr-eyebrow">COST BREAKDOWN</span>
            <h2>Expenses by category</h2>
            <p>All-time totals grouped by expense category.</p>
          </div>
        </div>

        {categoryTotals.length === 0 ? (
          <p className="gcr-message">Category totals will appear after expenses are recorded.</p>
        ) : (
          <div className="gcr-expense-breakdown">
            {categoryTotals.map(([category, amount]) => (
              <div className="gcr-expense-breakdown-row" key={category}>
                <span>{category}</span>
                <strong>{money(amount)}</strong>
                <div className="gcr-expense-track">
                  <div
                    className="gcr-expense-bar"
                    style={{ width: `${totalExpenses ? amount / totalExpenses * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
