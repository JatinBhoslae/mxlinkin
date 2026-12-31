// QA remediation: viewer-specific privacy checks.
import { prisma } from '@/lib/db'
// QA: evaluate the target user's stored privacy preferences for a viewer, not the viewer's preferences.
export async function viewerPrivacy(targetId: string, viewerId?: string | null) {
  const own = targetId === viewerId
  const [settings, connection] = await Promise.all([prisma.privacySettings.findUnique({where:{userId:targetId}}), !own && viewerId ? prisma.connection.findFirst({where:{status:'ACCEPTED',OR:[{fromUserId:viewerId,toUserId:targetId},{fromUserId:targetId,toUserId:viewerId}]},select:{id:true}}) : Promise.resolve(null)])
  const extra = (settings?.extraPreferences || {}) as Record<string,unknown>
  const connected = Boolean(connection)
  const allows = (mode: unknown) => own || mode === undefined || mode === null || mode === 'public' || ((mode === 'connections' || mode === 'network') && connected)
  return { own, connected, settings, extra, allows, canView: allows(settings?.profileVisibility), canMessage: own || connected || settings?.allowMessagesFromAnyone !== false }
}
