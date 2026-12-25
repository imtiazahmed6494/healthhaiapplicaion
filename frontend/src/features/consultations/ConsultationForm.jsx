import { useId } from 'react'
import { Link } from 'react-router'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import TextField from '../../components/common/TextField.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { useLoad } from '../../hooks/useLoad.js'
import { getConsentText, requestConsultation } from '../../services/consultation-service.js'
import { today } from '../../utils/dates.js'

export default function ConsultationForm({ doctor }) {
  const consentId = useId()
  const consent = useLoad(getConsentText)
  const { error, status, submit } = useFormSubmit()

  function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    submit(() =>
      requestConsultation({
        doctor_id: doctor.id,
        message: form.get('message').trim(),
        preferred_date: form.get('preferred_date') || null,
        consent: form.has('consent'),
      }),
    )
  }

  return (
    <section aria-labelledby="request" className="mt-10 max-w-2xl">
      <h2 id="request" className="text-xl font-semibold">
        Request a consultation
      </h2>
      {status === 'done' ? (
        <p role="status" className="mt-3">
          Request sent. It is not an appointment until it is confirmed. Follow it under{' '}
          <Link to="/consultations" className="font-medium text-teal-800 underline">
            your requests
          </Link>
          .
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3 space-y-5">
          <p className="text-stone-600">
            {doctor.verification_status === 'sample' &&
              'This is a sample doctor, so no real consultation will follow. '}
            Do not use this for anything urgent.
          </p>
          {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
          <TextField
            label="Preferred date"
            name="preferred_date"
            type="date"
            min={today()}
            error={error.fields.preferred_date}
          />
          <TextField
            label="Message"
            name="message"
            as="textarea"
            rows={3}
            maxLength={1000}
            hint="Optional. Write only what is needed to arrange the consultation."
            error={error.fields.message}
          />
          {consent.error && (
            <div className="space-y-3">
              <ErrorMessage>The consent text could not be loaded.</ErrorMessage>
              <Button variant="secondary" onClick={consent.retry}>
                Try again
              </Button>
            </div>
          )}
          {consent.data && (
            <div>
              <div className="flex gap-3">
                <input
                  id={consentId}
                  name="consent"
                  type="checkbox"
                  required
                  className="mt-1 size-5 shrink-0 accent-teal-800"
                />
                <label htmlFor={consentId}>{consent.data}</label>
              </div>
              {error.fields.consent && (
                <p role="alert" className="mt-1.5 text-sm text-red-800">
                  {error.fields.consent}
                </p>
              )}
            </div>
          )}
          <Button type="submit" disabled={status === 'pending' || !consent.data}>
            {status === 'pending' ? 'Sending…' : 'Send request'}
          </Button>
        </form>
      )}
    </section>
  )
}
