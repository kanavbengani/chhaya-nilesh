import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { wedding } from '../config'
import Ornament from './Ornament'
import Modal from './admin/Modal'
import LoginForm, { hasAdminKey } from './admin/LoginForm'

export default function Footer() {
  const [login, setLogin] = useState(false)
  const navigate = useNavigate()
  const loggedIn = hasAdminKey()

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
      {loggedIn ? (
        <Link to="/admin" className="footer__admin">Family dashboard</Link>
      ) : (
        <button type="button" className="footer__admin" onClick={() => setLogin(true)}>Family login</button>
      )}

      {login && (
        <Modal title="Family login" onClose={() => setLogin(false)}>
          <p className="muted" style={{ marginBottom: '1rem' }}>For the family: manage invites and see who’s coming.</p>
          <LoginForm onLoggedIn={() => navigate('/admin')} />
        </Modal>
      )}
    </footer>
  )
}
