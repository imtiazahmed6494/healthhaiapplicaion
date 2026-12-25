import { FolderOpen } from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import { useFormSubmit } from '../../hooks/useFormSubmit.js'
import { getReportFile } from '../../services/health-service.js'
import { t } from '../../i18n/index.js'

const KEEP_FILE_MS = 60_000

/**
 * Opens a report in a new tab. The file needs the access token, so a plain link
 * would not work: it is fetched first, then shown from memory.
 */
export default function OpenFileButton({ report }) {
  const { error, status, submit } = useFormSubmit()

  function handleOpen() {
    // Browsers only allow a new tab during the click itself, before the download.
    const tab = window.open('', '_blank')
    submit(async () => {
      try {
        const url = URL.createObjectURL(await getReportFile(report.id))
        setTimeout(() => URL.revokeObjectURL(url), KEEP_FILE_MS)
        if (tab) {
          tab.location.replace(url)
        } else {
          // New tabs are blocked, so download the file instead.
          Object.assign(document.createElement('a'), {
            href: url,
            download: report.file_name,
          }).click()
        }
      } catch (requestError) {
        tab?.close()
        throw requestError
      }
    })
  }

  return (
    <div>
      <Button
        icon={FolderOpen}
        aria-label={t('Open {name}', { name: report.title })}
        onClick={handleOpen}
        disabled={status === 'pending'}
      >
        {status === 'pending' ? t('Opening…') : t('Open')}
      </Button>
      {error.message && (
        <p role="alert" className="mt-1.5 text-sm text-red-800">
          {t('The file could not be opened.')}
        </p>
      )}
    </div>
  )
}
