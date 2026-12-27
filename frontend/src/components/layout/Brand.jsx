import { HeartPulse } from '../common/icons.js'
import { t } from '../../i18n/index.js'

/** `onDark` is for navy areas. */
export default function Brand({ onDark = false }) {
  return (
    <span
      className={`flex items-center gap-2 font-display text-sm font-bold min-[400px]:text-base sm:gap-3 ${onDark ? 'text-white' : 'text-navy'}`}
    >
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-xl ${onDark ? 'bg-white text-primary' : 'bg-primary text-white'}`}
      >
        <HeartPulse aria-hidden="true" className="size-5" strokeWidth={2} />
      </span>
      {t('SwasthoBondhu AI')}
    </span>
  )
}
