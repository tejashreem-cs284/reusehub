// Tiny fetch wrapper: base URL, JWT header, JSON handling and friendly errors.
const ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')
const API = `${ORIGIN}/api`
const TOKEN_KEY = 'reusehub-token'

let token = null
try {
  token = localStorage.getItem(TOKEN_KEY)
} catch {
  token = null
}
let onUnauthorized = () => {}

export const getToken = () => token

export function setToken(value) {
  token = value
  try {
    if (value) localStorage.setItem(TOKEN_KEY, value)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* storage unavailable (private mode) - token just stays in memory */
  }
}

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn
}

/** Turns "/api/items/3/image?v=1" into a full URL pointing at the backend. */
export function assetUrl(path) {
  if (!path) return null
  return path.startsWith('http') ? path : `${ORIGIN}${path}`
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function request(path, { method = 'GET', body, form, signal } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  let payload
  if (form) {
    payload = form // browser sets the multipart boundary itself
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`${API}${path}`, { method, headers, body: payload, signal })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError('Cannot reach the server. Please check your connection and try again.', 0)
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized()
    const message = (data && data.message) || `Request failed (${response.status})`
    throw new ApiError(message, response.status)
  }
  return data
}

export const api = {
  get: (path, options) => request(path, options),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: (path, form, method = 'POST') => request(path, { method, form }),
}
