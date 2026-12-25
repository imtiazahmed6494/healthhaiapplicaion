import {
  CalendarClock,
  History,
  RotateCw,
  Stethoscope,
  UsersRound,
} from '../../components/common/icons.js'
import Button from '../../components/common/Button.jsx'
import ErrorMessage from '../../components/common/ErrorMessage.jsx'
import SectionTitle from '../../components/common/SectionTitle.jsx'
import ActivityList from '../../features/admin/ActivityList.jsx'
import { REQUEST_STATUSES } from '../../features/admin/request-statuses.js'
import StatCard from '../../features/admin/StatCard.jsx'
import BarTable from '../../features/trends/BarTable.jsx'
import { useLoad } from '../../hooks/useLoad.js'
import { getOverview } from '../../services/admin-service.js'
import { formatMonth } from '../../utils/dates.js'

function Overview({ users, doctors, consultations, sign_ups: signUps, activity }) {
  const doctorCount = doctors.verified + doctors.unverified + doctors.sample
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          to="/admin-dashboard/requests"
          icon={CalendarClock}
          label="Requests to answer"
          value={consultations.requested}
          note={`${consultations.confirmed} confirmed`}
        />
        <StatCard
          to="/admin-dashboard/users"
          icon={UsersRound}
          label="Users"
          value={users.total}
          note={`${users.new_this_week} new in 7 days, ${users.inactive} deactivated`}
        />
        <StatCard
          to="/admin-dashboard/doctors"
          icon={Stethoscope}
          label="Doctors"
          value={doctorCount}
          note={`${doctors.verified} verified, ${doctors.sample} samples`}
        />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="card">
          <BarTable
            caption="New users each month"
            labelHeading="Month"
            countHeading="New users"
            rows={signUps.map(({ month, count }) => ({
              key: month,
              label: formatMonth(month),
              count,
            }))}
          />
        </div>
        <div className="card">
          <BarTable
            caption="Consultation requests"
            labelHeading="Status"
            countHeading="Requests"
            rows={REQUEST_STATUSES.map(([status, label]) => ({
              key: status,
              label,
              count: consultations[status],
            }))}
          />
        </div>
      </div>
      <section aria-labelledby="activity" className="card space-y-5">
        <SectionTitle id="activity" icon={History}>
          Recent admin activity
        </SectionTitle>
        <ActivityList entries={activity} />
      </section>
    </div>
  )
}

export default function AdminOverviewPage() {
  const { data, error, retry } = useLoad(getOverview)
  if (data) return <Overview {...data} />
  if (!error) return <p role="status">Loading…</p>
  return (
    <div className="space-y-3">
      <ErrorMessage>The overview could not be loaded.</ErrorMessage>
      <Button variant="secondary" icon={RotateCw} onClick={retry}>
        Try again
      </Button>
    </div>
  )
}
