import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { timeAgo } from '../lib/format'
import { useToast } from '../context/ToastContext'

/** Small chat between the requester and the item owner. Polls for new messages. */
export default function ChatPanel({ requestId, meId, closed }) {
  const toast = useToast()
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const lastId = useRef(0)
  const bottomRef = useRef(null)

  const load = useCallback(async () => {
    try {
      const fresh = await api.get(`/requests/${requestId}/messages?after=${lastId.current}`)
      if (fresh.length > 0) {
        lastId.current = fresh[fresh.length - 1].id
        setMessages((prev) => [...prev, ...fresh])
      }
    } catch {
      /* ignore temporary network errors, next poll retries */
    }
  }, [requestId])

  useEffect(() => {
    lastId.current = 0
    setMessages([])
    load()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, 5000)
    return () => clearInterval(timer)
  }, [requestId, load])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' })
  }, [messages.length])

  async function send(event) {
    event.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    try {
      await api.post(`/requests/${requestId}/messages`, { body })
      setText('')
      await load()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="chat">
      <div className="chat-list">
        {messages.length === 0 && <p className="muted small center">No messages yet. Say hello and agree a pickup time and place.</p>}
        {messages.map((m) => (
          <div key={m.id} className={m.senderId === meId ? 'bubble mine' : 'bubble'}>
            <span>{m.body}</span>
            <small>{timeAgo(m.createdAt)}</small>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      {closed ? (
        <p className="muted small center">This conversation is closed.</p>
      ) : (
        <form className="chat-form" onSubmit={send}>
          <input
            className="input grow"
            placeholder="Write a message..."
            value={text}
            maxLength={1000}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="btn btn-primary" disabled={sending || !text.trim()}>Send</button>
        </form>
      )}
    </div>
  )
}
