import { useEffect, useState } from 'react'
import { Check, RotateCw } from '../components/common/icons.js'
import Button from '../components/common/Button.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import TextField from '../components/common/TextField.jsx'
import { describeError } from '../services/api-errors.js'
import { getProfile, updateProfile } from '../services/health-service.js'
import { today } from '../utils/dates.js'
import { LANGUAGES, getLanguage, setLanguage, t } from '../i18n/index.js'

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => [group, group])
const NO_ERROR = { message: null, fields: {} }

export default function ProfilePage() {
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState(NO_ERROR)
  const [status, setStatus] = useState('idle') // 'idle' | 'saving' | 'saved'
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    getProfile().then(
      (data) => current && setProfile(data),
      (requestError) => current && setError(describeError(requestError)),
    )
    return () => {
      current = false
    }
  }, [attempt])

  async function handleSubmit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setError(NO_ERROR)
    setStatus('saving')
    try {
      await updateProfile({ ...values, date_of_birth: values.date_of_birth || null })
      setStatus('saved')
      setLanguage(values.preferred_language)
    } catch (requestError) {
      setError(describeError(requestError))
      setStatus('idle')
    }
  }

  function retry() {
    setError(NO_ERROR)
    setAttempt(attempt + 1)
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title={t('Profile')} />
      {error.message && (
        <div className="mb-5 space-y-3">
          <ErrorMessage>{error.message}</ErrorMessage>
          {!profile && (
            <Button variant="secondary" icon={RotateCw} onClick={retry}>
              {t('Try again')}
            </Button>
          )}
        </div>
      )}
      {!profile && !error.message && <p role="status">{t('Loading…')}</p>}
      {profile && (
        <form onSubmit={handleSubmit} onChange={() => setStatus('idle')} className="card space-y-5">
          <TextField
            label={t('Name')}
            name="display_name"
            autoComplete="name"
            maxLength={100}
            defaultValue={profile.display_name}
            error={error.fields.display_name}
          />
          <TextField
            label={t('Date of birth')}
            name="date_of_birth"
            type="date"
            max={today()}
            defaultValue={profile.date_of_birth ?? ''}
            error={error.fields.date_of_birth}
          />
          <TextField
            label={t('Blood group')}
            name="blood_group"
            as="select"
            options={[['', t('Not specified')], ...BLOOD_GROUPS]}
            defaultValue={profile.blood_group}
            error={error.fields.blood_group}
          />
          <TextField
            label={t('Preferred language')}
            name="preferred_language"
            as="select"
            options={LANGUAGES}
            defaultValue={getLanguage()}
            hint={t('For the app, its emails and the AI assistant.')}
            error={error.fields.preferred_language}
          />
          <div className="flex items-center gap-4">
            <Button type="submit" icon={Check} disabled={status === 'saving'}>
              {status === 'saving' ? t('Saving…') : t('Save')}
            </Button>
            <p role="status" className="text-primary">
              {status === 'saved' && t('Saved')}
            </p>
          </div>
        </form>
      )}
    </div>
  )
}
