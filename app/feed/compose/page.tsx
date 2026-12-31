'use client'
// QA remediation: post navigation, visibility or shared composer.
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { CreatePostModal } from '@/components/CreatePostModal'
import Link from 'next/link'
export const dynamic = 'force-dynamic'
// QA: all personal post entry points use the same media/draft-enabled composer.
export default function CreatePostPage() {
  const {data:session,status}=useSession(); const router=useRouter()
  if (status==='loading') return <p className="p-8">Loading…</p>
  if (!session?.user) return <Link className="p-8 block text-blue-700" href="/auth/signin">Sign in to create a post</Link>
  return <CreatePostModal isOpen onClose={()=>router.push('/feed')} userName={session.user.name} userImage={session.user.image} />
}
