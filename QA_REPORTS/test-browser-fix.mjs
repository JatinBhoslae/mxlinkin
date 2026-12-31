
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const origin='http://localhost:3069'
const results=[]
const record=()=>writeFileSync('QA_REPORTS/evidence/browser-fix.json',JSON.stringify(results,null,2))
const browser=await chromium.launch({channel:'msedge'})
try{
 for(const width of [375,768,1024,1440]){
  const context=await browser.newContext({viewport:{width,height:900}})
  await context.route('**/*',route=>{
   const request=route.request()
   return new URL(request.url()).origin===origin&&['GET','HEAD'].includes(request.method())?route.continue():route.abort()
  })
  const page=await context.newPage()
  for(const [path,expected] of [['/auth/signin','signin-heading'],['/feed','feed-signin-link'],['/admin','signin-redirect']]){
   try{
    await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:55000})
    if(expected==='signin-heading')await page.getByRole('heading',{name:'Sign in',exact:true}).waitFor({timeout:15000})
    if(expected==='feed-signin-link')await page.getByRole('link',{name:'Sign in to see your feed'}).waitFor({timeout:15000})
    if(expected==='signin-redirect')await page.waitForURL('**/auth/signin**',{timeout:15000})
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
    results.push({width,path,status:overflow<=2?'PASS':'FAIL',overflow})
   }catch(e){results.push({width,path,status:'BLOCKED',actual:e.name})}
   record()
  }
  await context.close()
 }
}finally{await browser.close()}
console.log(results)

