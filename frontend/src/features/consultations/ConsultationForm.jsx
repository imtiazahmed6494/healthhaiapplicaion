import { useId } from 'react'
import { CalendarClock, RotateCw, Send } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import TextField from '../../components/common/TextField.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { useLoad } from '../../hooks/useLoad.js'
import { getConsentText, requestConsultation } from '../../services/consultation-service.js'
import { today } from '../../utils/dates.js'
import { t } from '../../i18n/index.js'
import LinkedText from '../../components/common/LinkedText.jsx'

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
    <section aria-labelledby="request" className="card mt-8 max-w-3xl">
      <SectionTitle id="request" icon={CalendarClock}>
        {t('Request a consultation')}
      </SectionTitle>
      {status === 'done' ? (
        <p role="status" className="mt-5 leading-relaxed">
          <LinkedText
            text={t(
              'Request sent. It is not an appointment until it is confirmed. Follow it under [your requests].',
            )}
            links={[{ to: '/consultations' }]}
          />
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <p className="text-muted">
            {doctor.verification_status === 'sample' &&
              `${t('This is a sample doctor, so no real consultation will follow.')} `}
            {t('Do not use this for anything urgent.')}
          </p>
          {error.message && <ErrorMessage>{error.message}</ErrorMessage>}
          <TextField
            label={t('Preferred date')}
            name="preferred_date"
            type="date"
            min={today()}
            error={error.fields.preferred_date}
          />
          <TextField
            label={t('Message')}
            name="message"
            as="textarea"
            rows={3}
            maxLength={1000}
            hint={t('Optional. Write only what is needed to arrange the consultation.')}
            error={error.fields.message}
          />
          {consent.error && (
            <div className="space-y-3">
              <ErrorMessage>{t('The consent text could not be loaded.')}</ErrorMessage>
              <Button variant="secondary" icon={RotateCw} onClick={consent.retry}>
                {t('Try again')}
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
                  className="mt-1 size-5 shrink-0 accent-primary"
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
          <Button type="submit" icon={Send} disabled={status === 'pending' || !consent.data}>
            {status === 'pending' ? t('Sending…') : t('Send request')}
          </Button>
        </form>
      )}
    </section>
  )
}
