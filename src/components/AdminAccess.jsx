
import { useState } from 'react'
import { supabase } from '../lib/supabase.js'

const OWNER_ID = 'b1c18b44-52b3-413d-a6dd-2f08f96c6f6d'

export default function AdminAccess() {
  const [mode, setMode] = useState(
    window.location.pathname === '/admin/reset-password'
      ? 'reset'
      : 'login'
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setMessage(error.message)
      setLoading(false)
      return
    }

    if (data.user?.id !== OWNER_ID) {
      await supabase.auth.signOut()
      setMessage('Access denied. This account is not an administrator.')
      setLoading(false)
      return
    }

    window.location.replace('/admin/dashboard')
  }

  async function handleForgotPassword(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    })

    setLoading(false)

    if (error) {
      setMessage(error.message)
    } else {
      setMessage(
        'Recovery email sent! Check your inbox and spam folder.'
      )
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    if (newPassword.length < 8) {
      setMessage('Your password must contain at least 8 characters.')
      setLoading(false)
      return
    }

    if (newPassword !== confirmPassword) {
      setMessage('Your passwords do not match.')
      setLoading(false)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()

    if (!user || user.id !== OWNER_ID) {
      setMessage(
        'Your recovery session is invalid or expired. Please request another recovery email.'
      )
      setLoading(false)
      return
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    })

    setLoading(false)

    if (error) {
      setMessage(error.message)
      return
    }

    await supabase.auth.signOut()

    setPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setMode('login')
    setMessage('Password updated successfully! You can now log in.')
  }

  return (
    <main className="admin-access">
      <section className="admin-access__card">
        <h1>GCRICE</h1>

        <p className="admin-access__subtitle">
          {mode === 'login' && 'Administrator Login'}
          {mode === 'forgot' && 'Recover Your Password'}
          {mode === 'reset' && 'Create a New Password'}
        </p>

        {mode === 'login' && (
          <form onSubmit={handleLogin}>
            <label>Email address</label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />

            <label>Password</label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Log In'}
            </button>

            <button
              type="button"
              className="admin-access__link"
              onClick={() => {
                setMode('forgot')
                setMessage('')
              }}
            >
              Forgot Password?
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword}>
            <label>Registered email address</label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Sending...' : 'Send Recovery Email'}
            </button>

            <button
              type="button"
              className="admin-access__link"
              onClick={() => {
                setMode('login')
                setMessage('')
              }}
            >
              Back to Login
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleResetPassword}>
            <label>New password</label>

            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              minLength={8}
              required
            />

            <label>Confirm new password</label>

            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              minLength={8}
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        {message && (
          <p className="admin-access__message" role="status">
            {message}
          </p>
        )}

        <a className="admin-access__back" href="/">
          Back to Customer Website
        </a>
      </section>
    </main>
  )
}
