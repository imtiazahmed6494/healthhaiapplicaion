const LABELS = {
  sample: 'Sample entry, not a real doctor',
  unverified: 'Not verified',
  verified: 'Checked by an administrator',
}

export default function DirectoryStatus({ status }) {
  const tone = status === 'verified' ? 'bg-teal-50 text-teal-900' : 'bg-amber-100 text-amber-950'
  return (
    <p className={`inline-block rounded-md px-2 py-1 text-sm font-medium ${tone}`}>
      {LABELS[status]}
    </p>
  )
}
