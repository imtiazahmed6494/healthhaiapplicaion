import { useCallback, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'

/**
 * Keeps what is open on a page, such as a form, in the browser history. The phone's back
 * button then closes it instead of leaving the page.
 * Returns [value, open(value), close]. `close` does nothing when nothing is open.
 */
export function useHistoryState(name) {
  const value = useLocation().state?.[name] ?? null
  const navigate = useNavigate()
  const isOpen = useRef(false)

  useEffect(() => {
    isOpen.current = value !== null
    return () => {
      isOpen.current = false
    }
  }, [value])

  const open = useCallback(
    (next) =>
      navigate({ search: window.location.search }, { state: { [name]: next }, replace: isOpen.current }),
    [navigate, name],
  )
  const close = useCallback(() => {
    if (!isOpen.current) return
    isOpen.current = false // going back takes a moment, and must happen only once
    navigate(-1)
  }, [navigate])

  return [value, open, close]
}
