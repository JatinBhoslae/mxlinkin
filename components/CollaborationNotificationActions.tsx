'use client'
import {useEffect,useState} from 'react'
// QA: resolve live invitation status and accept/decline as the authenticated recipient.
export function CollaborationNotificationActions({postId,userId,onHandled}:{postId:string;userId:string;onHandled:()=>void}) {
 const [status,setStatus]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false)
 useEffect(()=>{const c=new AbortController();fetch(`/api/posts/collaborations?postId=${encodeURIComponent(postId)}`,{cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(!c.signal.aborted)setStatus(d.status||'UNAVAILABLE')}).catch(()=>{if(!c.signal.aborted)setError('Could not load invitation.')});return()=>c.abort()},[postId]);
 async function change(status:string){setBusy(true);setError('');try{const r=await fetch('/api/posts/collaborations',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({postId,userId,status})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to respond');setStatus(status);onHandled()}catch(e){setError(e instanceof Error?e.message:'Unable to respond')}finally{setBusy(false)}}
 return <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">{status==='PENDING'?<><button disabled={busy} className="border border-blue-700 rounded-full px-3 py-1 text-blue-700" onClick={()=>void change('ACCEPTED')}>Accept</button><button disabled={busy} className="border rounded-full px-3 py-1" onClick={()=>void change('DECLINED')}>Decline</button></>:<span>{status==='ACCEPTED'?'Accepted':status==='DECLINED'?'Declined':status?'Invitation unavailable':'Loading invitation…'}</span>}{error&&<span role="alert" className="text-red-700">{error}</span>}</div>
}
