import { LANGUAGES, getLanguage, setLanguage } from '../../i18n/index.js'
import { Languages } from './icons.js'

/** Switches between Bangla and English. It shows the other language, in that language. For dark areas. */
export default function LanguageSwitch({ className = '' }) {
  const [code, name] = LANGUAGES.find(([value]) => value !== getLanguage())
  return (
    <button
      type="button"
      lang={code}
      onClick={() => setLanguage(code)}
      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm font-medium text-white transition-colors hover:bg-white/10 active:bg-white/20 ${className}`}
    >
      <Languages aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
      {name}
    </button>
  )
}
