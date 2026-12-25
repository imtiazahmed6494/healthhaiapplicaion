import { t } from '../../i18n/index.js'

export default function SafetyNotice({ className = '' }) {
  return (
    <p className={`text-sm leading-relaxed ${className}`}>
      {t(
        'SwasthoBondhu AI is a student project, not a medical service. It does not diagnose conditions or prescribe treatment. In an emergency, contact your local emergency service.',
      )}
    </p>
  )
}
