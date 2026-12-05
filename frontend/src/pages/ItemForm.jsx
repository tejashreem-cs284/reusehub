import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ImageUploader from '../components/ImageUploader'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, assetUrl } from '../lib/api'
import { CATEGORIES, CONDITIONS, TYPES } from '../lib/constants'

const EMPTY = {
  name: '', description: '', category: 'Books', itemCondition: 'Good', type: 'DONATE',
  price: '', location: '', latitude: null, longitude: null,
}

/** Used for both "List an item" (/sell) and "Edit listing" (/items/:id/edit) */
export default function ItemForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({ ...EMPTY, location: user?.location || '' })
  const [existingImage, setExistingImage] = useState(null)
  const [newImage, setNewImage] = useState(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!editing) return
    api
      .get(`/items/${id}`)
      .then((item) => {
        if (item.ownerId !== user.id) {
          toast.error('You can only edit your own listings')
          navigate('/my-listings', { replace: true })
          return
        }
        setForm({
          name: item.name, description: item.description, category: item.category,
          itemCondition: item.itemCondition, type: item.type, price: item.price ?? '',
          location: item.location, latitude: item.latitude, longitude: item.longitude,
        })
        setExistingImage(assetUrl(item.imageUrl))
        setLoading(false)
      })
      .catch((err) => {
        toast.error(err.message)
        navigate('/my-listings', { replace: true })
      })
  }, [id])

  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }))

  function pinLocation() {
    if (!navigator.geolocation) {
      toast.error('Your browser does not support location.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, latitude: +pos.coords.latitude.toFixed(5), longitude: +pos.coords.longitude.toFixed(5) }))
        setLocating(false)
        toast.success('Location pinned. People nearby will find your item first.')
      },
      () => {
        setLocating(false)
        toast.error('Could not get your location. Allow location access and try again.')
      },
      { timeout: 10000 },
    )
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (!form.name.trim() || !form.description.trim() || !form.location.trim()) {
      setError('Please fill in the name, description and location.')
      return
    }
    if (form.type === 'SELL' && (form.price === '' || Number(form.price) < 0)) {
      setError('Please enter a price for items you want to sell.')
      return
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      itemCondition: form.itemCondition,
      type: form.type,
      price: form.type === 'SELL' ? Number(form.price) : null,
      location: form.location.trim(),
      latitude: form.latitude,
      longitude: form.longitude,
    }
    const data = new FormData()
    data.append('data', new Blob([JSON.stringify(payload)], { type: 'application/json' }))
    if (newImage) data.append('image', newImage)

    setSaving(true)
    try {
      const saved = editing
        ? await api.upload(`/items/${id}?removeImage=${removeImage && !newImage}`, data, 'PUT')
        : await api.upload('/items', data)
      toast.success(editing ? 'Listing updated' : 'Your item is now live!')
      navigate(`/items/${saved.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Spinner />

  return (
    <div className="container narrow section">
      <h1>{editing ? 'Edit listing' : 'List an item'}</h1>
      <p className="muted">Clear photos and honest descriptions get requests faster.</p>

      <form className="form" onSubmit={submit}>
        <ImageUploader
          existingUrl={removeImage ? null : existingImage}
          onChange={setNewImage}
          onRemoveExisting={() => setRemoveImage(true)}
        />

        <label>Item name
          <input className="input" value={form.name} onChange={set('name')} maxLength={120} placeholder="e.g. Engineering Mathematics textbook" />
        </label>

        <label>Description
          <textarea className="input" rows={4} value={form.description} onChange={set('description')} maxLength={2000} placeholder="Condition, size, why you are letting it go..." />
        </label>

        <div className="two-col">
          <label>Category
            <select className="input" value={form.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.icon} {c.value}</option>)}
            </select>
          </label>
          <label>Condition
            <select className="input" value={form.itemCondition} onChange={set('itemCondition')}>
              {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>

        <fieldset className="segmented">
          <legend>What would you like to do?</legend>
          {TYPES.map((t) => (
            <button
              type="button"
              key={t.value}
              className={form.type === t.value ? 'seg active' : 'seg'}
              onClick={() => setForm((f) => ({ ...f, type: t.value }))}
            >
              {t.verb}
            </button>
          ))}
        </fieldset>

        {form.type === 'SELL' && (
          <label>Price (₹)
            <input className="input" type="number" min="0" value={form.price} onChange={set('price')} placeholder="500" />
          </label>
        )}

        <label>Pickup locality / city
          <input className="input" value={form.location} onChange={set('location')} maxLength={150} placeholder="e.g. Koramangala, Bengaluru" />
        </label>

        <div className="row gap wrap">
          <button type="button" className="btn btn-ghost" onClick={pinLocation} disabled={locating}>
            {locating ? 'Locating...' : form.latitude != null ? '📍 Location pinned - update' : '📍 Pin my exact location (optional)'}
          </button>
          {form.latitude != null && (
            <button type="button" className="btn btn-link" onClick={() => setForm((f) => ({ ...f, latitude: null, longitude: null }))}>
              Remove pin
            </button>
          )}
        </div>
        <p className="muted small">Pinned location is only used to sort "Near me" results. Your exact coordinates are not shown to others.</p>

        {error && <p className="error-text">{error}</p>}

        <div className="row gap">
          <button className="btn btn-primary btn-lg" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Publish listing'}</button>
          <button type="button" className="btn btn-ghost btn-lg" onClick={() => navigate(-1)}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
