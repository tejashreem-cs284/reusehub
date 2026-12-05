import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Spinner from '../components/Spinner'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { useToast } from '../context/ToastContext'
import { api, assetUrl } from '../lib/api'
import { categoryIcon, typeLabel } from '../lib/constants'
import { formatPrice, initials, timeAgo } from '../lib/format'

export default function ItemDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { isFav, toggle } = useFavorites()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [item, setItem] = useState(null)
  const [error, setError] = useState('')
  const [myRequest, setMyRequest] = useState(null)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let cancelled = false
    setItem(null)
    setError('')
    api
      .get(`/items/${id}`)
      .then((data) => !cancelled && setItem(data))
      .catch((err) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [id])

  const userId = user?.id
  const itemId = item?.id
  useEffect(() => {
    if (!userId || !itemId) {
      setMyRequest(null)
      return
    }
    api
      .get('/requests/sent')
      .then((list) => setMyRequest(list.find((r) => r.itemId === itemId) || null))
      .catch(() => {})
  }, [userId, itemId])

  if (error) {
    return (
      <div className="container section">
        <div className="empty">
          <h3>{error}</h3>
          <Link to="/" className="btn btn-primary">Back to marketplace</Link>
        </div>
      </div>
    )
  }
  if (!item) return <Spinner label="Loading item..." />

  const isOwner = userId === item.ownerId
  const image = assetUrl(item.imageUrl)
  const saved = isFav(item.id)

  async function sendRequest(event) {
    event.preventDefault()
    setSending(true)
    try {
      const created = await api.post('/requests', { itemId: item.id, message })
      setMyRequest(created)
      setMessage('')
      toast.success('Request sent! The owner has been notified.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSending(false)
    }
  }

  async function share() {
    const url = window.location.href
    try {
      if (navigator.share) await navigator.share({ title: item.name, url })
      else {
        await navigator.clipboard.writeText(url)
        toast.success('Link copied to clipboard')
      }
    } catch {
      /* user cancelled sharing */
    }
  }

  function favorite() {
    if (!user) navigate('/login', { state: { from: location.pathname } })
    else toggle(item.id)
  }

  const priceText = item.type === 'SELL' ? formatPrice(item.price) : typeLabel(item.type)

  return (
    <div className="container section">
      <Link to="/" className="back-link">← Back to marketplace</Link>
      <div className="detail">
        <div className="detail-media">
          {image ? <img src={image} alt={item.name} decoding="async" /> : <div className="placeholder huge">{categoryIcon(item.category)}</div>}
        </div>

        <div className="detail-info">
          <div className="row gap wrap">
            <span className="eyebrow">{item.category}</span>
            <StatusBadge status={item.status} />
          </div>
          <h1>{item.name}</h1>
          <p className="price">{priceText}</p>

          <div className="facts">
            <div><span className="muted">Condition</span><strong>{item.itemCondition}</strong></div>
            <div><span className="muted">Location</span><strong>{item.location}</strong></div>
            <div><span className="muted">Listed</span><strong>{timeAgo(item.createdAt) || '—'}</strong></div>
          </div>

          <h3>Description</h3>
          <p className="prewrap">{item.description}</p>

          <div className="owner-box">
            <span className="avatar big-avatar" aria-hidden="true">{initials(item.ownerName)}</span>
            <div>
              <strong>{item.ownerName}</strong>
              <div className="muted small">{item.ownerCollege || 'ReUseHub member'}</div>
            </div>
            <div className="push-right row gap">
              <button type="button" className="btn btn-ghost" onClick={favorite}>{saved ? '♥ Saved' : '♡ Save'}</button>
              <button type="button" className="btn btn-ghost" onClick={share}>Share</button>
            </div>
          </div>

          {isOwner ? (
            <div className="panel">
              <p>This is your listing.</p>
              <div className="row gap">
                <Link to={`/items/${item.id}/edit`} className="btn btn-primary">Edit listing</Link>
                <Link to="/my-listings" className="btn btn-ghost">Manage listings</Link>
              </div>
            </div>
          ) : item.status !== 'AVAILABLE' && !myRequest ? (
            <div className="panel"><p className="muted">This item is not available right now.</p></div>
          ) : !user ? (
            <div className="panel">
              <p>Log in to request this item.</p>
              <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary">Log in to request</Link>
            </div>
          ) : myRequest ? (
            <div className="panel">
              <p>Your request: <StatusBadge status={myRequest.status} /></p>
              <Link to={`/requests?tab=sent&open=${myRequest.id}`} className="btn btn-primary">Open conversation</Link>
            </div>
          ) : (
            <form className="panel" onSubmit={sendRequest}>
              <label htmlFor="msg"><strong>Send a request</strong></label>
              <textarea
                id="msg"
                className="input"
                rows={3}
                maxLength={500}
                placeholder="Hi! I'd love this. I can pick it up this weekend..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <button className="btn btn-primary" disabled={sending}>{sending ? 'Sending...' : 'Request this item'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
