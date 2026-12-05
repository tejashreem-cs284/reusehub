import { useEffect, useRef, useState } from 'react'
import { compressImage } from '../lib/image'

/**
 * Props: existingUrl (already saved picture), onChange(file | null), onRemoveExisting()
 * Picks a photo, shrinks it in the browser and shows a preview.
 */
export default function ImageUploader({ existingUrl, onChange, onRemoveExisting }) {
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  async function handleFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const compressed = await compressImage(file)
      setPreview(URL.createObjectURL(compressed))
      onChange(compressed)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      event.target.value = ''
    }
  }

  function clear() {
    setPreview(null)
    onChange(null)
    if (existingUrl) onRemoveExisting?.()
  }

  const shown = preview || existingUrl

  return (
    <div className="uploader">
      {shown ? (
        <div className="uploader-preview">
          <img src={shown} alt="Item preview" />
          <div className="row gap">
            <button type="button" className="btn btn-ghost" onClick={() => inputRef.current?.click()}>Change photo</button>
            <button type="button" className="btn btn-link danger" onClick={clear}>Remove</button>
          </div>
        </div>
      ) : (
        <button type="button" className="uploader-drop" onClick={() => inputRef.current?.click()} disabled={busy}>
          <span className="big">📷</span>
          <strong>{busy ? 'Preparing photo...' : 'Add a photo'}</strong>
          <span className="muted small">JPG, PNG or WebP. Large photos are shrunk automatically.</span>
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={handleFile} />
      {error && <p className="error-text">{error}</p>}
    </div>
  )
}
