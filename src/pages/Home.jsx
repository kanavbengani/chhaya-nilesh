import { Link } from 'react-router-dom'
import { MANDALA } from '../lib/assets'
import { wedding } from '../config'
import Ornament from '../components/Ornament'
import Countdown from '../components/Countdown'
import { useInvite } from '../lib/useInvite'

export default function Home() {
  const { venue } = wedding
  const { invite } = useInvite()
  return (
    <>
      <section className="hero">
        <img className="hero__mandala" src={MANDALA} alt="" aria-hidden="true" />
        <div className="hero__content">
          {invite?.name && <p className="hero__greeting">Dear {invite.name},</p>}
          <p className="eyebrow">Together with their families</p>
          <h1 className="hero__names">
            <span>{wedding.bride}</span>
            <span className="amp">&amp;</span>
            <span>{wedding.groom}</span>
          </h1>
          <Ornament className="hero__ornament" />
          <p className="hero__details">
            {wedding.dateText}
            <span className="dot" aria-hidden="true">·</span>
            {venue.name}, {wedding.city}
          </p>
          <div className="hero__actions">
            <Link to="/celebrations" className="btn btn--ghost">View the celebrations</Link>
            <Link to="/rsvp" className="btn btn--primary">Share your travel plans</Link>
          </div>
        </div>
        <svg className="hero__waves" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 40 C 120 10, 240 10, 360 40 S 600 70, 720 40 S 960 10, 1080 40 S 1320 70, 1440 40" />
          <path d="M0 58 C 120 28, 240 28, 360 58 S 600 88, 720 58 S 960 28, 1080 58 S 1320 88, 1440 58" />
        </svg>
      </section>

      <section className="section welcome">
        <p className="eyebrow">You’re invited</p>
        <p className="welcome__text">{wedding.welcome}</p>
        {wedding.date && <Countdown date={wedding.date} />}
      </section>

      <section className="section">
        <div className="glance">
          <article className="glance__card">
            <span className="glance__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
            </span>
            <h3>When</h3>
            <p>{wedding.dateText}</p>
            <Link to="/celebrations">See the schedule →</Link>
          </article>
          <article className="glance__card">
            <span className="glance__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
            </span>
            <h3>Where</h3>
            <p>{venue.name}<br />{venue.area}</p>
            {venue.mapsUrl ? (
              <a href={venue.mapsUrl} target="_blank" rel="noreferrer">Open in Maps →</a>
            ) : (
              <Link to="/celebrations">Venue details →</Link>
            )}
          </article>
          <article className="glance__card">
            <span className="glance__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M2.5 13.5l19-7-5 15-4.5-5.5z" /><path d="M12 16l9.5-9.5" /></svg>
            </span>
            <h3>Travelling in?</h3>
            <p>{wedding.rsvpBy ? `Please share your plans by ${wedding.rsvpBy}` : 'Tell us how and when you’re arriving'}</p>
            <Link to="/rsvp">Fill the guest form →</Link>
          </article>
        </div>
      </section>

      <section className="band">
        <img className="band__mandala" src={MANDALA} alt="" aria-hidden="true" />
        <p className="eyebrow eyebrow--light">Help us host you</p>
        <h2>Coming from out of town?</h2>
        <p>
          Let us know who’s coming and how you’re getting to Mumbai. We’ll take care of pickups and hotel
          check-ins so you can simply enjoy the celebrations.
        </p>
        <Link to="/rsvp" className="btn btn--light">Share travel &amp; guest details</Link>
      </section>
    </>
  )
}
