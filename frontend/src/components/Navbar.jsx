import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { initials } from '../lib/format'
import NotificationBell from './NotificationBell'

export default function Navbar() {
  const { user, ready, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || 'light')
  const userRef = useRef(null)

  useEffect(() => {
    setMenuOpen(false)
    setUserMenu(false)
  }, [location.pathname])

  useEffect(() => {
    function onClickOutside(event) {
      if (userRef.current && !userRef.current.contains(event.target)) setUserMenu(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('reusehub-theme', next)
    } catch {
      /* ignore */
    }
    setTheme(next)
  }

  function handleLogout() {
    logout()
    navigate('/')
  }

  const link = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="logo">♻️ ReUse<span>Hub</span></Link>

        <button type="button" className="icon-btn menu-toggle" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu" aria-expanded={menuOpen}>
          {menuOpen ? '✕' : '☰'}
        </button>

        <nav className={menuOpen ? 'nav-links open' : 'nav-links'}>
          <NavLink to="/" end className={link}>Browse</NavLink>
          {user && <NavLink to="/favorites" className={link}>Favorites</NavLink>}
          {user && <NavLink to="/my-listings" className={link}>My listings</NavLink>}
          {user && <NavLink to="/requests" className={link}>Requests</NavLink>}
        </nav>

        <div className={menuOpen ? 'nav-actions open' : 'nav-actions'}>
          <button type="button" className="icon-btn" onClick={toggleTheme} aria-label="Toggle dark mode">
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          {!ready ? null : user ? (
            <>
              <Link to="/sell" className="btn btn-primary">+ List an item</Link>
              <NotificationBell />
              <div className="user-menu" ref={userRef}>
                <button type="button" className="avatar big-avatar" onClick={() => setUserMenu((o) => !o)} aria-label="Account menu">
                  {initials(user.name)}
                </button>
                {userMenu && (
                  <div className="dropdown right">
                    <div className="pad">
                      <strong>{user.name}</strong>
                      <div className="muted small">{user.email}</div>
                    </div>
                    <Link to="/profile" className="note">Profile</Link>
                    <button type="button" className="note" onClick={handleLogout}>Log out</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">Log in</Link>
              <Link to="/register" className="btn btn-primary">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
