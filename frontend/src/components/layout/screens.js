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

/** The sidebar on large screens. */
export const PAGES = [
  ['/dashboard', 'Dashboard', LayoutDashboard],
  ['/assistant', 'Assistant', MessageCircle],
  ['/health-records', 'Health records', ClipboardList],
  ['/health-timeline', 'Timeline', History],
  ['/health-trends', 'Trends', ChartColumn],
  ['/reminders', 'Reminders', Bell],
  ['/doctors', 'Doctors', Stethoscope],
  ['/profile', 'Profile', UserRound],
  ['/settings', 'Settings', Settings],
]
export const ADMIN_PAGE = ['/admin-dashboard', 'Admin', ShieldCheck]

/** The bottom bar on phones and tablets. */
export const TABS = [
  ['/dashboard', 'Home', House],
  ['/health-records', 'Records', ClipboardList],
  ['/assistant', 'Assistant', MessageCircle],
  ['/doctors', 'Doctors', Stethoscope],
  ['/more', 'More', Ellipsis],
]

/** The pages listed on the More screen, for phones and tablets. */
export const MORE_PAGES = [
  ['/reminders', 'Reminders', Bell],
  ['/health-timeline', 'Timeline', History],
  ['/health-trends', 'Trends', ChartColumn],
  ['/consultations', 'Consultation requests', CalendarClock],
  ['/profile', 'Profile', UserRound],
  ['/settings', 'Settings', Settings],
]

/**
 * What the phone top bar shows. `tab` is the bottom tab a screen belongs to. A screen that is
 * not itself a tab gets a back button. The dashboard shows the app name instead of a title.
 */
const SCREENS = [
  { path: '/dashboard', tab: '/dashboard' },
  { path: '/health-records/*', title: 'Health records', tab: '/health-records' },
  { path: '/assistant/history', title: 'Past chats', tab: '/assistant', nested: true },
  { path: '/assistant/:conversationId?', title: 'Assistant', tab: '/assistant' },
  { path: '/reminders', title: 'Daily reminders', tab: '/more', nested: true },
  { path: '/doctors', title: 'Find a doctor', tab: '/doctors' },
  { path: '/doctors/:id', title: 'Doctor', tab: '/doctors', nested: true },
  { path: '/consultations', title: 'Consultation requests', tab: '/more', nested: true },
  { path: '/more', title: 'More', tab: '/more' },
  { path: '/health-timeline', title: 'Health timeline', tab: '/more', nested: true },
  { path: '/health-trends', title: 'Health trends', tab: '/more', nested: true },
  { path: '/profile', title: 'Profile', tab: '/more', nested: true },
  { path: '/settings', title: 'Settings', tab: '/more', nested: true },
  { path: '/admin-dashboard/*', title: 'Admin dashboard', tab: '/more', nested: true },
]

export const findScreen = (pathname) => SCREENS.find(({ path }) => matchPath(path, pathname))
