import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { wedding } from '../config'

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`nav ${scrolled ? 'nav--scrolled' : ''} ${open ? 'nav--open' : ''}`}>
      <div className="nav__inner">
        <NavLink to="/" className="nav__brand" aria-label="Home">
          {wedding.bride[0]}<span>&amp;</span>{wedding.groom[0]}
        </NavLink>
        <button
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="nav-links"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="sr-only">Menu</span>
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
        <nav id="nav-links" className="nav__links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/celebrations">Celebrations</NavLink>
          <NavLink to="/rsvp" className="nav__cta">Travel &amp; RSVP</NavLink>
        </nav>
      </div>
    </header>
  )
}
