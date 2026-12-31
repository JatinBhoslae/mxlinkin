import { redirect } from 'next/navigation'

export default function SafetyPage() {
  redirect('/settings/security')
}
