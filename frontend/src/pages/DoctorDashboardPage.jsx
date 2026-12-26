import PageHeader from '../components/common/PageHeader.jsx'
import { useAuth } from '../context/auth-context.js'
import RequestInbox from '../features/admin/RequestInbox.jsx'
import { directoryText } from '../i18n/directory.js'
import { t } from '../i18n/index.js'
import { answerDoctorRequest, listDoctorRequests } from '../services/consultation-service.js'

export default function DoctorDashboardPage() {
  const { user } = useAuth()
  return (
    <>
      <PageHeader title={t('Doctor dashboard')}>
        {t('Consultation requests sent to {name}. Health records are not shown here.', {
          name: directoryText(user.doctor_name),
        })}
      </PageHeader>
      <RequestInbox listRequests={listDoctorRequests} answerRequest={answerDoctorRequest} />
    </>
  )
}
