/** Lets the doctor directory use the same list and form components as health records. */
export const SPECIALTY_TYPE = {
  type: 'admin/specialties',
  title: 'Specialties',
  singular: 'specialty',
  empty: 'No specialties yet. Add one before you add doctors.',
  name: (specialty) => specialty.name,
  summary: (specialty) => [specialty.description],
  fields: [
    { name: 'name', label: 'Name', required: true, maxLength: 100 },
    { name: 'description', label: 'Short description', maxLength: 300 },
  ],
}

const STATUSES = [
  ['unverified', 'Not verified'],
  ['verified', 'Verified'],
  ['sample', 'Sample, not a real doctor'],
]

/** `specialties` fills the menu: a list of { slug, name }. */
export const doctorType = (specialties) => ({
  type: 'admin/doctors',
  title: 'Doctors',
  singular: 'doctor',
  empty: 'No doctors found.',
  note: 'Mark an entry as verified only after you have checked it. Every user can see the directory.',
  name: (doctor) => doctor.name,
  summary: (doctor) => [
    `${doctor.specialty_name}, ${doctor.facility}, ${doctor.city}`,
    doctor.address,
    doctor.contact_information,
    STATUSES.find(([value]) => value === doctor.verification_status)[1],
  ],
  fields: [
    { name: 'name', label: 'Name', required: true, maxLength: 200 },
    {
      name: 'specialty',
      label: 'Specialty',
      as: 'select',
      required: true,
      options: [['', 'Choose a specialty'], ...specialties.map(({ slug, name }) => [slug, name])],
    },
    { name: 'facility', label: 'Hospital or clinic', required: true, maxLength: 200 },
    { name: 'city', label: 'City', required: true, maxLength: 100 },
    { name: 'address', label: 'Address', maxLength: 300 },
    { name: 'contact_information', label: 'Contact', maxLength: 300 },
    { name: 'verification_status', label: 'Status', as: 'select', options: STATUSES },
  ],
})
