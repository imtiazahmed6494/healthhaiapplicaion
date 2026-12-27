import { Info, ShieldCheck } from './icons.js'
import { msg, t } from '../../i18n/index.js'

const SOURCES = {
  user: msg('Added by you'),
  doctor: msg('Added by a doctor'),
  imported_report: msg('From an imported report'),
  ai_conversation: msg('From an AI conversation'),
  admin: msg('Added by an administrator'),
}

const VERIFICATION = {
  unverified: msg('not verified by a clinician'),
  user_confirmed: msg('confirmed by you, not by a clinician'),
  clinician_verified: msg('verified by a clinician'),
}

/** Says where a record came from and whether a clinician has checked it. */
export default function Provenance({ source, verification }) {
  const Icon = verification === 'clinician_verified' ? ShieldCheck : Info
  const tone = verification === 'clinician_verified' ? 'text-leaf-dark' : ''
  return (
    <div className="mt-2 flex gap-2 text-sm text-muted">
      <Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${tone}`} strokeWidth={1.75} />
      <p className="min-w-0">
        {t(SOURCES[source])}, {t(VERIFICATION[verification])}
      </p>
    </div>
  )
}
