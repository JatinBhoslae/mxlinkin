import { redirect } from 'next/navigation'
import { auth } from '@/lib/api-auth'
import { Broadcast } from '../../Broadcast'

export default async function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await auth()
  if (!session?.user?.id) {
    const callback = encodeURIComponent('/streams/watch/' + encodeURIComponent(id))
    redirect('/auth/signin?callbackUrl=' + callback)
  }
  return <Broadcast id={id} />
}
