import { useCallback } from 'react'
import { Link } from 'react-router'
import Button from '../components/common/Button.jsx'
import ErrorMessage from '../components/common/ErrorMessage.jsx'
import BarTable from '../features/trends/BarTable.jsx'
import { useLoad } from '../hooks/useLoad.js'
import { getTrends } from '../services/health-service.js'
import { formatMonth, today } from '../utils/dates.js'

function Trends({ months, symptoms }) {
  if (months.every(({ count }) => count === 0)) {
    return (
      <p className="text-stone-600">
        No incidents in the last twelve months.{' '}
        <Link to="/health-records/incidents" className="font-medium text-teal-800 underline">
          Record an incident
        </Link>
      </p>
    )
  }
  return (
    <div className="space-y-12">
      <BarTable
        caption="Incidents each month"
        labelHeading="Month"
        countHeading="Incidents"
        rows={months.map(({ month, count }) => ({ key: month, label: formatMonth(month), count }))}
      />
      {symptoms.length > 0 && (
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
      )}
    </div>
  )
}

export default function TrendsPage() {
  const { data, error, retry } = useLoad(useCallback(() => getTrends(today()), []))
  return (
    <>
      <h1 className="text-3xl font-semibold">Health trends</h1>
      <p className="mt-2 mb-8 max-w-2xl text-stone-600">
        Counts of the incidents you recorded in the last twelve months. They show what you wrote
        down, not whether your health is better or worse.
      </p>
      {!data && !error && <p role="status">Loading…</p>}
      {error && (
        <div className="space-y-3">
          <ErrorMessage>Your trends could not be loaded.</ErrorMessage>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      )}
      {data && <Trends {...data} />}
    </>
  )
}
