import { ClipboardList, Send } from '../../components/common/icons.js'
import { t } from '../../i18n/index.js'

const MAX_LENGTH = 2000

/**
 * The message box. It stays in view above the tab bar while the chat scrolls.
 * `records` is null without the consent, otherwise { use, onChange } for the switch.
 */
export default function Composer({ text, onChange, onSend, busy, inputRef, records }) {
  function submit(event) {
    event.preventDefault()
    if (text.trim() && !busy) onSend(text.trim())
  }

  function handleKeyDown(event) {
    // Enter sends with a real keyboard. On touch screens it starts a new line.
    // `isComposing` is true while a Bangla keyboard is still building a word.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    if (window.matchMedia?.('(pointer: coarse)').matches) return
    submit(event)
  }

  return (
    <form
      onSubmit={submit}
      className="sticky bottom-[calc(var(--tab-bar-space)+0.5rem)] z-5 mt-6 rounded-2xl border border-line bg-white/95 p-2 shadow-glass lg:bottom-4"
    >
      <div className="flex items-end gap-2">
        <textarea
          ref={inputRef}
          aria-label={t('Your message')}
          aria-describedby="chat-privacy"
          placeholder={t('Ask a health question')}
          rows={1}
          maxLength={MAX_LENGTH}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none rounded-xl px-3 py-2.5"
        />
        <button
          type="submit"
          aria-label={t('Send')}
          disabled={busy || !text.trim()}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-primary text-white transition hover:bg-primary-dark disabled:cursor-default disabled:opacity-50"
        >
          <Send aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </button>
      </div>
      {records && (
        <button
          type="button"
          aria-pressed={records.use}
          onClick={() => records.onChange(!records.use)}
          className="ml-1 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 text-sm font-medium text-muted hover:bg-primary/10 aria-pressed:text-primary"
        >
          <ClipboardList aria-hidden="true" className="size-4.5 shrink-0" strokeWidth={1.75} />
          {records.use ? t('My health records: on') : t('My health records: off')}
        </button>
      )}
      <p id="chat-privacy" className="px-3 pt-1 pb-0.5 text-xs text-muted">
        {records?.use
          ? t('Messages and records it needs go to an outside AI service. Use made-up details only.')
          : t('Messages go to an outside AI service. Use made-up details only.')}
      </p>
    </form>
  )
}
