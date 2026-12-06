import { useMemo, useState } from 'react'
import { prettyPhone } from '../../lib/phone'
import { fmtDate, fmtStamp } from '../../lib/format'
import { legLine, modeLabel } from './shared'

// Who arrives when, and how many pickups each day: the hospitality team's main question.
function ArrivalSummary({ responses }) {
  const days = useMemo(() => {
    const m = new Map()
    responses.forEach((r) => {
      const d = r.travel?.arrival?.date
      if (!d) return
      const row = m.get(d) || { date: d, guests: 0, pickups: 0 }
      row.guests += r.guests?.length || 0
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

export default function Responses({ responses, inviteFor, onOpen }) {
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
      <input className="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search guests, number or city" aria-label="Search responses" />
      <ul className="resp-list">
        {shown.map((r) => {
          const t = r.travel || {}
          const invite = inviteFor(r)
          const n = r.guests?.length || 0
          const missingIds = (r.guests || []).filter((g) => !(g.idFiles || []).length).length
          return (
            <li key={r.id}>
              <button type="button" className="resp card-btn" onClick={() => onOpen({ invite, response: r })}>
                <span className="resp__head">
                  <span className="invite__name">{r.contact?.name}</span>
                  <time className="resp__time">{fmtStamp(r.submittedAt)}</time>
                </span>
                <span className="invite__meta">
                  {prettyPhone(r.contact?.phone)}
                  {r.contact?.city && <> · from {r.contact.city}</>}
                </span>
                <span className="resp__arrive">
                  {t.mode === 'local' ? 'Check-in' : 'Arrives'}: {legLine(t.arrival) || '—'}
                </span>
                <span className="tags">
                  <span className="pill pill--responded">{n} guest{n === 1 ? '' : 's'}</span>
                  <span className="pill">{modeLabel(t.mode)}</span>
                  {t.needsPickup && <span className="pill pill--sent">Pickup</span>}
                  {t.needsDrop && <span className="pill pill--sent">Drop</span>}
                  {missingIds > 0 && <span className="pill pill--pending">{missingIds} ID missing</span>}
                  {r.revisions > 1 && <span className="pill">Updated</span>}
                  {!invite && <span className="pill pill--pending">Not on invite list</span>}
                </span>
                <span className="resp__guestnames">{(r.guests || []).map((g) => g.name).join(', ')}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
