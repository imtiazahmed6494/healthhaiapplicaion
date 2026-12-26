import { matchPath } from 'react-router'
import {
  Bell,
  CalendarClock,
  ChartColumn,
  ClipboardList,
  Ellipsis,
  History,
  House,
  LayoutDashboard,
  MessageCircle,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from '../common/icons.js'
import { msg } from '../../i18n/index.js'

/** The sidebar on large screens. */
export const PAGES = [
  ['/dashboard', msg('Dashboard'), LayoutDashboard],
  ['/assistant', msg('Assistant'), MessageCircle],
  ['/health-records', msg('Health records'), ClipboardList],
  ['/health-timeline', msg('Timeline'), History],
  ['/health-trends', msg('Trends'), ChartColumn],
  ['/reminders', msg('Reminders'), Bell],
  ['/doctors', msg('Doctors'), Stethoscope],
  ['/profile', msg('Profile'), UserRound],
  ['/settings', msg('Settings'), Settings],
]
const ADMIN_PAGE = ['/admin-dashboard', msg('Admin'), ShieldCheck]
const DOCTOR_PAGE = ['/doctor-dashboard', msg('Patient requests'), CalendarClock]

/** The extra pages of doctors and administrators. */
export const workPages = (user) => [
  ...(user.doctor_name ? [DOCTOR_PAGE] : []),
  ...(user.is_staff ? [ADMIN_PAGE] : []),
]

/** The bottom bar on phones and tablets. */
export const TABS = [
  ['/dashboard', msg('Home'), House],
  ['/health-records', msg('Records'), ClipboardList],
  ['/assistant', msg('Assistant'), MessageCircle],
  ['/doctors', msg('Doctors'), Stethoscope],
  ['/more', msg('More'), Ellipsis],
]

/** The pages listed on the More screen, for phones and tablets. */
export const MORE_PAGES = [
  ['/reminders', msg('Reminders'), Bell],
  ['/health-timeline', msg('Timeline'), History],
  ['/health-trends', msg('Trends'), ChartColumn],
  ['/consultations', msg('Consultation requests'), CalendarClock],
  ['/profile', msg('Profile'), UserRound],
  ['/settings', msg('Settings'), Settings],
]

/**
 * What the phone top bar shows. `tab` is the bottom tab a screen belongs to. A screen that is
 * not itself a tab gets a back button. The dashboard shows the app name instead of a title.
 */
const SCREENS = [
  { path: '/dashboard', tab: '/dashboard' },
  { path: '/health-records/*', title: msg('Health records'), tab: '/health-records' },
  { path: '/assistant/history', title: msg('Past chats'), tab: '/assistant', nested: true },
  { path: '/assistant/:conversationId?', title: msg('Assistant'), tab: '/assistant' },
  { path: '/reminders', title: msg('Daily reminders'), tab: '/more', nested: true },
  { path: '/doctors', title: msg('Find a doctor'), tab: '/doctors' },
  { path: '/doctors/:id', title: msg('Doctor'), tab: '/doctors', nested: true },
  { path: '/consultations', title: msg('Consultation requests'), tab: '/more', nested: true },
  { path: '/more', title: msg('More'), tab: '/more' },
  { path: '/health-timeline', title: msg('Health timeline'), tab: '/more', nested: true },
  { path: '/health-trends', title: msg('Health trends'), tab: '/more', nested: true },
  { path: '/profile', title: msg('Profile'), tab: '/more', nested: true },
  { path: '/settings', title: msg('Settings'), tab: '/more', nested: true },
  { path: '/doctor-dashboard', title: msg('Doctor dashboard'), tab: '/more', nested: true },
  { path: '/admin-dashboard/*', title: msg('Admin dashboard'), tab: '/more', nested: true },
]

export const findScreen = (pathname) => SCREENS.find(({ path }) => matchPath(path, pathname))
