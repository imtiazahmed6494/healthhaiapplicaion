import { useSyncExternalStore } from 'react'
import Button from '../../components/common/Button.jsx'
import { Download } from '../../components/common/icons.js'
import { getPrompt, install, subscribe } from './install-prompt.js'
import { t } from '../../i18n/index.js'

/** Appears only when the browser can install the app right now. */
export default function InstallCard() {
  const prompt = useSyncExternalStore(subscribe, getPrompt)
  if (!prompt) return null
  return (
    <div className="card space-y-4">
      <p>{t('Add SwasthoBondhu AI to your home screen and open it in its own window.')}</p>
      <Button icon={Download} onClick={install} className="w-full">
        {t('Install app')}
      </Button>
    </div>
  )
}
