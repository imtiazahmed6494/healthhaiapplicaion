import { Outlet } from 'react-router'
import {
  BookOpen,
  CalendarClock,
  Database,
  LayoutDashboard,
  Stethoscope,
  Tags,
  UsersRound,
} from '../../components/common/icons.js'
import PageHeader from '../../components/common/PageHeader.jsx'
import TabNav from '../../components/common/TabNav.jsx'
import { useAuth } from '../../context/auth-context.js'
import { msg, t } from '../../i18n/index.js'

const TABS = [
  { to: '/admin-dashboard', label: msg('Overview'), icon: LayoutDashboard, end: true },
  { to: '/admin-dashboard/requests', label: msg('Requests'), icon: CalendarClock },
  { to: '/admin-dashboard/doctors', label: msg('Doctors'), icon: Stethoscope },
  { to: '/admin-dashboard/specialties', label: msg('Specialties'), icon: Tags },
  { to: '/admin-dashboard/documents', label: msg('Documents'), icon: BookOpen },
  { to: '/admin-dashboard/users', label: msg('Users'), icon: UsersRound },
]
const DATABASE_TAB = {
  to: '/admin-dashboard/database',
  label: msg('Database'),
  icon: Database,
}

export default function AdminLayout() {
  const { user } = useAuth()
  const tabs = user.is_superuser ? [...TABS, DATABASE_TAB] : TABS
  return (
    <>
      <PageHeader title={t('Admin dashboard')}>
        {t('Users’ health records and chats appear only in the Database section. Open them only when needed.')}
      </PageHeader>
      <TabNav 
        label={t('Admin pages')}
        tabs={tabs.map((tab) => ({ ...tab, label: t(tab.label) }))}
       />
      <Outlet />
    </>
  )
}
