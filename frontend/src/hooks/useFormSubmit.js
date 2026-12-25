import { useState } from 'react'
import { describeError } from '../services/api-errors.js'

const NO_ERROR = { message: null, fields: {} }

/** Tracks one form submission: status is 'idle', 'pending' or 'done'. */
export function useFormSubmit() {
  const [error, setError] = useState(NO_ERROR)
  const [status, setStatus] = useState('idle')

  /** Runs `action`. Returns whether it succeeded. */
  async function submit(action) {
    setError(NO_ERROR)
    setStatus('pending')
    try {
      await action()
      setStatus('done')
      return true
    } catch (requestError) {
      setError(describeError(requestError))
      setStatus('idle')
      return false
    }
  }

  const rejectField = (name, message) => {
    setStatus('idle')
    setError({ message: null, fields: { [name]: message } })
  }
  return { error, status, submit, rejectField }
}
