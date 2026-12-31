import { AdminModerationPanel } from '@/components/admin-moderation-panel'

export const dynamic = 'force-dynamic'

export default function AdminModerationPage() {
  return (
    <div className="w-full py-8">
      <div className="max-w-[1128px] mx-auto px-6">
        <AdminModerationPanel />
      </div>
    </div>
  )
}
