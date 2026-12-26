import { Suspense, use, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import AuthLayout from './components/layout/AuthLayout.jsx'
import { DoctorRoute, GuestRoute, PageLoading, ProtectedRoute, StaffRoute, SuperuserRoute } from './features/auth/RouteGuards.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import ResetPasswordPage from './pages/ResetPasswordPage.jsx'
import { useLanguage } from './i18n/index.js'

// Visitors who are not signed in see the login page without waiting for the rest of the app.
let signedInPages
const loadSignedInPages = () => (signedInPages ??= import('./signed-in-pages.js'))
// `use` waits only for the first page. Unlike `lazy`, it then opens every other page at once.
const signedInPage = (name) =>
  function SignedInPage() {
    const Page = use(loadSignedInPages())[name]
    return <Page />
  }

const AppLayout = signedInPage('AppLayout')
const AdminDatabasePage = signedInPage('AdminDatabasePage')
const AdminDoctorsPage = signedInPage('AdminDoctorsPage')
const AdminDocumentsPage = signedInPage('AdminDocumentsPage')
const AdminLayout = signedInPage('AdminLayout')
const AdminOverviewPage = signedInPage('AdminOverviewPage')
const AdminRequestsPage = signedInPage('AdminRequestsPage')
const AdminSpecialtiesPage = signedInPage('AdminSpecialtiesPage')
const AdminTablePage = signedInPage('AdminTablePage')
const AdminUsersPage = signedInPage('AdminUsersPage')
const AssistantPage = signedInPage('AssistantPage')
const ChatHistoryPage = signedInPage('ChatHistoryPage')
const ConsultationsPage = signedInPage('ConsultationsPage')
const DashboardPage = signedInPage('DashboardPage')
const DoctorDashboardPage = signedInPage('DoctorDashboardPage')
const DoctorPage = signedInPage('DoctorPage')
const DoctorsPage = signedInPage('DoctorsPage')
const HealthRecordsPage = signedInPage('HealthRecordsPage')
const MorePage = signedInPage('MorePage')
const ProfilePage = signedInPage('ProfilePage')
const RemindersPage = signedInPage('RemindersPage')
const SettingsPage = signedInPage('SettingsPage')
const TimelinePage = signedInPage('TimelinePage')
const TrendsPage = signedInPage('TrendsPage')

export default function App() {
  const language = useLanguage()
  // Fetched in the background, so the pages are ready when someone logs in.
  useEffect(() => {
    loadSignedInPages().catch(() => {}) // main.jsx loads the site again
  }, [])

  return (
    <Suspense fallback={<PageLoading />}>
      {/* The key rebuilds the page in the new language, and loads server texts again. */}
      <Routes key={language}>
        <Route element={<GuestRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>
        </Route>
        {/* Emailed links must also work in a browser that is still signed in. */}
        <Route element={<AuthLayout />}>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/health-records/:section?" element={<HealthRecordsPage />} />
            <Route path="/health-timeline" element={<TimelinePage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/doctors" element={<DoctorsPage />} />
            <Route path="/doctors/:id" element={<DoctorPage />} />
            <Route path="/consultations" element={<ConsultationsPage />} />
            <Route path="/assistant/history" element={<ChatHistoryPage />} />
            <Route path="/assistant/:conversationId?" element={<AssistantPage />} />
            <Route path="/reminders" element={<RemindersPage />} />
            <Route path="/health-trends" element={<TrendsPage />} />
            <Route path="/more" element={<MorePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route element={<DoctorRoute />}>
              <Route path="/doctor-dashboard" element={<DoctorDashboardPage />} />
            </Route>
            <Route element={<StaffRoute />}>
              <Route path="/admin-dashboard" element={<AdminLayout />}>
                <Route index element={<AdminOverviewPage />} />
                <Route path="requests" element={<AdminRequestsPage />} />
                <Route path="doctors" element={<AdminDoctorsPage />} />
                <Route path="specialties" element={<AdminSpecialtiesPage />} />
                <Route path="documents" element={<AdminDocumentsPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route element={<SuperuserRoute />}>
                  <Route path="database" element={<AdminDatabasePage />} />
                  <Route path="database/:table" element={<AdminTablePage />} />
                </Route>
              </Route>
            </Route>
          </Route>
        </Route>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}
