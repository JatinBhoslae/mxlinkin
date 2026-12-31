import { redirect } from 'next/navigation'

export default function CopyrightPage() {
  redirect('/settings/privacy')
}
