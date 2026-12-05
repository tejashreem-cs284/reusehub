import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { assetUrl } from '../lib/api'
import { categoryIcon, typeLabel } from '../lib/constants'
import { formatDistance, formatPrice, initials, timeAgo } from '../lib/format'

export default function ProductCard({ item }) {
  const { user } = useAuth()
  const { isFav, toggle } = useFavorites()
  const navigate = useNavigate()
  const location = useLocation()
  const thumb = assetUrl(item.thumbUrl)
  const saved = isFav(item.id)

  function handleFavorite() {
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }
    toggle(item.id)
  }

  const priceText = item.type === 'SELL' ? formatPrice(item.price) : typeLabel(item.type)

  return (
    <article className="card">
      <Link to={`/items/${item.id}`} className="card-media" aria-label={item.name}>
        {thumb ? (
          <img src={thumb} alt={item.name} loading="lazy" decoding="async" width="480" height="360" />
        ) : (
          <div className="placeholder">{categoryIcon(item.category)}</div>
        )}
        <span className={`badge badge-${item.type.toLowerCase()}`}>{priceText}</span>
      </Link>

      <button
        type="button"
        className={saved ? 'heart saved' : 'heart'}
        onClick={handleFavorite}
        aria-pressed={saved}
        aria-label={saved ? 'Remove from favorites' : 'Save to favorites'}
      >
        {saved ? '♥' : '♡'}
      </button>

      <div className="card-body">
        <span className="eyebrow">{item.category}</span>
        <h3>
          <Link to={`/items/${item.id}`}>{item.name}</Link>
        </h3>
        <p className="muted small">
          {item.itemCondition} · {item.location}
          {item.distanceKm != null && <strong className="distance"> · {formatDistance(item.distanceKm)}</strong>}
        </p>
        <div className="card-foot">
          <span className="avatar" aria-hidden="true">{initials(item.ownerName)}</span>
          <span className="small">{item.ownerName}</span>
          <span className="muted small push-right">{timeAgo(item.createdAt)}</span>
        </div>
      </div>
    </article>
  )
}
