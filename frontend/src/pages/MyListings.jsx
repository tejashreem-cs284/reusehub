import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Spinner from '../components/Spinner'
import StatusBadge from '../components/StatusBadge'
import { useToast } from '../context/ToastContext'
import { api, assetUrl } from '../lib/api'
import { categoryIcon, ITEM_STATUSES, typeLabel } from '../lib/constants'
import { formatPrice, timeAgo } from '../lib/format'

export default function MyListings() {
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/items/mine').then(setItems).catch((err) => setError(err.message))
  }, [])

  async function changeStatus(item, status) {
    try {
      const updated = await api.put(`/items/${item.id}/status`, { status })
      setItems((list) => list.map((i) => (i.id === item.id ? updated : i)))
      toast.success('Status updated')
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.name}"? Requests and messages about it will be removed too.`)) return
    try {
      await api.del(`/items/${item.id}`)
      setItems((list) => list.filter((i) => i.id !== item.id))
      toast.success('Listing deleted')
    } catch (err) {
      toast.error(err.message)
    }
  }

  if (error) return <div className="container section"><p className="error-text">{error}</p></div>
  if (!items) return <Spinner />

  return (
    <div className="container section">
      <div className="section-head">
        <div>
          <span className="eyebrow">Your products</span>
          <h1>My listings</h1>
        </div>
        <Link to="/sell" className="btn btn-primary">+ List an item</Link>
      </div>

      {items.length === 0 ? (
        <div className="empty">
          <div className="big">📦</div>
          <h3>You haven't listed anything yet</h3>
          <p className="muted">Got something gathering dust? Give it a second life.</p>
          <Link to="/sell" className="btn btn-primary">List your first item</Link>
        </div>
      ) : (
        <div className="list">
          {items.map((item) => {
            const thumb = assetUrl(item.thumbUrl)
            return (
              <div className="list-row" key={item.id}>
                <Link to={`/items/${item.id}`} className="thumb">
                  {thumb ? <img src={thumb} alt="" loading="lazy" /> : <span>{categoryIcon(item.category)}</span>}
                </Link>
                <div className="grow">
                  <Link to={`/items/${item.id}`}><strong>{item.name}</strong></Link>
                  <div className="muted small">
                    {typeLabel(item.type)}{item.type === 'SELL' && ` ${formatPrice(item.price)}`} · {item.category} · {item.location} · {timeAgo(item.createdAt)}
                  </div>
                  <StatusBadge status={item.status} />
                </div>
                <div className="row gap wrap">
                  <select className="input" value={item.status} onChange={(e) => changeStatus(item, e.target.value)} aria-label="Change status">
                    {ITEM_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  <Link to={`/items/${item.id}/edit`} className="btn btn-ghost">Edit</Link>
                  <button type="button" className="btn btn-link danger" onClick={() => remove(item)}>Delete</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
