import { useCallback } from 'react'
import { Link } from 'react-router'
import { ChartColumn, RotateCw } from '../components/common/icons.js'
import Button from '../components/common/Button.jsx'
import EmptyState from '../components/common/EmptyState.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import PageHeader from '../components/common/PageHeader.jsx'
import BarTable from '../features/trends/BarTable.jsx'
import { useLoad } from '../hooks/useLoad.js'
import { getTrends } from '../services/health-service.js'
import { formatMonth, today } from '../utils/dates.js'

function Trends({ months, symptoms }) {
  if (months.every(({ count }) => count === 0)) {
    return (
      <EmptyState icon={ChartColumn}>
        No incidents in the last twelve months.{' '}
        <Link to="/health-records/incidents" className="text-link">
          Record an incident
        </Link>
      </EmptyState>
    )
  }
  return (
    <div className="max-w-3xl space-y-6">
      <div className="card">
        <BarTable
          caption="Incidents each month"
          labelHeading="Month"
          countHeading="Incidents"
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
            caption="Most frequent symptoms"
            labelHeading="Symptom"
            countHeading="Incidents with this symptom"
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
      <PageHeader title="Health trends">
        Counts of the incidents you recorded in the last twelve months. They show what you wrote
        down, not whether your health is better or worse.
      </PageHeader>
      {!data && !error && <p role="status">Loading…</p>}
      {error && (
        <div className="space-y-3">
          <ErrorMessage>Your trends could not be loaded.</ErrorMessage>
          <Button variant="secondary" icon={RotateCw} onClick={retry}>
            Try again
          </Button>
        </div>
      )}
      {data && <Trends {...data} />}
    </>
  )
}
