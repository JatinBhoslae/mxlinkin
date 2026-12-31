// QA remediation: post creation and collaborator consent.
import { redirect } from 'next/navigation'
// QA remediation (LegacyPost): post creation and collaborator consent.
export default async function LegacyPost({ params }: { params: Promise<{ postId: string }> }) { const { postId } = await params; redirect(`/feed/${encodeURIComponent(postId)}`) }
