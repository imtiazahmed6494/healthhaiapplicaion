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

const TABS = [
  { to: '/admin-dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin-dashboard/requests', label: 'Requests', icon: CalendarClock },
  { to: '/admin-dashboard/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/admin-dashboard/specialties', label: 'Specialties', icon: Tags },
  { to: '/admin-dashboard/users', label: 'Users', icon: UsersRound },
]

export default function AdminLayout() {
  return (
    <>
      <PageHeader title="Admin dashboard">
        Users’ health records are private and are never shown here.
      </PageHeader>
      <TabNav label="Admin pages" tabs={TABS} />
      <Outlet />
    </>
  )
}
