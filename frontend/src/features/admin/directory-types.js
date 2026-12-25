import { directoryText } from '../../i18n/directory.js'
import { msg, t } from '../../i18n/index.js'

/** Lets the doctor directory use the same list and form components as health records. */
export const SPECIALTY_TYPE = {
  type: 'admin/specialties',
  title: msg('Specialties'),
  singular: msg('specialty'),
  empty: msg('No specialties yet. Add one before you add doctors.'),
  name: (specialty) => directoryText(specialty.name),
  summary: (specialty) => [directoryText(specialty.description)],
  fields: [
    { name: 'name', label: msg('Name'), required: true, maxLength: 100 },
    { name: 'description', label: msg('Short description'), maxLength: 300 },
  ],
}

const STATUSES = [
  ['unverified', msg('Not verified')],
  ['verified', msg('Verified')],
  ['sample', msg('Sample, not a real doctor')],
]

/** `specialties` fills the menu: a list of { slug, name }. */
export const doctorType = (specialties) => ({
  type: 'admin/doctors',
  title: msg('Doctors'),
  singular: msg('doctor'),
  empty: msg('No doctors found.'),
  note: msg('Mark an entry as verified only after you have checked it. Every user can see the directory.'),
  name: (doctor) => directoryText(doctor.name),
  summary: (doctor) => [
    [doctor.specialty_name, doctor.facility, doctor.city].map(directoryText).join(', '),
    doctor.address,
    doctor.contact_information,
    t(STATUSES.find(([value]) => value === doctor.verification_status)[1]),
  ],
  fields: [
    { name: 'name', label: msg('Name'), required: true, maxLength: 200 },
    {
      name: 'specialty',
      label: msg('Specialty'),
      as: 'select',
      required: true,
      options: [
        ['', msg('Choose a specialty')],
        ...specialties.map(({ slug, name }) => [slug, directoryText(name)]),
      ],
    },
    { name: 'facility', label: msg('Hospital or clinic'), required: true, maxLength: 200 },
    { name: 'city', label: msg('City'), required: true, maxLength: 100 },
    { name: 'address', label: msg('Address'), maxLength: 300 },
    { name: 'contact_information', label: msg('Contact'), maxLength: 300 },
    { name: 'verification_status', label: msg('Status'), as: 'select', options: STATUSES },
  ],
})
