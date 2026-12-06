import { useState } from 'react'
import { adminList, isConfigured } from '../../lib/api'

export const KEY_STORE = 'wedding-admin-key'
export const hasAdminKey = () => Boolean(localStorage.getItem(KEY_STORE))

// Checks the password against the backend, remembers it on this device, then hands back the data.
export default function LoginForm({ onLoggedIn, autoFocus = true }) {
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!pw) return
    setBusy(true)
    setError('')
    try {
      const data = await adminList(pw)
      localStorage.setItem(KEY_STORE, pw)
      onLoggedIn(pw, data)
    } catch (err) {
      setError(err.auth ? 'That password isn’t right.' : err.message)
      setBusy(false)
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      <div className="field">
        <label htmlFor="admin-pw">Password</label>
        <input id="admin-pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus={autoFocus} />
      </div>
      {error && <p className="field__error" role="alert">{error}</p>}
      <button className="btn btn--primary" disabled={busy}>{busy ? 'Checking…' : 'Open dashboard'}</button>
      {!isConfigured && <p className="notice">Demo mode: any password works and data stays in this browser.</p>}
    </form>
  )
}
