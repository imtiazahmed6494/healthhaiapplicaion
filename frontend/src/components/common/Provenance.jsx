import { Info, ShieldCheck } from 'lucide-react'
const SOURCES = {
  user: 'Added by you',
  doctor: 'Added by a doctor',
  imported_report: 'From an imported report',
  ai_conversation: 'From an AI conversation',
  admin: 'Added by an administrator',
}

const VERIFICATION = {
  unverified: 'not verified by a clinician',
  user_confirmed: 'confirmed by you, not by a clinician',
  clinician_verified: 'verified by a clinician',
}

/** Says where a record came from and whether a clinician has checked it. */
export default function Provenance({ source, verification }) {
  const Icon = verification === 'clinician_verified' ? ShieldCheck : Info
  return (
    <div className="mt-2 flex gap-2 text-sm text-muted">
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <p className="min-w-0">
        {SOURCES[source]}, {VERIFICATION[verification]}
      </p>
    </div>
  )
}
