import { useState } from 'react'
import { prettyPhone, whatsappLink } from '../../lib/phone'
import { fmtStamp } from '../../lib/format'
import { dietLabel } from '../form/GuestCard'
import { STATUS_LABEL, ageLabel, idTypeLabel, inviteLink, legLine, modeLabel, statusOf } from './shared'

function Row({ label, children }) {
  if (!children) return null
  return (
    <div className="detail-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <section className="detail-section">
      <h3>{title}</h3>
      {children}
    </section>
  )
}

/**
 * Everything we know about one family, the same view whether it was opened
 * from the invite list or from a response. Either `invite` or `response`
 * (or both, when matched) is given.
 */
export default function PersonDetails({ invite, response, onSend, onEdit, onDelete, onAddInvite }) {
  const [copied, setCopied] = useState(false)
  const status = statusOf(invite, response)
  const contact = response?.contact || {}
  const name = contact.name || invite?.name
  const phone = contact.phone || invite?.phone
  const t = response?.travel || {}
  const guests = response?.guests

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink(invite))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt('Copy this link', inviteLink(invite))
    }
  }

  return (
    <div className="details">
      <div className="details__top">
        {invite && <span className={`pill pill--${status}`}>{STATUS_LABEL[status]}</span>}
        {!invite && <span className="pill pill--pending">Not on invite list</span>}
        {response && <span className="pill pill--responded">{guests?.length || 0} guest{guests?.length === 1 ? '' : 's'}</span>}
        {response?.revisions > 1 && <span className="pill">Updated ×{response.revisions - 1}</span>}
      </div>

      <Section title="Contact">
        <dl className="detail-list">
          <Row label="Name">{name}</Row>
          <Row label="WhatsApp">{phone && <a href={whatsappLink(phone)} target="_blank" rel="noreferrer">{prettyPhone(phone)}</a>}</Row>
          {invite && response && prettyPhone(invite.phone) !== prettyPhone(contact.phone) && (
            <Row label="Invited on">{prettyPhone(invite.phone)}</Row>
          )}
          <Row label="Email">{contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}</Row>
          <Row label="From">{contact.city}</Row>
        </dl>
      </Section>

      {response ? (
        <>
          <Section title={`Who’s coming (${guests?.length || 0})`}>
            <ol className="detail-guests">
              {(guests || []).map((g, i) => (
                <li key={i}>
                  <div className="detail-guests__name">{g.name}</div>
                  <div className="detail-guests__meta">
                    {[ageLabel(g.ageGroup), dietLabel(g), idTypeLabel(g.idType)].filter(Boolean).join(' · ')}
                  </div>
                  {g.phone && (
                    <a className="detail-guests__phone" href={whatsappLink(g.phone)} target="_blank" rel="noreferrer">{prettyPhone(g.phone)}</a>
                  )}
                  <div className="detail-guests__ids">
                    {(g.idFiles || []).length === 0 && <em>No ID uploaded</em>}
                    {(g.idFiles || []).map((f, k) => (
                      <a key={k} href={f.url} target="_blank" rel="noreferrer">View ID {g.idFiles.length > 1 ? k + 1 : ''}</a>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </Section>

          <Section title="Travel">
            <dl className="detail-list">
              <Row label="Mode">{modeLabel(t.mode)}</Row>
              <Row label={t.mode === 'local' ? 'Check-in' : 'Arrive'}>{legLine(t.arrival) || '—'}</Row>
              <Row label={t.mode === 'local' ? 'Check-out' : 'Leave'}>{legLine(t.departure) || '—'}</Row>
              <Row label="Pickup">{t.needsPickup ? 'Yes, on arrival' : ''}</Row>
              <Row label="Drop">{t.needsDrop ? 'Yes, on departure' : ''}</Row>
            </dl>
          </Section>

          {response.notes && (
            <Section title="Notes">
              <p className="detail-notes">{response.notes}</p>
            </Section>
          )}
        </>
      ) : (
        invite?.guests?.length > 0 && (
          <Section title={`Party on the invite (${invite.guests.length + 1})`}>
            <ol className="detail-guests">
              {[invite.name, ...invite.guests].map((g, i) => (
                <li key={i}><div className="detail-guests__name">{g}</div></li>
              ))}
            </ol>
          </Section>
        )
      )}

      <Section title="History">
        <dl className="detail-list">
          {invite && <Row label="Invite">{invite.sentAt ? `Sent ${fmtStamp(invite.sentAt)}` : 'Not sent yet'}</Row>}
          {response && <Row label="Responded">{fmtStamp(response.submittedAt)}</Row>}
          {response && <Row label="Reference">{response.id.slice(0, 8).toUpperCase()}</Row>}
          {response?.folderUrl && !response.folderUrl.startsWith('#') && (
            <Row label="ID folder"><a href={response.folderUrl} target="_blank" rel="noreferrer">Open in Drive ↗</a></Row>
          )}
          {invite && (
            <Row label="Their link">
              <button type="button" className="link-btn" onClick={copyLink}>{copied ? 'Copied ✓' : 'Copy invite link'}</button>
            </Row>
          )}
        </dl>
      </Section>

      <div className="details__actions">
        {invite && (
          <button type="button" className={`btn btn--sm ${status === 'pending' ? 'btn--wa' : 'btn--wa-ghost'}`} onClick={() => onSend(invite)}>
            {status === 'pending' ? 'Send invite' : 'Send again'}
          </button>
        )}
        {!invite && phone && (
          <a className="btn btn--sm btn--wa-ghost" href={whatsappLink(phone)} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
        )}
        {!invite && response && (
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => onAddInvite(response)}>Add to invite list</button>
        )}
        {invite && <button type="button" className="btn btn--sm btn--ghost" onClick={() => onEdit(invite)}>Edit</button>}
        {invite && (
          <button
            type="button"
            className="btn btn--sm btn--danger"
            onClick={() => window.confirm(`Remove ${invite.name} from the invite list?${response ? ' Their response stays.' : ''}`) && onDelete(invite)}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  )
}
