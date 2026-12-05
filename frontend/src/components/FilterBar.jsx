import { useEffect, useState } from 'react'
import useDebounce from '../hooks/useDebounce'
import { CATEGORIES, CONDITIONS, TYPES } from '../lib/constants'

export default function FilterBar({ values, onChange, onClear, near, nearBusy, onToggleNear, radius, onRadius }) {
  const [q, setQ] = useState(values.q)
  const [location, setLocation] = useState(values.location)
  const debouncedQ = useDebounce(q, 350)
  const debouncedLocation = useDebounce(location, 350)

  // push typed text into the URL only after the user pauses typing (no request per keystroke)
  useEffect(() => {
    if (debouncedQ !== values.q) onChange({ q: debouncedQ })
  }, [debouncedQ])
  useEffect(() => {
    if (debouncedLocation !== values.location) onChange({ location: debouncedLocation })
  }, [debouncedLocation])

  const hasFilters =
    values.q || values.location || values.category !== 'All' || values.condition !== 'All' ||
    values.type !== 'All' || values.sort !== 'newest'

  return (
    <div className="filters">
      <div className="filter-row">
        <input
          type="search"
          className="input grow"
          placeholder="Search desks, books, electronics..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search items"
        />
        <input
          type="text"
          className="input"
          placeholder="City or locality"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          aria-label="Filter by location"
        />
        <button
          type="button"
          className={near ? 'btn btn-primary' : 'btn btn-ghost'}
          onClick={onToggleNear}
          disabled={nearBusy}
        >
          {nearBusy ? 'Locating...' : near ? '📍 Near me: on' : '📍 Near me'}
        </button>
      </div>

      <div className="filter-row">
        <select className="input" value={values.type} onChange={(e) => onChange({ type: e.target.value })} aria-label="Listing type">
          <option value="All">Free / sale / exchange</option>
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <select className="input" value={values.condition} onChange={(e) => onChange({ condition: e.target.value })} aria-label="Condition">
          <option value="All">Any condition</option>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {near ? (
          <select className="input" value={radius} onChange={(e) => onRadius(e.target.value)} aria-label="Distance">
            {[5, 10, 25, 50, 100].map((km) => (
              <option key={km} value={km}>Within {km} km</option>
            ))}
          </select>
        ) : (
          <select className="input" value={values.sort} onChange={(e) => onChange({ sort: e.target.value })} aria-label="Sort">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A-Z</option>
          </select>
        )}
        {hasFilters && (
          <button type="button" className="btn btn-link" onClick={onClear}>Clear filters</button>
        )}
      </div>

      <div className="chips" role="tablist" aria-label="Categories">
        <button type="button" className={values.category === 'All' ? 'chip active' : 'chip'} onClick={() => onChange({ category: 'All' })}>
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            type="button"
            key={c.value}
            className={values.category === c.value ? 'chip active' : 'chip'}
            onClick={() => onChange({ category: c.value })}
          >
            {c.icon} {c.value}
          </button>
        ))}
      </div>
    </div>
  )
}
