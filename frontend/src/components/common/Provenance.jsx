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
  return (
    <p className="mt-2 text-sm text-stone-600">
      {SOURCES[source]}, {VERIFICATION[verification]}
    </p>
  )
}
