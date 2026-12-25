import { useLayoutEffect, useRef } from 'react'
import { X } from '../../components/common/icons.js'
import { t } from '../../i18n/index.js'

const LARGE_SCREEN = '(min-width: 64rem)' // Tailwind's lg

/**
 * Holds a form: a full screen on phones and tablets, part of the page on large screens.
 * `inlineClass` styles the large-screen version.
 */
export default function FormPanel({ title, inlineClass, onClose, children }) {
  const dialogRef = useRef(null)

  // Before the form's own effect, which moves focus to the first field.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const media = window.matchMedia(LARGE_SCREEN)
    function open() {
      if (dialog.open) dialog.close()
      if (media.matches) dialog.show()
      else dialog.showModal()
    }
    open()
    media.addEventListener('change', open) // for example, when a tablet is turned
    return () => {
      media.removeEventListener('change', open)
      dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        if (event.target !== dialogRef.current) return // a file picker also sends cancel
        event.preventDefault()
        onClose()
      }}
      // Some browsers close it without asking first. Reopening above also sends this event.
      onClose={() => !dialogRef.current.open && onClose()}
      className={`form-panel ${inlineClass}`}
    >
      <div className="sticky top-0 z-10 border-b border-line bg-white pt-[env(safe-area-inset-top)] lg:hidden">
        <div className="flex h-14 items-center gap-1 px-4">
          <button
            type="button"
            aria-label={t('Close')}
            onClick={onClose}
            className="-ml-3 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-primary active:bg-primary/10"
          >
            <X aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </button>
          <p aria-hidden="true" className="truncate text-lg font-semibold">
            {title}
          </p>
        </div>
      </div>
      <div className="mx-auto max-w-2xl px-4 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] lg:max-w-none lg:p-0">
        {children}
      </div>
    </dialog>
  )
}
