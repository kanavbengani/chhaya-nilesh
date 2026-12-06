import { useMemo, useState } from 'react'
import { prettyPhone, whatsappLink } from '../../lib/phone'
import { fmtDate, fmtTime, fmtStamp } from '../../lib/format'
import { MODES } from '../../pages/Rsvp'
import { AGE_GROUPS, ID_TYPES, dietLabel } from '../form/GuestCard'

const label = (list, v) => list.find(([k]) => k === v)?.[1] || v
const modeLabel = (m) => MODES.find((x) => x.id === m)?.label || m

function legLine(leg) {
  if (!leg?.date) return '—'
  return [fmtDate(leg.date), fmtTime(leg.time), leg.ref, leg.point].filter(Boolean).join(' · ')
}

// Who arrives when, and how many pickups each day: the hospitality team's main question.
function ArrivalSummary({ responses }) {
  const days = useMemo(() => {
    const m = new Map()
    responses.forEach((r) => {
      const d = r.travel?.arrival?.date
      if (!d) return
      const row = m.get(d) || { date: d, guests: 0, parties: 0, pickups: 0 }
      row.guests += r.guests?.length || 0
      row.parties += 1
      if (r.travel?.needsPickup) row.pickups += r.guests?.length || 0
      m.set(d, row)
    })
    return [...m.values()].sort((a, b) => a.date.localeCompare(b.date))
  }, [responses])
  if (!days.length) return null
  return (
    <div className="arrivals">
      <p className="eyebrow">Arrivals by day</p>
      <ul>
        {days.map((d) => (
          <li key={d.date}>
            <strong>{fmtDate(d.date)}</strong>
            <span>{d.guests} guest{d.guests === 1 ? '' : 's'}</span>
            {d.pickups > 0 && <span className="pill pill--sent">{d.pickups} need pickup</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Responses({ responses, invitedIds }) {
  const [q, setQ] = useState('')
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase()
    if (!n) return responses
    return responses.filter((r) =>
      [r.contact?.name, r.contact?.phone, r.contact?.city, ...(r.guests || []).flatMap((g) => [g.name, g.phone])].join(' ').toLowerCase().includes(n)
    )
  }, [responses, q])

  if (!responses.length) {
    return (
      <div className="empty">
        <h3>No responses yet</h3>
        <p>As guests fill in the travel &amp; guest form, they’ll appear here (this page refreshes itself every 30 seconds).</p>
      </div>
    )
  }

  return (
    <section className="admin-section">
      <ArrivalSummary responses={responses} />
      <input className="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search guests or city" aria-label="Search responses" />
      <ul className="resp-list">
        {shown.map((r) => {
          const t = r.travel || {}
          return (
            <li key={r.id} className="resp">
              <header className="resp__head">
                <div>
                  <h3>{r.contact?.name}</h3>
                  <p className="invite__meta">
                    <a href={whatsappLink(r.contact?.phone)} target="_blank" rel="noreferrer">{prettyPhone(r.contact?.phone)}</a>
                    {r.contact?.city && <> · from {r.contact.city}</>}
                  </p>
                </div>
                <time className="resp__time">{fmtStamp(r.submittedAt)}</time>
              </header>

              <div className="tags">
                <span className="pill pill--responded">{r.guests?.length || 0} guest{r.guests?.length === 1 ? '' : 's'}</span>
                <span className="pill">{modeLabel(t.mode)}</span>
                {t.needsPickup && <span className="pill pill--sent">Pickup</span>}
                {t.needsDrop && <span className="pill pill--sent">Drop</span>}
                {r.revisions > 1 && <span className="pill">Updated ×{r.revisions - 1}</span>}
                {!invitedIds.has(r.id) && <span className="pill pill--pending">Not on invite list</span>}
              </div>

              <dl className="resp__travel">
                <div><dt>Arrive</dt><dd>{legLine(t.arrival)}</dd></div>
                <div><dt>Leave</dt><dd>{legLine(t.departure)}</dd></div>
              </dl>

              <ol className="resp__guests">
                {(r.guests || []).map((g, i) => (
                  <li key={i}>
                    <span className="resp__gname">{g.name}</span>
                    {g.phone && (
                      <a className="resp__gphone" href={whatsappLink(g.phone)} target="_blank" rel="noreferrer">{prettyPhone(g.phone)}</a>
                    )}
                    <span className="resp__gmeta">{label(AGE_GROUPS, g.ageGroup).replace(/ \(.*\)/, '')} · {dietLabel(g)} · {label(ID_TYPES, g.idType)}</span>
                    <span className="resp__ids">
                      {(g.idFiles || []).length === 0 && <em>No ID</em>}
                      {(g.idFiles || []).map((f, k) => (
                        <a key={k} href={f.url} target="_blank" rel="noreferrer">ID {k + 1}</a>
                      ))}
                    </span>
                  </li>
                ))}
              </ol>

              {r.contact?.email && <p className="resp__note"><strong>Email:</strong> {r.contact.email}</p>}
              {r.notes && <p className="resp__note"><strong>Notes:</strong> {r.notes}</p>}
              {r.folderUrl && !r.folderUrl.startsWith('#') && (
                <a className="resp__folder" href={r.folderUrl} target="_blank" rel="noreferrer">Open ID folder ↗</a>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
