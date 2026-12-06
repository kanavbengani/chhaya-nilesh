import { useCallback, useEffect, useMemo, useState } from 'react'
import { MANDALA } from '../lib/assets'
import { Link } from 'react-router-dom'
import { wedding } from '../config'
import { adminList, adminSaveInvites, adminDeleteInvites, adminSaveSettings, isConfigured } from '../lib/api'
import { phoneKey } from '../lib/phone'
import { ago } from '../lib/format'
import Invites from '../components/admin/Invites'
import Responses from '../components/admin/Responses'

const KEY_STORE = 'wedding-admin-key'
const POLL_MS = 30_000

// A family may submit more than once ("send again if plans change"): keep the latest per party.
function latestResponses(responses) {
  const byParty = new Map()
  const sorted = [...responses].sort((a, b) => (a.submittedAt || '').localeCompare(b.submittedAt || ''))
  for (const r of sorted) {
    const k = r.inviteId || `p:${phoneKey(r.contact?.phone)}`
    const prev = byParty.get(k)
    byParty.set(k, { ...r, revisions: (prev?.revisions || 0) + 1 })
  }
  return [...byParty.values()].sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
}

function Login({ onLogin }) {
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!pw) return
    setBusy(true)
    setError('')
    try {
      await onLogin(pw)
    } catch (err) {
      setError(err.auth ? 'That password isn’t right.' : err.message)
      setBusy(false)
    }
  }
  return (
    <div className="admin-login">
      <form className="admin-login__card" onSubmit={submit}>
        <img src={MANDALA} alt="" aria-hidden="true" />
        <p className="eyebrow">Family only</p>
        <h1>{wedding.bride} &amp; {wedding.groom}</h1>
        <p className="admin-login__sub">Guest list &amp; invitations</p>
        <div className="field">
          <label htmlFor="admin-pw">Password</label>
          <input id="admin-pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus />
        </div>
        {error && <p className="field__error" role="alert">{error}</p>}
        <button className="btn btn--primary" disabled={busy}>{busy ? 'Checking…' : 'Open dashboard'}</button>
        {!isConfigured && <p className="notice">Demo mode: any password works and data stays in this browser.</p>}
        <Link to="/" className="admin-login__back">← Back to the website</Link>
      </form>
    </div>
  )
}

export default function Admin() {
  const [key, setKey] = useState(() => localStorage.getItem(KEY_STORE) || '')
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('invites')
  const [synced, setSynced] = useState(null)
  const [syncError, setSyncError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [, tick] = useState(0)

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  const load = useCallback(async (k) => {
    const d = await adminList(k)
    setData(d)
    setSynced(Date.now())
    setSyncError('')
    return d
  }, [])

  const login = async (pw) => {
    await load(pw)
    localStorage.setItem(KEY_STORE, pw)
    setKey(pw)
  }

  const logout = () => {
    localStorage.removeItem(KEY_STORE)
    setKey('')
    setData(null)
  }

  const refresh = useCallback(async () => {
    if (!key) return
    setRefreshing(true)
    try {
      await load(key)
    } catch (err) {
      if (err.auth) logout()
      else setSyncError(err.message)
    } finally {
      setRefreshing(false)
    }
  }, [key, load])

  // Initial load with a remembered password, then poll while the tab is visible.
  useEffect(() => {
    if (!key) return
    refresh()
    const t = setInterval(() => document.visibilityState === 'visible' && refresh(), POLL_MS)
    const onVis = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 10_000)
    return () => clearInterval(t)
  }, [])

  const responses = useMemo(() => latestResponses(data?.responses || []), [data?.responses])
  const invites = data?.invites || []

  // Match each invite to its response by invite link first, then by phone number.
  const matchFor = useMemo(() => {
    const byInvite = new Map()
    const byPhone = new Map()
    for (const r of responses) {
      if (r.inviteId) byInvite.set(r.inviteId, r)
      const pk = phoneKey(r.contact?.phone)
      if (pk && !byPhone.has(pk)) byPhone.set(pk, r)
    }
    return (inv) => byInvite.get(inv.id) || byPhone.get(phoneKey(inv.phone)) || null
  }, [responses])

  const invitedIds = useMemo(() => {
    const ids = new Set()
    invites.forEach((inv) => {
      const r = matchFor(inv)
      if (r) ids.add(r.id)
    })
    return ids
  }, [invites, matchFor])

  const stats = useMemo(() => {
    const responded = invites.filter((i) => matchFor(i)).length
    return {
      invites: invites.length,
      sent: invites.filter((i) => i.sentAt || matchFor(i)).length,
      responded,
      guests: responses.reduce((n, r) => n + (r.guests?.length || 0), 0),
    }
  }, [invites, responses, matchFor])

  const withErrors = async (fn) => {
    try {
      await fn()
    } catch (err) {
      if (err.auth) return logout()
      setSyncError(err.message)
      refresh()
    }
  }

  const saveInvites = (list) => {
    setData((d) => {
      const map = new Map(d.invites.map((i) => [i.id, i]))
      list.forEach((i) => map.set(i.id, { ...map.get(i.id), ...i }))
      return { ...d, invites: [...map.values()] }
    })
    return withErrors(async () => {
      const res = await adminSaveInvites(key, list)
      setData((d) => ({ ...d, invites: res.invites }))
    })
  }

  const deleteInvites = (ids) => {
    setData((d) => ({ ...d, invites: d.invites.filter((i) => !ids.includes(i.id)) }))
    return withErrors(async () => {
      const res = await adminDeleteInvites(key, ids)
      setData((d) => ({ ...d, invites: res.invites }))
    })
  }

  const saveTemplate = (template) => {
    setData((d) => ({ ...d, settings: { ...d.settings, template } }))
    return withErrors(() => adminSaveSettings(key, { template }))
  }

  if (!key || !data) {
    if (key && !data && !syncError) return <div className="admin-loading"><span className="spinner spinner--dark" /> Loading…</div>
    return <Login onLogin={login} />
  }

  return (
    <div className="admin">
      <header className="admin__bar">
        <div className="admin__bar-inner">
          <Link to="/" className="nav__brand" aria-label="Website home">{wedding.bride[0]}<span>&amp;</span>{wedding.groom[0]}</Link>
          <div className="admin__sync">
            <button type="button" className={`icon-btn ${refreshing ? 'icon-btn--spin' : ''}`} onClick={refresh} aria-label="Refresh">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" /></svg>
            </button>
            <span>{synced ? `Updated ${ago(synced)}` : ''}</span>
          </div>
          <button type="button" className="link-btn" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="admin__main">
        {!isConfigured && <p className="notice">Demo mode: Google Sheets isn’t connected, so everything is saved in this browser only.</p>}
        {syncError && <p className="notice notice--error">{syncError}</p>}

        <div className="stats">
          <div className="stat"><span>{stats.invites}</span>Invites</div>
          <div className="stat"><span>{stats.sent}</span>Sent</div>
          <div className="stat"><span>{stats.responded}</span>Responded</div>
          <div className="stat stat--accent"><span>{stats.guests}</span>Guests</div>
        </div>

        {(data.sheetUrl || data.folderUrl) && (
          <div className="admin__links">
            {data.sheetUrl && <a href={data.sheetUrl} target="_blank" rel="noreferrer">Open Google Sheet ↗</a>}
            {data.folderUrl && <a href={data.folderUrl} target="_blank" rel="noreferrer">ID folder in Drive ↗</a>}
          </div>
        )}

        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'invites'} className={tab === 'invites' ? 'tab tab--on' : 'tab'} onClick={() => setTab('invites')}>
            Invites <small>{invites.length}</small>
          </button>
          <button role="tab" aria-selected={tab === 'responses'} className={tab === 'responses' ? 'tab tab--on' : 'tab'} onClick={() => setTab('responses')}>
            Responses <small>{responses.length}</small>
          </button>
        </div>

        {tab === 'invites' ? (
          <Invites
            invites={invites}
            matchFor={matchFor}
            template={data.settings?.template || wedding.inviteMessage}
            onSave={saveInvites}
            onDelete={deleteInvites}
            onSaveTemplate={saveTemplate}
          />
        ) : (
          <Responses responses={responses} invitedIds={invitedIds} />
        )}
      </main>
    </div>
  )
}
