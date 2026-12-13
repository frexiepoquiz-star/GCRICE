import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase.js'

const money = value =>
  `₱${Number(value || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

export default function CustomerLoyalty() {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [form, setForm] = useState({ full_name: '', phone: '' })

  async function loadCustomers() {
    setLoading(true)
    setError('')
    const { data, error } = await supabase
      .from('customers')
      .select('id, full_name, phone, points_balance, created_at')
      .order('created_at', { ascending: false })

    if (error) setError(error.message)
    else setCustomers(data || [])
    setLoading(false)
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return customers
    return customers.filter(customer =>
      customer.full_name.toLowerCase().includes(term) ||
      customer.phone.toLowerCase().includes(term)
    )
  }, [customers, search])

  const totalPoints = customers.reduce(
    (sum, customer) => sum + Number(customer.points_balance || 0),
    0
  )

  async function registerCustomer(event) {
    event.preventDefault()
    setError('')
    setMessage('')

    const fullName = form.full_name.trim()
    const phone = form.phone.trim()

    if (!fullName || !phone) {
      setError('Enter the customer name and mobile number.')
      return
    }

    setSaving(true)
    const { data, error } = await supabase
      .from('customers')
      .insert({ full_name: fullName, phone })
      .select('id, full_name, phone, points_balance, created_at')
      .single()

    if (error) {
      setError(
        error.code === '23505'
          ? 'This mobile number is already registered. Search for the customer instead.'
          : error.message
      )
    } else {
      setCustomers(previous => [data, ...previous])
      setForm({ full_name: '', phone: '' })
      setMessage('Customer registered successfully.')
    }
    setSaving(false)
  }

  async function viewHistory(customer) {
    setSelectedCustomer(customer)
    setHistory([])
    setHistoryLoading(true)
    const { data, error } = await supabase
      .from('loyalty_transactions')
      .select('id, points_change, transaction_type, description, created_at, reference_type, reference_id')
      .eq('customer_id', customer.id)
      .order('created_at', { ascending: false })

    if (error) setError(error.message)
    else setHistory(data || [])
    setHistoryLoading(false)
  }

  return (
    <div className="gcr-loyalty-page">
      <style>{`
        .gcr-loyalty-page { display:flex; flex-direction:column; gap:22px; color:#253c30; }
        .gcr-loyalty-page * { box-sizing:border-box; }
        .gcr-loyalty-page .gcr-banner {
          display:flex; align-items:center; justify-content:space-between; gap:20px;
          padding:30px 32px; min-height:150px; border-radius:18px;
          color:#fff; background:linear-gradient(120deg,#173d2e,#285b43);
          box-shadow:0 10px 24px rgba(23,61,46,.12);
        }
        .gcr-loyalty-page .gcr-banner .gcr-eyebrow { color:#c8dfc9; letter-spacing:1.4px; }
        .gcr-loyalty-page .gcr-banner h2 { color:#fff; font-size:clamp(23px,3vw,30px); margin:9px 0 7px; }
        .gcr-loyalty-page .gcr-banner p { color:#e0ebe2; margin:0; }
        .gcr-loyalty-mark { width:72px;height:72px;flex:0 0 72px;border-radius:20px;display:grid;place-items:center;background:#ffffff20;font-size:34px; }
        .gcr-loyalty-stats { display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px; }
        .gcr-loyalty-stat { background:#fff;border:1px solid #e3e9e2;border-radius:15px;padding:20px;box-shadow:0 5px 16px #1e37270b; }
        .gcr-loyalty-stat span { color:#718077;font-size:13px;font-weight:600; }
        .gcr-loyalty-stat strong { display:block;color:#173d2e;font-size:27px;margin:9px 0 4px; }
        .gcr-loyalty-stat small { color:#89958d;font-size:12px; }
        .gcr-loyalty-panel { background:#fff;border:1px solid #e3e9e2;border-radius:16px;padding:23px;box-shadow:0 5px 16px #1e37270a;min-width:0; }
        .gcr-loyalty-heading { display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:18px; }
        .gcr-loyalty-heading h2 { color:#173d2e;font-size:20px;margin:5px 0; }
        .gcr-loyalty-heading p { color:#718077;font-size:13px;margin:0; }
        .gcr-loyalty-eyebrow { color:#6e8c76;font-size:10px;font-weight:800;letter-spacing:1.3px; }
        .gcr-loyalty-form { display:grid;grid-template-columns:1fr 1fr auto;align-items:end;gap:14px; }
        .gcr-loyalty-form label { display:flex;flex-direction:column;gap:7px;color:#405449;font-size:13px;font-weight:650; }
        .gcr-loyalty-page input { width:100%;min-height:42px;border:1px solid #dce5dd;border-radius:9px;background:#fbfcfa;color:#253c30;padding:10px 12px;font:inherit;outline:none; }
        .gcr-loyalty-page input:focus { border-color:#4c8764;box-shadow:0 0 0 3px #4c87641f; }
        .gcr-loyalty-page button { border-radius:9px;min-height:40px;padding:9px 14px;font-weight:700;cursor:pointer; }
        .gcr-loyalty-page button:disabled { opacity:.55;cursor:not-allowed; }
        .gcr-loyalty-primary { background:#173d2e;color:white;border:1px solid #173d2e; }
        .gcr-loyalty-secondary { background:#f3f7f2;color:#173d2e;border:1px solid #dce7dc; }
        .gcr-loyalty-search { max-width:360px; }
        .gcr-loyalty-table-wrap { overflow-x:auto;border:1px solid #e3e9e2;border-radius:11px; }
        .gcr-loyalty-table { width:100%;min-width:620px;border-collapse:collapse; }
        .gcr-loyalty-table th { background:#f3f7f2;color:#52675a;font-size:11px;text-transform:uppercase;letter-spacing:.5px;padding:13px;text-align:left; }
        .gcr-loyalty-table td { padding:13px;border-top:1px solid #edf0ec;color:#425449;font-size:13px; }
        .gcr-loyalty-points { color:#245b43;font-weight:800; }
        .gcr-loyalty-message { padding:11px 13px;border-radius:9px;font-size:13px;margin:14px 0; }
        .gcr-loyalty-error { background:#fff1ee;color:#a43d2d; }
        .gcr-loyalty-success { background:#edf7ef;color:#27633b; }
        .gcr-loyalty-history { margin-top:18px;padding-top:18px;border-top:1px solid #e8eee8; }
        .gcr-loyalty-history h3 { margin:0 0 12px;color:#173d2e; }
        .gcr-loyalty-empty { color:#718077;font-size:13px;padding:14px 0; }
        @media(max-width:760px) {
          .gcr-loyalty-stats { grid-template-columns:1fr; }
          .gcr-loyalty-form { grid-template-columns:1fr; }
          .gcr-loyalty-heading { align-items:flex-start;flex-direction:column; }
          .gcr-loyalty-search { max-width:none;width:100%; }
          .gcr-loyalty-panel { padding:17px; }
          .gcr-loyalty-page .gcr-banner { padding:23px; }
        }
      `}</style>

      <section className="gcr-banner">
        <div>
          <span className="gcr-eyebrow">CUSTOMER RETENTION</span>
          <h2>Reward your regular customers.</h2>
          <p>Register customers and keep their loyalty points in one place.</p>
        </div>
        <div className="gcr-loyalty-mark">🎁</div>
      </section>

      <section className="gcr-loyalty-stats">
        <article className="gcr-loyalty-stat">
          <span>Registered customers</span>
          <strong>{customers.length}</strong>
          <small>Customer profiles saved</small>
        </article>
        <article className="gcr-loyalty-stat">
          <span>Points currently held</span>
          <strong>{totalPoints.toLocaleString('en-PH')}</strong>
          <small>Combined customer balances</small>
        </article>
        <article className="gcr-loyalty-stat">
          <span>Points earning rule</span>
          <strong>1 point</strong>
          <small>For every ₱50 spent on eligible purchases</small>
        </article>
      </section>

      <section className="gcr-loyalty-panel">
        <div className="gcr-loyalty-heading">
          <div>
            <span className="gcr-loyalty-eyebrow">CUSTOMER REGISTRATION</span>
            <h2>Register a customer</h2>
            <p>Use the customer's name and mobile number. No password is needed.</p>
          </div>
        </div>
        <form className="gcr-loyalty-form" onSubmit={registerCustomer}>
          <label>
            Customer full name
            <input
              value={form.full_name}
              onChange={event => setForm(previous => ({ ...previous, full_name: event.target.value }))}
              placeholder="Enter full name"
              maxLength="120"
              required
            />
          </label>
          <label>
            Mobile number
            <input
              type="tel"
              value={form.phone}
              onChange={event => setForm(previous => ({ ...previous, phone: event.target.value }))}
              placeholder="e.g. 09XXXXXXXXX"
              maxLength="30"
              required
            />
          </label>
          <button className="gcr-loyalty-primary" type="submit" disabled={saving}>
            {saving ? 'Registering...' : '+ Register customer'}
          </button>
        </form>
        {error && <p className="gcr-loyalty-message gcr-loyalty-error">{error}</p>}
        {message && <p className="gcr-loyalty-message gcr-loyalty-success">{message}</p>}
      </section>

      <section className="gcr-loyalty-panel">
        <div className="gcr-loyalty-heading">
          <div>
            <span className="gcr-loyalty-eyebrow">CUSTOMER DIRECTORY</span>
            <h2>Registered customers</h2>
            <p>Search customers and view their loyalty points history.</p>
          </div>
          <input
            className="gcr-loyalty-search"
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="Search name or mobile number"
            aria-label="Search customers"
          />
        </div>

        {loading ? (
          <p className="gcr-loyalty-empty">Loading customers...</p>
        ) : filteredCustomers.length === 0 ? (
          <p className="gcr-loyalty-empty">
            {customers.length ? 'No customers match your search.' : 'No customers registered yet.'}
          </p>
        ) : (
          <div className="gcr-loyalty-table-wrap">
            <table className="gcr-loyalty-table">
              <thead>
                <tr><th>Customer</th><th>Mobile number</th><th>Points balance</th><th>Registered</th><th>History</th></tr>
              </thead>
              <tbody>
                {filteredCustomers.map(customer => (
                  <tr key={customer.id}>
                    <td><strong>{customer.full_name}</strong></td>
                    <td>{customer.phone}</td>
                    <td className="gcr-loyalty-points">{Number(customer.points_balance || 0)} pts</td>
                    <td>{new Date(customer.created_at).toLocaleDateString('en-PH')}</td>
                    <td>
                      <button type="button" className="gcr-loyalty-secondary" onClick={() => viewHistory(customer)}>
                        View history
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedCustomer && (
          <div className="gcr-loyalty-history">
            <div className="gcr-loyalty-heading">
              <div>
                <span className="gcr-loyalty-eyebrow">LOYALTY ACTIVITY</span>
                <h3>{selectedCustomer.full_name} · {selectedCustomer.points_balance} points</h3>
              </div>
              <button type="button" className="gcr-loyalty-secondary" onClick={() => setSelectedCustomer(null)}>
                Close history
              </button>
            </div>
            {historyLoading ? (
              <p className="gcr-loyalty-empty">Loading points history...</p>
            ) : history.length === 0 ? (
              <p className="gcr-loyalty-empty">No points activity yet. Points history will appear after eligible purchases.</p>
            ) : (
              <div className="gcr-loyalty-table-wrap">
                <table className="gcr-loyalty-table">
                  <thead><tr><th>Date</th><th>Activity</th><th>Description</th><th>Points</th></tr></thead>
                  <tbody>
                    {history.map(item => (
                      <tr key={item.id}>
                        <td>{new Date(item.created_at).toLocaleString('en-PH')}</td>
                        <td>{item.transaction_type}</td>
                        <td>{item.description || '—'}</td>
                        <td className="gcr-loyalty-points">{item.points_change > 0 ? '+' : ''}{item.points_change}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
