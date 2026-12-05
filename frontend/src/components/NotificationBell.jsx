import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { timeAgo } from '../lib/format'

export default function NotificationBell() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [data, setData] = useState({ items: [], unread: 0 })
  const wrapRef = useRef(null)

  const load = useCallback(async () => {
    try {
      setData(await api.get('/notifications'))
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, 30000)
    return () => clearInterval(timer)
  }, [load])

  useEffect(() => {
    function onClickOutside(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next) {
      await load()
      if (data.unread > 0) {
        api.post('/notifications/read-all').catch(() => {})
        setData((d) => ({ ...d, unread: 0 }))
      }
    }
  }

  function go(link) {
    setOpen(false)
    if (link) navigate(link)
  }

  return (
    <div className="bell-wrap" ref={wrapRef}>
      <button type="button" className="icon-btn" onClick={toggle} aria-label="Notifications" aria-expanded={open}>
        🔔
        {data.unread > 0 && <span className="dot-count">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="dropdown">
          <strong className="dropdown-title">Notifications</strong>
          {data.items.length === 0 && <p className="muted small pad">You're all caught up.</p>}
          {data.items.map((n) => (
            <button type="button" key={n.id} className={n.seen ? 'note' : 'note unseen'} onClick={() => go(n.link)}>
              <span>{n.text}</span>
              <small className="muted">{timeAgo(n.createdAt)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
