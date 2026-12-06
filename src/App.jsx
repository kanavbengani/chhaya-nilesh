import { useEffect } from 'react'
import { Routes, Route, useLocation, Link, Navigate } from 'react-router-dom'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Home from './pages/Home'
import Events from './pages/Events'
import Rsvp from './pages/Rsvp'
import Admin from './pages/Admin'
import { captureInviteId } from './lib/invite'
import { wedding } from './config'

const TITLES = {
  '/': `${wedding.bride} & ${wedding.groom}`,
  '/celebrations': 'Celebrations',
  '/rsvp': 'Travel & Guest Details',
  '/admin': 'Admin',
}

captureInviteId()

export default function App() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    const base = `${wedding.bride} & ${wedding.groom}`
    document.title = pathname === '/' ? `${base} · ${wedding.city} · ${wedding.dateText}` : `${TITLES[pathname] || 'Not found'} · ${base}`
  }, [pathname])

  // Personal invite links (/?i=…) go straight to the guest form. captureInviteId() above has
  // already remembered the invite, so the form can pre-fill.
  if (pathname === '/' && new URLSearchParams(search).has('i')) return <Navigate to="/rsvp" replace />

  if (pathname === '/admin') return <Admin />

  return (
    <>
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/celebrations" element={<Events />} />
          <Route path="/rsvp" element={<Rsvp />} />
          <Route
            path="*"
            element={
              <section className="page-hero">
                <p className="eyebrow">404</p>
                <h1>This page wandered off</h1>
                <p className="lede"><Link to="/">Back to the home page</Link></p>
              </section>
            }
          />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
