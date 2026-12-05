import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Profile() {
  const { user, updateProfile } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: user.name, college: user.college || '', location: user.location || '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await updateProfile(form)
      toast.success('Profile saved')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="container narrow section">
      <h1>Your profile</h1>
      <form className="form" onSubmit={submit}>
        <label>Email
          <input className="input" value={user.email} disabled />
        </label>
        <label>Full name
          <input className="input" value={form.name} onChange={set('name')} required />
        </label>
        <label>College
          <input className="input" value={form.college} onChange={set('college')} />
        </label>
        <label>Locality / city
          <input className="input" value={form.location} onChange={set('location')} />
        </label>
        {error && <p className="error-text">{error}</p>}
        <button className="btn btn-primary btn-lg" disabled={saving}>{saving ? 'Saving...' : 'Save profile'}</button>
      </form>
    </div>
  )
}
