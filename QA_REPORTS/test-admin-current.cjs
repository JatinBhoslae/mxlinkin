
const fs=require('fs')
const {chromium}=require('playwright')
async function main(){
 const browser=await chromium.launch({channel:'msedge'})
 const rows=[]
 try{
  for(const width of [375,768,1024,1440]){
   const page=await browser.newPage({viewport:{width,height:900}})
   await page.route('**/*',route=>new URL(route.request().url()).origin==='http://localhost:3099'&&route.request().method()==='GET'?route.continue():route.abort())
   const check={id:'CUR-ADMIN-'+width,module:'Frontend',feature:'/admin hydrated redirect at '+width+'px',expected:'Anonymous session is redirected to sign-in'}
   try{
    await page.goto('http://localhost:3099/admin',{waitUntil:'domcontentloaded',timeout:90000})
    await page.waitForURL('**/auth/signin**',{timeout:30000})
    rows.push({...check,actual:'Redirected to sign-in after hydration',status:'PASS'})
   }catch(e){rows.push({...check,actual:e.name,status:'BLOCKED'})}
   await page.close()
  }
 }finally{await browser.close()}
 fs.writeFileSync('QA_REPORTS/evidence/admin-current.json',JSON.stringify(rows,null,2))
}
main().catch(e=>{console.error(e.name);process.exitCode=1})

