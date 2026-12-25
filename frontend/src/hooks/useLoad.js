import { useEffect, useState } from 'react'

/**
 * Loads one value. `load` must keep the same identity between renders.
 * Returns { data, error, retry }; both are null while loading.
 */
export function useLoad(load) {
  const [result, setResult] = useState({ data: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    load().then(
      (data) => current && setResult({ data, error: null }),
      (error) => current && setResult({ data: null, error }),
    )
    return () => {
      current = false
    }
  }, [load, attempt])

  const retry = () => {
    setResult({ data: null, error: null })
    setAttempt((count) => count + 1)
  }
  return { ...result, retry }
}
