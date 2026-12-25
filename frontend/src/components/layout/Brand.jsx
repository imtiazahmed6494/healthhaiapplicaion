import { HeartPulse } from '../common/icons.js'
import { t } from '../../i18n/index.js'

export default function Brand() {
  return (
    <span className="flex items-center gap-2 text-sm font-semibold text-primary-dark min-[400px]:text-base sm:gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-white">
        <HeartPulse aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </span>
      {t('SwasthoBondhu AI')}
    </span>
  )
}
