import { Link } from 'react-router-dom'
import { wedding } from '../config'
import Ornament from './Ornament'

export default function Footer() {
  return (
    <footer className="footer">
      <Ornament />
      <p className="footer__names">
        {wedding.bride} <span>&amp;</span> {wedding.groom}
      </p>
      <p className="footer__meta">
        {wedding.dateText} · {wedding.venue.name}, {wedding.city}
        {wedding.hashtag && <> · {wedding.hashtag}</>}
      </p>
      <nav className="footer__links">
        <Link to="/">Home</Link>
        <Link to="/celebrations">Celebrations</Link>
        <Link to="/rsvp">Travel &amp; RSVP</Link>
      </nav>
    </footer>
  )
}
