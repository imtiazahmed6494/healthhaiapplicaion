import { Outlet } from 'react-router'
import {
  CalendarClock,
  LayoutDashboard,
  Stethoscope,
  Tags,
  UsersRound,
} from '../../components/common/icons.js'
import PageHeader from '../../components/common/PageHeader.jsx'
import TabNav from '../../components/common/TabNav.jsx'
import { msg, t } from '../../i18n/index.js'

const TABS = [
  { to: '/admin-dashboard', label: msg('Overview'), icon: LayoutDashboard, end: true },
  { to: '/admin-dashboard/requests', label: msg('Requests'), icon: CalendarClock },
  { to: '/admin-dashboard/doctors', label: msg('Doctors'), icon: Stethoscope },
  { to: '/admin-dashboard/specialties', label: msg('Specialties'), icon: Tags },
  { to: '/admin-dashboard/users', label: msg('Users'), icon: UsersRound },
]

export default function AdminLayout() {
  return (
    <>
      <PageHeader title={t('Admin dashboard')}>
        {t('Users’ health records are private and are never shown here.')}
      </PageHeader>
      <TabNav 
        label={t('Admin pages')}
        tabs={TABS.map((tab) => ({ ...tab, label: t(tab.label) }))}
       />
      <Outlet />
    </>
  )
}
