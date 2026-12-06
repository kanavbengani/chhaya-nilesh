import { Link } from 'react-router-dom'
import { MANDALA } from '../lib/assets'
import { wedding } from '../config'
import Ornament from '../components/Ornament'

const Soon = () => <span className="soon">Details coming soon</span>

function EventCard({ event, index }) {
  const hasAny = event.date || event.time || event.location || event.attire || event.description
  return (
    <li className="event">
      <div className="event__marker" aria-hidden="true">
        <span>{String(index + 1).padStart(2, '0')}</span>
      </div>
      <article className="event__card">
        <h3>{event.name}</h3>
        {hasAny ? (
          <>
            <dl className="event__meta">
              {(event.date || event.time) && (
                <div><dt>When</dt><dd>{[event.date, event.time].filter(Boolean).join(' · ')}</dd></div>
              )}
              {event.location && <div><dt>Where</dt><dd>{event.location}</dd></div>}
              {event.attire && <div><dt>Dress</dt><dd>{event.attire}</dd></div>}
            </dl>
            {event.description && <p className="event__desc">{event.description}</p>}
          </>
        ) : (
          <Soon />
        )}
      </article>
    </li>
  )
}

export default function Events() {
  const { venue, travel, contacts } = wedding
  return (
    <>
      <section className="page-hero">
        <p className="eyebrow">{wedding.dateText} · {wedding.city}</p>
        <h1>The Celebrations</h1>
        <Ornament />
        <p className="lede">Everything you need to know about the days ahead: where we’ll be, what’s planned and how to get there.</p>
      </section>

      <section className="section">
        <div className="section__head">
          <p className="eyebrow">Schedule</p>
          <h2>Events</h2>
        </div>
        <ol className="timeline">
          {wedding.events.map((e, i) => <EventCard key={e.id} event={e} index={i} />)}
        </ol>
      </section>

      <section className="section section--tint">
        <div className="venue">
          <div className="venue__text">
            <p className="eyebrow">The venue</p>
            <h2>{venue.name}</h2>
            <p className="venue__area">{venue.area}</p>
            {venue.address ? <p>{venue.address}</p> : <Soon />}
            {venue.phone && <p>Hotel: <a href={`tel:${venue.phone.replace(/\s/g, '')}`}>{venue.phone}</a></p>}
            {venue.notes && <p>{venue.notes}</p>}
            {venue.mapsUrl && (
              <a className="btn btn--ghost" href={venue.mapsUrl} target="_blank" rel="noreferrer">Get directions</a>
            )}
          </div>
          <div className="venue__art" aria-hidden="true">
            <img src={MANDALA} alt="" />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <p className="eyebrow">Getting here</p>
          <h2>Travelling to Mumbai</h2>
        </div>
        <div className="info-grid">
          <article className="info">
            <h3>By air</h3>
            <ul>{travel.airports.map((a) => <li key={a}>{a}</li>)}</ul>
          </article>
          <article className="info">
            <h3>By train</h3>
            <ul>{travel.stations.map((s) => <li key={s}>{s}</li>)}</ul>
          </article>
          <article className="info">
            <h3>The weather</h3>
            <p>{travel.weather}</p>
          </article>
        </div>
        <p className="center-note">
          Share your arrival and departure details on the <Link to="/rsvp">travel &amp; guest form</Link> and we’ll arrange
          pickups where we can.
        </p>
      </section>

      {contacts.length > 0 && (
        <section className="section section--tint">
          <div className="section__head">
            <p className="eyebrow">Questions?</p>
            <h2>Reach out</h2>
          </div>
          <div className="contacts">
            {contacts.map((c) => (
              <article className="contact" key={c.name}>
                <h3>{c.name}</h3>
                {c.role && <p className="contact__role">{c.role}</p>}
                {c.phone && <a href={`tel:${c.phone.replace(/\s/g, '')}`}>{c.phone}</a>}
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
