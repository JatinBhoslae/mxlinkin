'use client'
// QA remediation: consent-based personal post collaboration.
import {useEffect,useState} from 'react'
import Link from 'next/link'
type Invite={postId:string;userId:string;status:string;post:{id:string;content:string;visibility:string;author?:{name:string|null}};user?:{name:string|null}}
// QA: invitation inbox and author management; attribution requires explicit acceptance.
export default function CollaborationsPage(){
 const [rows,setRows]=useState<{received:Invite[];sent:Invite[]}>({received:[],sent:[]});const [error,setError]=useState('');const [busy,setBusy]=useState(false)
 async function load(){try{const r=await fetch('/api/posts/collaborations',{cache:'no-store'});if(!r.ok)throw new Error('Sign in to view collaborations.');setRows(await r.json())}catch(e){setError(e instanceof Error?e.message:'Unable to load invitations')}}
 useEffect(()=>{void load()},[])
 async function change(row:Invite,status:string){setBusy(true);setError('');try{const r=await fetch('/api/posts/collaborations',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({postId:row.postId,userId:row.userId,status})});const d=await r.json();if(!r.ok)throw new Error(d.error);await load()}catch(e){setError(e instanceof Error?e.message:'Unable to update invitation')}finally{setBusy(false)}}
 return <main className="max-w-3xl mx-auto p-6"><Link className="text-blue-700" href="/feed">Back to Feed</Link><h1 className="text-2xl font-semibold my-4">Post collaborations</h1>{error&&<p role="alert" className="text-red-700">{error}</p>}{(['received','sent'] as const).map(kind=><section key={kind} className="bg-white rounded border p-4 my-4"><h2 className="font-semibold capitalize mb-3">{kind} invitations</h2>{!rows[kind].length&&<p>No invitations.</p>}{rows[kind].map(row=><div key={`${row.postId}-${row.userId}`} className="border-t py-3"><Link className="text-blue-700" href={`/feed/${row.postId}`}>{row.post.content.slice(0,150)}</Link><p>{kind==='received'?row.post.author?.name:row.user?.name} · {row.status}</p><div className="flex gap-3 mt-2">{kind==='received'&&row.status==='PENDING'&&<><button disabled={busy} onClick={()=>void change(row,'ACCEPTED')} className="text-blue-700">Accept</button><button disabled={busy} onClick={()=>void change(row,'DECLINED')} className="text-red-700">Decline</button></>}{['PENDING','ACCEPTED'].includes(row.status)&&<button disabled={busy} onClick={()=>void change(row,'WITHDRAWN')} className="text-red-700">{kind==='sent'?'Revoke':'Withdraw'}</button>}</div></div>)}</section>)}</main>
}
