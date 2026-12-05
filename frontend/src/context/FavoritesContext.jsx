import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from './AuthContext'
import { useToast } from './ToastContext'

const FavoritesContext = createContext(null)

export function FavoritesProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const [ids, setIds] = useState(() => new Set())
  const userId = user?.id

  useEffect(() => {
    if (!userId) {
      setIds(new Set())
      return undefined
    }
    let cancelled = false
    api
      .get('/favorites/ids')
      .then((list) => {
        if (!cancelled) setIds(new Set(list))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [userId])

  const toggle = useCallback(
    async (itemId) => {
      const wasSaved = ids.has(itemId)
      // optimistic update: heart changes instantly, rolls back if the server refuses
      setIds((prev) => {
        const next = new Set(prev)
        if (wasSaved) next.delete(itemId)
        else next.add(itemId)
        return next
      })
      try {
        if (wasSaved) await api.del(`/favorites/${itemId}`)
        else await api.post(`/favorites/${itemId}`)
      } catch (err) {
        setIds((prev) => {
          const next = new Set(prev)
          if (wasSaved) next.add(itemId)
          else next.delete(itemId)
          return next
        })
        toast.error(err.message)
      }
    },
    [ids, toast],
  )

  const value = useMemo(() => ({ ids, isFav: (id) => ids.has(id), toggle }), [ids, toggle])
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export const useFavorites = () => useContext(FavoritesContext)
