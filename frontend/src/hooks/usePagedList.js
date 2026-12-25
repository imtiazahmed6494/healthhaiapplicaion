import { useCallback, useEffect, useRef, useState } from 'react'

const EMPTY = { items: [], count: 0, page: 0, hasMore: false }

/**
 * Loads a paginated API list, adding one page at a time.
 * `loadPage` must keep the same identity between renders.
 */
export function usePagedList(loadPage) {
  const [list, setList] = useState(EMPTY)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const latest = useRef(0)
  const requestedPage = useRef(1)

  const fetchPage = useCallback(
    (page) => {
      const request = ++latest.current
      requestedPage.current = page
      return loadPage(page).then(
        (data) => {
          if (request !== latest.current) return // a newer request replaced this one
          setList((current) => ({
            items: page === 1 ? data.results : [...current.items, ...data.results],
            count: data.count,
            page,
            hasMore: Boolean(data.next),
          }))
          setStatus('ready')
        },
        () => {
          if (request === latest.current) setStatus('error')
        },
      )
    },
    [loadPage],
  )

  useEffect(() => {
    fetchPage(1)
    return () => {
      latest.current += 1
    }
  }, [fetchPage])

  const load = (page) => {
    setStatus('loading')
    return fetchPage(page)
  }

  return {
    ...list,
    status,
    reload: () => load(1),
    loadMore: () => load(list.page + 1),
    retry: () => load(requestedPage.current),
  }
}
