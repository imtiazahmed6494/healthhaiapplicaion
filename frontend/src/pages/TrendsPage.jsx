import { useCallback } from 'react'
import { ChartColumn, RotateCw } from '../components/common/icons.js'
import Button from '../components/common/Button.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import BarTable from '../features/trends/BarTable.jsx'
import { useLoad } from '../hooks/useLoad.js'
import { getTrends } from '../services/health-service.js'
import { formatMonth, today } from '../utils/dates.js'
import { t } from '../i18n/index.js'
import LinkedText from '../components/common/LinkedText.jsx'

function Trends({ months, symptoms }) {
  if (months.every(({ count }) => count === 0)) {
    return (
      <EmptyState icon={ChartColumn}>
        <LinkedText
          text={t('No incidents in the last twelve months. [Record an incident]')}
          links={[{ to: '/health-records/incidents' }]}
        />
      </EmptyState>
    )
  }
  return (
    <div className="max-w-3xl space-y-6">
      <div className="card">
        <BarTable
          caption={t('Incidents each month')}
          labelHeading={t('Month')}
          countHeading={t('Incidents')}
          rows={months.map(({ month, count }) => ({
            key: month,
            label: formatMonth(month),
            count,
          }))}
        />
      </div>
      {symptoms.length > 0 && (
        <div className="card">
          <BarTable
            caption={t('Most frequent symptoms')}
            labelHeading={t('Symptom')}
            countHeading={t('Incidents with this symptom')}
            rows={symptoms.map(({ name, count }) => ({
              key: name,
              label: name.charAt(0).toUpperCase() + name.slice(1),
              count,
            }))}
          />
        </div>
      )}
    </div>
  )
}

export default function TrendsPage() {
  const { data, error, retry } = useLoad(useCallback(() => getTrends(today()), []))
  return (
    <>
      <PageHeader title={t('Health trends')}>
        {t(
          'Counts of the incidents you recorded in the last twelve months. They show what you wrote down, not whether your health is better or worse.',
        )}
      </PageHeader>
      {!data && !error && <p role="status">{t('Loading…')}</p>}
      {error && (
        <div className="space-y-3">
          <ErrorMessage>{t('Your trends could not be loaded.')}</ErrorMessage>
          <Button variant="secondary" icon={RotateCw} onClick={retry}>
            {t('Try again')}
          </Button>
        </div>
      )}
      {data && <Trends {...data} />}
    </>
  )
}
