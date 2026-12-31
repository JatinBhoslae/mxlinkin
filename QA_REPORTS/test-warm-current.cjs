
const fs=require('fs')
const routes=[['/api/resume/generated',401],['/api/resume/profile-preview',401],['/api/recordings',401],['/api/feed',401],['/api/search/people',200],['/api/posts',200]]
Promise.all(routes.map(async ([path,expected],i)=>{
 const base={id:'CUR-API-WARM-'+(i+1),module:'API',feature:'GET '+path+' without session',expected:'HTTP '+expected}
 try{
  const r=await fetch('http://localhost:3099'+path,{redirect:'manual',signal:AbortSignal.timeout(65000)})
  await r.body?.cancel()
  return {...base,actual:'HTTP '+r.status,status:r.status===expected?'PASS':'FAIL',severity:r.status===expected?'':'Medium'}
 }catch(e){return {...base,actual:e.name,status:'BLOCKED'}}
})).then(rows=>fs.writeFileSync('QA_REPORTS/evidence/api-warm-current.json',JSON.stringify(rows,null,2)))

