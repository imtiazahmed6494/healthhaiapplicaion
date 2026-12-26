import { ShieldCheck, Stethoscope, UserRound } from '../../components/common/icons.js'
import { msg } from '../../i18n/index.js'

/** The kinds of account that can log in. The server knows the same values. */
export const LOGIN_ROLES = [
  {
    value: 'user',
    label: msg('User'),
    hint: msg('For your own health records.'),
    icon: UserRound,
    home: '/dashboard',
  },
  {
    value: 'doctor',
    label: msg('Doctor'),
    hint: msg('For doctors who answer consultation requests.'),
    icon: Stethoscope,
    home: '/doctor-dashboard',
  },
  {
    value: 'admin',
    label: msg('Administrator'),
    hint: msg('For the people who run this app.'),
    icon: ShieldCheck,
    home: '/admin-dashboard',
  },
]
const [USER, ...WORK_ROLES] = LOGIN_ROLES

/** The role whose pages include `location`. Everything outside the work pages is for users. */
const roleOf = (location) =>
  WORK_ROLES.find(({ home }) => location?.pathname.startsWith(home)) ?? USER

/** The role chosen in the address, or else the one that fits the page first asked for. */
export function readRole({ search, state }) {
  const chosen = new URLSearchParams(search).get('role')
  return LOGIN_ROLES.find(({ value }) => value === chosen) ?? roleOf(state?.from)
}

/** Where to go after logging in: the page first asked for if it fits the role. */
export const homeAfterLogin = (role, from) => (from && roleOf(from) === role ? from : role.home)
