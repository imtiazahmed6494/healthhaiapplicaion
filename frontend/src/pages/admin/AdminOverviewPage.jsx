import {
  CalendarClock,
  History,
  RotateCw,
  Stethoscope,
  UserRound,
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
import { t } from '../../i18n/index.js'

function Overview({ users, doctors, consultations, sign_ups: signUps, activity }) {
  const doctorCount = doctors.verified + doctors.unverified + doctors.sample
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          to="/admin-dashboard/requests"
          icon={CalendarClock}
          label={t('Requests to answer')}
          value={consultations.requested}
          note={t('{count} confirmed', { count: consultations.confirmed })}
        />
        <StatCard
          to="/admin-dashboard/users?status=waiting"
          icon={UserRound}
          label={t('Accounts to approve')}
          value={users.awaiting_approval}
          note={t('They cannot log in yet')}
        />
        <StatCard
          to="/admin-dashboard/users"
          icon={UsersRound}
          label={t('Users')}
          value={users.total}
          note={t('{recent} new in 7 days, {inactive} deactivated', {
            recent: users.new_this_week,
            inactive: users.inactive,
          })}
        />
        <StatCard
          to="/admin-dashboard/doctors"
          icon={Stethoscope}
          label={t('Doctors')}
          value={doctorCount}
          note={t('{verified} verified, {sample} samples', doctors)}
        />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="card">
          <BarTable
            caption={t('New users each month')}
            labelHeading={t('Month')}
            countHeading={t('New users')}
            rows={signUps.map(({ month, count }) => ({
              key: month,
              label: formatMonth(month),
              count,
            }))}
          />
        </div>
        <div className="card">
          <BarTable
            caption={t('Consultation requests')}
            labelHeading={t('Status')}
            countHeading={t('Requests')}
            rows={REQUEST_STATUSES.map(([status, label]) => ({
              key: status,
              label: t(label),
              count: consultations[status],
            }))}
          />
        </div>
      </div>
      <section aria-labelledby="activity" className="card space-y-5">
        <SectionTitle id="activity" icon={History}>
          {t('Recent admin activity')}
        </SectionTitle>
        <ActivityList entries={activity} />
      </section>
    </div>
  )
}

export default function AdminOverviewPage() {
  const { data, error, retry } = useLoad(getOverview)
  if (data) return <Overview {...data} />
  if (!error) return <p role="status">{t('Loading…')}</p>
  return (
    <div className="space-y-3">
      <ErrorMessage>{t('The overview could not be loaded.')}</ErrorMessage>
      <Button variant="secondary" icon={RotateCw} onClick={retry}>
        {t('Try again')}
      </Button>
    </div>
  )
}
