import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ChatPanel from '../components/ChatPanel'
import Spinner from '../components/Spinner'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, assetUrl } from '../lib/api'
import { categoryIcon } from '../lib/constants'
import { timeAgo } from '../lib/format'

export default function Requests() {
  const { user } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'sent' ? 'sent' : 'received'
  const [expanded, setExpanded] = useState(Number(params.get('open')) || null)
  const [received, setReceived] = useState(null)
  const [sent, setSent] = useState(null)
  const [error, setError] = useState('')

  function load() {
    Promise.all([api.get('/requests/received'), api.get('/requests/sent')])
      .then(([r, s]) => {
        setReceived(r)
        setSent(s)
      })
      .catch((err) => setError(err.message))
  }
  useEffect(load, [])

  function replace(updated) {
    const swap = (list) => list.map((r) => (r.id === updated.id ? updated : r))
    setReceived(swap)
    setSent(swap)
  }

  async function setStatus(request, status) {
    try {
      replace(await api.put(`/requests/${request.id}/status`, { status }))
      toast.success(status === 'ACCEPTED' ? 'Request accepted. Contact details are now shared.' : 'Request updated')
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function markGiven(request) {
    try {
      await api.put(`/items/${request.itemId}/status`, { status: 'COMPLETED' })
      toast.success('Marked as handed over. Thank you for reusing!')
      load()
    } catch (err) {
      toast.error(err.message)
    }
  }

  if (error) return <div className="container section"><p className="error-text">{error}</p></div>
  if (!received || !sent) return <Spinner />

  const list = tab === 'received' ? received : sent
  const pending = received.filter((r) => r.status === 'PENDING').length

  return (
    <div className="container section">
      <span className="eyebrow">Track your activity</span>
      <h1>Requests</h1>

      <div className="tabs">
        <button type="button" className={tab === 'received' ? 'tab active' : 'tab'} onClick={() => setParams({ tab: 'received' })}>
          For my items {pending > 0 && <span className="dot-count inline">{pending}</span>}
        </button>
        <button type="button" className={tab === 'sent' ? 'tab active' : 'tab'} onClick={() => setParams({ tab: 'sent' })}>
          Requests I sent
        </button>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <div className="big">{tab === 'received' ? '📬' : '🛍️'}</div>
          <h3>{tab === 'received' ? 'No requests for your items yet' : "You haven't requested anything yet"}</h3>
          <Link to="/" className="btn btn-primary">Browse the marketplace</Link>
        </div>
      ) : (
        <div className="list">
          {list.map((r) => {
            const isOwner = r.ownerId === user.id
            const thumb = assetUrl(r.thumbUrl)
            const open = expanded === r.id
            const closed = r.status === 'REJECTED' || r.status === 'CANCELLED'
            return (
              <div className="request" key={r.id}>
                <div className="list-row">
                  <Link to={`/items/${r.itemId}`} className="thumb">
                    {thumb ? <img src={thumb} alt="" loading="lazy" /> : <span>{categoryIcon('')}</span>}
                  </Link>
                  <div className="grow">
                    <Link to={`/items/${r.itemId}`}><strong>{r.itemName}</strong></Link>
                    <div className="muted small">
                      {isOwner ? `From ${r.requesterName}${r.requesterCollege ? ` (${r.requesterCollege})` : ''}` : `Owner: ${r.ownerName}`} · {timeAgo(r.createdAt)}
                    </div>
                    {r.message && <p className="quote">“{r.message}”</p>}
                    {r.contactEmail && (
                      <p className="contact">Contact: <a href={`mailto:${r.contactEmail}`}>{r.contactEmail}</a></p>
                    )}
                  </div>
                  <StatusBadge status={r.status} />
                </div>

                <div className="row gap wrap">
                  {isOwner && r.status === 'PENDING' && (
                    <>
                      <button type="button" className="btn btn-primary" onClick={() => setStatus(r, 'ACCEPTED')}>Accept</button>
                      <button type="button" className="btn btn-ghost" onClick={() => setStatus(r, 'REJECTED')}>Decline</button>
                    </>
                  )}
                  {isOwner && r.status === 'ACCEPTED' && r.itemStatus !== 'COMPLETED' && (
                    <button type="button" className="btn btn-primary" onClick={() => markGiven(r)}>Mark as handed over</button>
                  )}
                  {!isOwner && (r.status === 'PENDING' || r.status === 'ACCEPTED') && (
                    <button type="button" className="btn btn-link danger" onClick={() => setStatus(r, 'CANCELLED')}>Cancel request</button>
                  )}
                  {!closed && (
                    <button type="button" className="btn btn-ghost" onClick={() => setExpanded(open ? null : r.id)}>
                      {open ? 'Hide chat' : '💬 Chat'}
                    </button>
                  )}
                </div>

                {open && <ChatPanel requestId={r.id} meId={user.id} closed={closed} />}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
