import { useMemo, useState } from 'react'
import { wedding } from '../../config'
import { isValidPhone, phoneKey, prettyPhone } from '../../lib/phone'
import { fmtStamp } from '../../lib/format'
import Modal from './Modal'
import PhoneInput from '../form/PhoneInput'
import { STATUS_LABEL, buildMessage, statusOf } from './shared'

export const newInviteId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12)

// "Name, phone[, other guest, other guest…]" per line; commas or tabs (pasted from a spreadsheet).
function parseList(text) {
  const rows = []
  const bad = []
  text.split(/\r?\n/).forEach((line) => {
    if (!line.trim()) return
    const parts = line.split(/\t|,/).map((p) => p.trim()).filter(Boolean)
    const phoneIdx = parts.findIndex((p) => /^[+\d][\d\s()-]*$/.test(p) && p.replace(/\D/g, '').length >= 8)
    if (phoneIdx < 0) return bad.push(line)
    const phone = parts[phoneIdx]
    const rest = parts.filter((_, i) => i !== phoneIdx)
    if (!rest[0] || !isValidPhone(phone)) return bad.push(line)
    rows.push({ name: rest[0], phone: prettyPhone(phone), guests: rest.slice(1) })
  })
  return { rows, bad }
}

export function InviteForm({ initial, existing, onSubmit, onCancel }) {
  const [v, setV] = useState(() => ({ name: '', phone: '', ...initial, guests: initial?.guests?.length ? [...initial.guests] : [] }))
  const [error, setError] = useState('')
  const setGuest = (i, name) => setV((s) => ({ ...s, guests: s.guests.map((g, j) => (j === i ? name : g)) }))
  const dup = existing.find((i) => i.id !== initial?.id && isValidPhone(v.phone) && phoneKey(i.phone) === phoneKey(v.phone))

  const submit = (e) => {
    e.preventDefault()
    if (!v.name.trim()) return setError('Add a name.')
    if (!isValidPhone(v.phone)) return setError('That phone number doesn’t look right.')
    onSubmit({ ...v, name: v.name.trim(), phone: prettyPhone(v.phone), guests: v.guests.map((g) => g.trim()).filter(Boolean) })
  }

  return (
    <form onSubmit={submit} className="stack">
      <div className="field">
        <label htmlFor="inv-name">Full name</label>
        <input id="inv-name" value={v.name} onChange={(e) => setV((s) => ({ ...s, name: e.target.value }))} placeholder="e.g. Rajesh Sharma" autoCapitalize="words" autoFocus />
        <p className="field__hint">Used in the WhatsApp greeting and filled in as Guest 1 on their form.</p>
      </div>
      <div className="field">
        <label htmlFor="inv-phone">WhatsApp number</label>
        <PhoneInput id="inv-phone" value={v.phone} onChange={(phone) => setV((s) => ({ ...s, phone }))} />
        {dup && <p className="field__hint field__hint--warn">Already on the list as {dup.name}.</p>}
      </div>
      <div className="field">
        <span className="field__label">Others in their party <span className="field__optional">(optional)</span></span>
        <div className="guest-names">
          {v.guests.map((g, i) => (
            <div className="guest-names__row" key={i}>
              <span className="guest-names__num">{i + 2}</span>
              <input value={g} onChange={(e) => setGuest(i, e.target.value)} placeholder="Full name, as on ID" aria-label={`Guest ${i + 2} name`} autoCapitalize="words" />
              <button type="button" className="icon-btn icon-btn--danger" aria-label={`Remove guest ${i + 2}`} onClick={() => setV((s) => ({ ...s, guests: s.guests.filter((_, j) => j !== i) }))}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
          ))}
          <button type="button" className="link-btn guest-names__add" onClick={() => setV((s) => ({ ...s, guests: [...s.guests, ''] }))}>+ Add a guest</button>
        </div>
        <p className="field__hint">These names are filled in on their form when they open your invite link. They can still change them.</p>
      </div>
      {error && <p className="field__error" role="alert">{error}</p>}
      <div className="row-end">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn--primary">{initial?.id ? 'Save' : 'Add invite'}</button>
      </div>
    </form>
  )
}

function BulkForm({ existing, onSubmit, onCancel }) {
  const [text, setText] = useState('')
  const { rows, bad } = useMemo(() => parseList(text), [text])
  const known = new Set(existing.map((i) => phoneKey(i.phone)))
  const fresh = []
  rows.forEach((r) => {
    const k = phoneKey(r.phone)
    if (!known.has(k)) { known.add(k); fresh.push(r) }
  })
  const dupes = rows.length - fresh.length
  return (
    <div className="stack">
      <p className="muted">
        One family per line: <strong>name, phone</strong>, then optionally the other guests’ names. You can also paste columns
        straight from a spreadsheet. Numbers without a + code are treated as Indian; add the code for others (e.g. +44 7700 900123).
      </p>
      <div className="field">
        <label htmlFor="bulk">List</label>
        <textarea id="bulk" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Rajesh Sharma, 98765 43210, Sunita Sharma, Aarav Sharma\nPriya Iyer, +91 99887 76655'} />
      </div>
      {text.trim() && (
        <p className="muted">
          <strong>{fresh.length}</strong> to add
          {dupes > 0 && <> · {dupes} already on the list</>}
          {bad.length > 0 && <> · <span className="text-error">{bad.length} line{bad.length > 1 ? 's' : ''} without a valid number</span></>}
        </p>
      )}
      <div className="row-end">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn--primary" disabled={!fresh.length} onClick={() => onSubmit(fresh)}>
          Add {fresh.length || ''} invite{fresh.length === 1 ? '' : 's'}
        </button>
      </div>
    </div>
  )
}

function TemplateEditor({ template, onSave, onCancel }) {
  const [t, setT] = useState(template)
  const sample = { id: 'abc123', name: 'Rajesh Sharma' }
  const insert = (token) => setT((s) => `${s}${s.endsWith(' ') || s.endsWith('\n') || !s ? '' : ' '}${token}`)
  return (
    <div className="stack">
      <p className="muted">The starting message for every invite. You can still tweak each one before it goes to WhatsApp.</p>
      <div className="field">
        <label htmlFor="tpl">Message</label>
        <textarea id="tpl" rows={7} value={t} onChange={(e) => setT(e.target.value)} />
        <p className="field__hint">
          <button type="button" className="token" onClick={() => insert('{name}')}>{'{name}'}</button> becomes their name,{' '}
          <button type="button" className="token" onClick={() => insert('{link}')}>{'{link}'}</button> their personal link to the form.
          *bold* and _italics_ work in WhatsApp.
        </p>
      </div>
      <div>
        <p className="eyebrow">Preview</p>
        <div className="wa-preview">{buildMessage(t, sample)}</div>
      </div>
      {!t.includes('{link}') && <p className="field__hint field__hint--warn">Tip: include {'{link}'} so their form is pre-filled and their response is matched.</p>}
      <div className="row-end">
        <button type="button" className="link-btn" onClick={() => setT(wedding.inviteMessage)}>Reset to default</button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn--primary" onClick={() => onSave(t)}>Save message</button>
      </div>
    </div>
  )
}

const FILTERS = [
  ['all', 'All'],
  ['pending', 'To send'],
  ['sent', 'Sent'],
  ['responded', 'Responded'],
]

export default function Invites({ invites, matchFor, template, onSave, onSaveTemplate, onOpen, onCompose }) {
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [modal, setModal] = useState(null) // 'add' | 'bulk' | 'message'

  const statusFor = (inv) => statusOf(inv, matchFor(inv))
  const counts = useMemo(() => {
    const c = { all: invites.length, pending: 0, sent: 0, responded: 0 }
    invites.forEach((i) => c[statusFor(i)]++)
    return c
  }, [invites, matchFor]) // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const digits = q.replace(/\D/g, '')
    return invites
      .filter((i) => filter === 'all' || statusFor(i) === filter)
      .filter((i) => !needle || [i.name, ...(i.guests || [])].join(' ').toLowerCase().includes(needle) || (digits.length >= 3 && i.phone.replace(/\D/g, '').includes(digits)))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [invites, filter, q, matchFor]) // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => setModal(null)

  return (
    <section className="admin-section">
      <div className="toolbar">
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setModal('add')}>+ Add invite</button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setModal('bulk')}>Paste a list</button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => setModal('message')}>Default message</button>
      </div>

      {invites.length > 0 && (
        <>
          <input className="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or number" aria-label="Search invites" />
          <div className="filters" role="group" aria-label="Filter invites">
            {FILTERS.map(([id, label]) => (
              <button key={id} type="button" className={`filter ${filter === id ? 'filter--on' : ''}`} onClick={() => setFilter(id)} aria-pressed={filter === id}>
                {label} <small>{counts[id]}</small>
              </button>
            ))}
          </div>
        </>
      )}

      {invites.length === 0 ? (
        <div className="empty">
          <h3>No invites yet</h3>
          <p>Add the people you’re inviting, then send each one a WhatsApp invite with a single tap.</p>
        </div>
      ) : shown.length === 0 ? (
        <p className="empty">No one matches.</p>
      ) : (
        <ul className="invite-list">
          {shown.map((inv) => {
            const resp = matchFor(inv)
            const status = statusOf(inv, resp)
            return (
              <li key={inv.id} className="invite">
                <button type="button" className="invite__main card-btn" onClick={() => onOpen({ invite: inv, response: resp })}>
                  <span className="invite__top">
                    <span className="invite__name">{inv.name}</span>
                    <span className={`pill pill--${status}`}>
                      {status === 'responded' ? `Responded · ${resp.guests?.length || 0}` : STATUS_LABEL[status]}
                    </span>
                  </span>
                  {inv.guests?.length > 0 && (
                    <span className="invite__guests"><span>+{inv.guests.length}:</span> {inv.guests.join(', ')}</span>
                  )}
                  <span className="invite__meta">
                    {prettyPhone(inv.phone)}
                    {inv.sentAt && <> · sent {fmtStamp(inv.sentAt)}</>}
                  </span>
                </button>
                <div className="invite__actions">
                  <button type="button" className={`btn btn--sm ${status === 'pending' ? 'btn--wa' : 'btn--wa-ghost'}`} onClick={() => onCompose(inv)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" /><path d="M8.8 8.6c.2-.5.4-.5.7-.5h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.3.6 1.4 2 3 2.6.2.1.4 0 .5-.1l.7-.8c.2-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3 0 .4-.1 1.1-.7 1.5-.5.4-1.3.6-2.4.3-1.6-.5-3.7-2-4.7-3.9-.8-1.3-.9-2.6-.7-3.1z" /></svg>
                    {status === 'pending' ? 'Send invite' : 'Send again'}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {modal === 'add' && (
        <Modal title="Add an invite" onClose={close}>
          <InviteForm existing={invites} onCancel={close} onSubmit={(v) => { onSave([{ ...v, id: newInviteId(), sentAt: '' }]); close() }} />
        </Modal>
      )}
      {modal === 'bulk' && (
        <Modal title="Paste a list" onClose={close}>
          <BulkForm existing={invites} onCancel={close} onSubmit={(rows) => { onSave(rows.map((r) => ({ ...r, id: newInviteId(), sentAt: '' }))); close() }} />
        </Modal>
      )}
      {modal === 'message' && (
        <Modal title="Default message" onClose={close}>
          <TemplateEditor template={template} onCancel={close} onSave={(t) => { onSaveTemplate(t); close() }} />
        </Modal>
      )}
    </section>
  )
}
