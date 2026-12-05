import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import Spinner from '../components/Spinner'
import { useFavorites } from '../context/FavoritesContext'
import { api } from '../lib/api'

export default function Favorites() {
  const { ids } = useFavorites()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/favorites').then(setItems).catch((err) => setError(err.message))
  }, [])

  if (error) return <div className="container section"><p className="error-text">{error}</p></div>
  if (!items) return <Spinner />

  // hide a card as soon as its heart is un-clicked
  const visible = items.filter((item) => ids.has(item.id))

  return (
    <div className="container section">
      <div className="section-head">
        <div>
          <span className="eyebrow">Your saved items</span>
          <h1>Favorites</h1>
        </div>
        <span className="pill">{visible.length} saved</span>
      </div>
      {visible.length === 0 ? (
        <div className="empty">
          <div className="big">♡</div>
          <h3>No favorites yet</h3>
          <p className="muted">Tap the heart on any item to save it here.</p>
          <Link to="/" className="btn btn-primary">Browse the marketplace</Link>
        </div>
      ) : (
        <div className="grid">
          {visible.map((item) => <ProductCard key={item.id} item={item} />)}
        </div>
      )}
    </div>
  )
}
