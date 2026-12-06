import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MANDALA } from '../lib/assets'
import { wedding } from '../config'
import { adminList, adminSaveInvites, adminDeleteInvites, adminSaveSettings, isConfigured } from '../lib/api'
import { phoneKey } from '../lib/phone'
import { ago } from '../lib/format'
import Invites, { InviteForm, newInviteId } from '../components/admin/Invites'
import Responses from '../components/admin/Responses'
import PersonDetails from '../components/admin/PersonDetails'
import Compose from '../components/admin/Compose'
import Modal from '../components/admin/Modal'
import LoginForm, { KEY_STORE } from '../components/admin/LoginForm'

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

// Older saved messages started "Namaste {name} 🙏"; the default no longer has the emoji.
const cleanTemplate = (t) => (t || wedding.inviteMessage).replace(/\{name\}\s*🙏/u, '{name},')

function LoginScreen({ onLoggedIn }) {
  return (
    <div className="admin-login">
      <div className="admin-login__card">
        <img src={MANDALA} alt="" aria-hidden="true" />
        <p className="eyebrow">Family only</p>
        <h1>{wedding.bride} &amp; {wedding.groom}</h1>
        <p className="admin-login__sub">Guest list &amp; invitations</p>
        <LoginForm onLoggedIn={onLoggedIn} />
        <Link to="/" className="admin-login__back">← Back to the website</Link>
      </div>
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
  // Shared pop-ups: { kind: 'person', inviteId?, responseId? } | { kind: 'compose', inviteId } | { kind: 'edit', inviteId } | { kind: 'new', draft }
  const [sheet, setSheet] = useState(null)
  const [, tick] = useState(0)

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(KEY_STORE)
    setKey('')
    setData(null)
  }, [])

  const refresh = useCallback(async () => {
    if (!key) return
    setRefreshing(true)
    try {
      setData(await adminList(key))
      setSynced(Date.now())
      setSyncError('')
    } catch (err) {
      if (err.auth) logout()
      else setSyncError(err.message)
    } finally {
      setRefreshing(false)
    }
  }, [key, logout])

  // Load with a remembered password, then poll while the tab is visible.
  useEffect(() => {
    if (!key) return
    if (!data) refresh()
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
  const template = cleanTemplate(data?.settings?.template)

  // Match invites ↔ responses: by personal link first, then by phone number.
  const { matchFor, inviteFor } = useMemo(() => {
    const byInvite = new Map()
    const byPhone = new Map()
    for (const r of responses) {
      if (r.inviteId) byInvite.set(r.inviteId, r)
      const pk = phoneKey(r.contact?.phone)
      if (pk && !byPhone.has(pk)) byPhone.set(pk, r)
    }
    const match = (inv) => byInvite.get(inv.id) || byPhone.get(phoneKey(inv.phone)) || null
    const invByResponse = new Map()
    invites.forEach((inv) => {
      const r = match(inv)
      if (r && !invByResponse.has(r.id)) invByResponse.set(r.id, inv)
    })
    return { matchFor: match, inviteFor: (r) => invByResponse.get(r.id) || null }
  }, [invites, responses])

  const stats = useMemo(() => ({
    invites: invites.length,
    sent: invites.filter((i) => i.sentAt || matchFor(i)).length,
    responded: invites.filter((i) => matchFor(i)).length,
    guests: responses.reduce((n, r) => n + (r.guests?.length || 0), 0),
  }), [invites, responses, matchFor])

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

  const deleteInvite = (inv) => {
    setSheet(null)
    setData((d) => ({ ...d, invites: d.invites.filter((i) => i.id !== inv.id) }))
    return withErrors(async () => {
      const res = await adminDeleteInvites(key, [inv.id])
      setData((d) => ({ ...d, invites: res.invites }))
    })
  }

  const saveTemplate = (t) => {
    setData((d) => ({ ...d, settings: { ...d.settings, template: t } }))
    return withErrors(() => adminSaveSettings(key, { template: t }))
  }

  if (!key || !data) {
    if (key && !syncError) return <div className="admin-loading"><span className="spinner spinner--dark" /> Loading…</div>
    return <LoginScreen onLoggedIn={(pw, d) => { setData(d); setSynced(Date.now()); setKey(pw) }} />
  }

  // Resolve the open pop-up against the latest data so it stays current while polling.
  const sheetInvite = sheet?.inviteId ? invites.find((i) => i.id === sheet.inviteId) : null
  const sheetResponse = sheet?.kind === 'person'
    ? (sheet.responseId ? responses.find((r) => r.id === sheet.responseId) : null) || (sheetInvite ? matchFor(sheetInvite) : null)
    : null
  const openPerson = ({ invite, response }) => setSheet({ kind: 'person', inviteId: invite?.id, responseId: response?.id })
  const close = () => setSheet(null)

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
            template={template}
            onSave={saveInvites}
            onSaveTemplate={saveTemplate}
            onOpen={openPerson}
            onCompose={(inv) => setSheet({ kind: 'compose', inviteId: inv.id })}
          />
        ) : (
          <Responses responses={responses} inviteFor={inviteFor} onOpen={openPerson} />
        )}
      </main>

      {sheet?.kind === 'person' && (sheetInvite || sheetResponse) && (
        <Modal title={sheetResponse?.contact?.name || sheetInvite?.name} onClose={close}>
          <PersonDetails
            invite={sheetInvite}
            response={sheetResponse}
            onSend={(inv) => setSheet({ kind: 'compose', inviteId: inv.id })}
            onEdit={(inv) => setSheet({ kind: 'edit', inviteId: inv.id })}
            onDelete={deleteInvite}
            onAddInvite={(r) => setSheet({
              kind: 'new',
              draft: { name: r.contact?.name || '', phone: r.contact?.phone || '', guests: (r.guests || []).slice(1).map((g) => g.name) },
            })}
          />
        </Modal>
      )}
      {sheet?.kind === 'compose' && sheetInvite && (
        <Modal title="Send invite" onClose={close}>
          <Compose
            invite={sheetInvite}
            template={template}
            onCancel={close}
            onSent={(inv) => { saveInvites([{ ...inv, sentAt: new Date().toISOString() }]); close() }}
          />
        </Modal>
      )}
      {sheet?.kind === 'edit' && sheetInvite && (
        <Modal title="Edit invite" onClose={close}>
          <InviteForm
            initial={sheetInvite}
            existing={invites}
            onCancel={() => setSheet({ kind: 'person', inviteId: sheetInvite.id })}
            onSubmit={(v) => { saveInvites([{ ...sheetInvite, ...v }]); setSheet({ kind: 'person', inviteId: sheetInvite.id }) }}
          />
        </Modal>
      )}
      {sheet?.kind === 'new' && (
        <Modal title="Add to invite list" onClose={close}>
          <InviteForm
            initial={sheet.draft}
            existing={invites}
            onCancel={close}
            onSubmit={(v) => { const id = newInviteId(); saveInvites([{ ...v, id, sentAt: '' }]); setSheet({ kind: 'person', inviteId: id }) }}
          />
        </Modal>
      )}
    </div>
  )
}
