import { Activity, Bell, FileText, HeartPulse, Pill, TriangleAlert } from 'lucide-react'

/** One outline icon for each record type, by its `type`. */
export const ICONS = {
  'health/history': HeartPulse,
  'health/allergies': TriangleAlert,
  'health/medications': Pill,
  'health/incidents': Activity,
  'health/reports': FileText,
  reminders: Bell,
}
