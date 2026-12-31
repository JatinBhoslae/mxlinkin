import { redirect } from 'next/navigation'
export default async function LegacyPost({ params }: { params: Promise<{ postId: string }> }) { const { postId } = await params; redirect(`/feed/${encodeURIComponent(postId)}`) }
