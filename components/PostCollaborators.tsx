'use client'
// QA remediation: consent-based coauthor attribution.
import {useEffect,useState} from 'react'
import Link from 'next/link'
// QA: render only accepted coauthor attribution on existing post cards.
export function PostCollaborators({postId}:{postId:string}) {
 const [users,setUsers]=useState<Array<{id:string;name:string|null}>>([])
 useEffect(()=>{const c=new AbortController();fetch(`/api/posts/${encodeURIComponent(postId)}/collaborators`,{signal:c.signal}).then(r=>r.ok?r.json():{users:[]}).then(d=>{if(!c.signal.aborted)setUsers(d.users||[])}).catch(()=>{});return()=>c.abort()},[postId])
 return users.length ? <p className="text-xs text-gray-600">With {users.map((u,i)=><span key={u.id}>{i?', ':''}<Link href={`/profile/${u.id}`} className="font-semibold text-blue-700">{u.name||'Member'}</Link></span>)}</p>:null
}
