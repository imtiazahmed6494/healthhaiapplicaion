import { Navigate, Route, Routes } from 'react-router'
import AppLayout from './components/layout/AppLayout.jsx'
import AuthLayout from './components/layout/AuthLayout.jsx'
import { DoctorRoute, GuestRoute, ProtectedRoute, StaffRoute, SuperuserRoute } from './features/auth/RouteGuards.jsx'
import AdminDatabasePage from './pages/admin/AdminDatabasePage.jsx'
import AdminDoctorsPage from './pages/admin/AdminDoctorsPage.jsx'
import AdminDocumentsPage from './pages/admin/AdminDocumentsPage.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import AdminOverviewPage from './pages/admin/AdminOverviewPage.jsx'
import AdminRequestsPage from './pages/admin/AdminRequestsPage.jsx'
import AdminSpecialtiesPage from './pages/admin/AdminSpecialtiesPage.jsx'
import AdminTablePage from './pages/admin/AdminTablePage.jsx'
import AdminUsersPage from './pages/admin/AdminUsersPage.jsx'
import AssistantPage from './pages/AssistantPage.jsx'
import ChatHistoryPage from './pages/ChatHistoryPage.jsx'
import ConsultationsPage from './pages/ConsultationsPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import DoctorDashboardPage from './pages/DoctorDashboardPage.jsx'
import DoctorPage from './pages/DoctorPage.jsx'
import DoctorsPage from './pages/DoctorsPage.jsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx'
import HealthRecordsPage from './pages/HealthRecordsPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MorePage from './pages/MorePage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import RemindersPage from './pages/RemindersPage.jsx'
import ResetPasswordPage from './pages/ResetPasswordPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import TimelinePage from './pages/TimelinePage.jsx'
import TrendsPage from './pages/TrendsPage.jsx'
import { useLanguage } from './i18n/index.js'

export default function App() {
  const language = useLanguage()
  return (
    // The key rebuilds the page in the new language, and loads server texts again.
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
  )
}
