import RequestInbox from '../../features/admin/RequestInbox.jsx'
import { answerRequest, listRequests } from '../../services/admin-service.js'

export default function AdminRequestsPage() {
  return <RequestInbox listRequests={listRequests} answerRequest={answerRequest} showDoctor />
}
