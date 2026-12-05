import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import CardSkeleton from '../components/CardSkeleton'
import FilterBar from '../components/FilterBar'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'

const PAGE_SIZE = 12
const COORDS_KEY = 'reusehub-coords'

function readCoords() {
  try {
    return JSON.parse(sessionStorage.getItem(COORDS_KEY))
  } catch {
    return null
  }
}

export default function Home() {
  const { user } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [resetKey, setResetKey] = useState(0)
  const [coords, setCoords] = useState(readCoords)
  const [locating, setLocating] = useState(false)
  const [stats, setStats] = useState(null)

  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [slow, setSlow] = useState(false)
  const [retry, setRetry] = useState(0)

  const values = {
    q: params.get('q') || '',
    location: params.get('location') || '',
    category: params.get('category') || 'All',
    condition: params.get('condition') || 'All',
    type: params.get('type') || 'All',
    sort: params.get('sort') || 'newest',
  }
  const radius = params.get('radius') || '25'
  const near = values.sort === 'nearby'
  const nearActive = near && !!coords

  /** Change one or more filters; empty / default values are removed from the URL. */
  function update(patch) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        Object.entries(patch).forEach(([key, value]) => {
          const isDefault = value === '' || value === null || value === 'All' || (key === 'sort' && value === 'newest')
          if (isDefault) next.delete(key)
          else next.set(key, value)
        })
        return next
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setParams({}, { replace: true })
    setResetKey((k) => k + 1)
  }

  function requestLocation(onFail) {
    if (!navigator.geolocation) {
      toast.error('Your browser does not support location.')
      onFail?.()
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const c = { lat: +position.coords.latitude.toFixed(3), lng: +position.coords.longitude.toFixed(3) }
        try {
          sessionStorage.setItem(COORDS_KEY, JSON.stringify(c))
        } catch {
          /* ignore */
        }
        setCoords(c)
        setLocating(false)
      },
      () => {
        setLocating(false)
        toast.error('Could not get your location. Please allow location access and try again.')
        onFail?.()
      },
      { timeout: 10000, maximumAge: 600000 },
    )
  }

  function toggleNear() {
    if (near) {
      update({ sort: 'newest' })
      return
    }
    update({ sort: 'nearby' })
    if (!coords) requestLocation(() => update({ sort: 'newest' }))
  }

  // a shared "near me" link: ask for the location again on first load
  useEffect(() => {
    if (near && !coords) requestLocation(() => update({ sort: 'newest' }))
  }, [])

  function buildQuery(pageNumber) {
    const sp = new URLSearchParams()
    if (values.q) sp.set('q', values.q)
    if (values.location) sp.set('location', values.location)
    if (values.category !== 'All') sp.set('category', values.category)
    if (values.condition !== 'All') sp.set('condition', values.condition)
    if (values.type !== 'All') sp.set('type', values.type)
    if (nearActive) {
      sp.set('sort', 'nearby')
      sp.set('lat', coords.lat)
      sp.set('lng', coords.lng)
      sp.set('radius', radius)
    } else {
      sp.set('sort', near ? 'newest' : values.sort)
    }
    sp.set('page', pageNumber)
    sp.set('size', PAGE_SIZE)
    return sp.toString()
  }

  const firstPageQuery = buildQuery(0)

  // load page 1 whenever a filter changes (previous request is cancelled)
  useEffect(() => {
    const controller = new AbortController()
    const slowTimer = setTimeout(() => setSlow(true), 4000)
    setLoading(true)
    setError('')
    setSlow(false)
    api
      .get(`/items?${firstPageQuery}`, { signal: controller.signal })
      .then((data) => {
        setItems(data.items)
        setTotal(data.total)
        setHasMore(data.hasMore)
        setPage(0)
        setLoading(false)
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setError(err.message)
        setLoading(false)
      })
      .finally(() => clearTimeout(slowTimer))
    return () => {
      controller.abort()
      clearTimeout(slowTimer)
    }
  }, [firstPageQuery, retry])

  useEffect(() => {
    api.get('/stats').then(setStats).catch(() => {})
  }, [])

  async function loadMore() {
    setLoadingMore(true)
    try {
      const data = await api.get(`/items?${buildQuery(page + 1)}`)
      setItems((prev) => [...prev, ...data.items])
      setHasMore(data.hasMore)
      setPage((p) => p + 1)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoadingMore(false)
    }
  }

  const stat = (value) => (value == null ? '—' : value.toLocaleString('en-IN'))

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="eyebrow">Sustainable living starts here</span>
            <h1>Give products a <em>second life.</em></h1>
            <p className="lead">
              Donate, sell or exchange the things you no longer need and find what you do need nearby.
              Less waste, more savings, a stronger community.
            </p>
            <div className="row gap wrap">
              <a href="#marketplace" className="btn btn-primary btn-lg">Browse items</a>
              <Link to={user ? '/sell' : '/register'} className="btn btn-ghost btn-lg">
                {user ? 'List an item' : 'Join for free'}
              </Link>
            </div>
          </div>
          <div className="hero-stats">
            <div><strong>{stat(stats?.available)}</strong><span>items available now</span></div>
            <div><strong>{stat(stats?.reused)}</strong><span>items given a 2nd life</span></div>
            <div><strong>{stat(stats?.members)}</strong><span>community members</span></div>
          </div>
        </div>
      </section>

      <section className="container section" id="marketplace">
        <div className="section-head">
          <div>
            <span className="eyebrow">Discover great finds</span>
            <h2>Marketplace</h2>
          </div>
          {!loading && !error && <span className="pill">{total} {total === 1 ? 'item' : 'items'}</span>}
        </div>

        <FilterBar
          key={resetKey}
          values={values}
          onChange={update}
          onClear={clearFilters}
          near={near}
          nearBusy={locating}
          onToggleNear={toggleNear}
          radius={radius}
          onRadius={(km) => update({ radius: km })}
        />

        {nearActive && (
          <p className="muted small">Showing items with a pinned location within {radius} km, nearest first.</p>
        )}

        {error ? (
          <div className="empty">
            <h3>Could not load items</h3>
            <p className="muted">{error}</p>
            <button type="button" className="btn btn-primary" onClick={() => setRetry((n) => n + 1)}>Try again</button>
          </div>
        ) : loading ? (
          <>
            {slow && (
              <p className="notice">
                Waking up the server... free hosting can take up to a minute on the first visit. Thanks for waiting!
              </p>
            )}
            <div className="grid"><CardSkeleton /></div>
          </>
        ) : items.length === 0 ? (
          <div className="empty">
            <div className="big">🔎</div>
            <h3>No items found</h3>
            <p className="muted">Try a different search, widen the distance or clear the filters.</p>
            <button type="button" className="btn btn-primary" onClick={clearFilters}>Clear filters</button>
          </div>
        ) : (
          <>
            <div className="grid">
              {items.map((item) => (
                <ProductCard key={item.id} item={item} />
              ))}
            </div>
            {hasMore && (
              <div className="center-box">
                <button type="button" className="btn btn-ghost btn-lg" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? 'Loading...' : 'Load more'}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <section className="container section">
        <div className="section-head">
          <div>
            <span className="eyebrow">Simple by design</span>
            <h2>How ReUseHub works</h2>
          </div>
        </div>
        <div className="steps">
          <div><span className="step-no">1</span><h3>List it</h3><p className="muted">Add a photo, a few details and your locality. It takes under a minute.</p></div>
          <div><span className="step-no">2</span><h3>Connect</h3><p className="muted">Neighbours send a request. Accept the one you like and chat to agree a handover.</p></div>
          <div><span className="step-no">3</span><h3>Reuse</h3><p className="muted">The item finds a new home instead of a landfill. You just supported SDG 12.</p></div>
        </div>
      </section>
    </>
  )
}
