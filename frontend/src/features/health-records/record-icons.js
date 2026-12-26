import {
  Activity,
  Bell,
  BookOpen,
  FileText,
  HeartPulse,
  Pill,
  Stethoscope,
  Tags,
  TriangleAlert,
} from '../../components/common/icons.js'

/** One outline icon for each record type, by its `type`. */
export const ICONS = {
  'health/history': HeartPulse,
  'health/allergies': TriangleAlert,
  'health/medications': Pill,
  'health/incidents': Activity,
  'health/reports': FileText,
  reminders: Bell,
  'admin/doctors': Stethoscope,
  'admin/specialties': Tags,
  'admin/documents': BookOpen,
}
