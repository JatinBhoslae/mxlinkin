
import verifyTestDatabase from '../scripts/jest-database-setup.mjs'
import { PrismaClient } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
await verifyTestDatabase()
const db=new PrismaClient()
const onlyQa='http://localhost:3099'
const identifier='qa-'+randomUUID()+'@example.invalid'
const checks=[]
try{
 const a=await fetch(onlyQa+'/api/auth/signup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Synthetic Registration QA',email:identifier,password:randomUUID()}),signal:AbortSignal.timeout(85000)})
 const body=await a.json()
 const user=await db.user.findUnique({where:{email:identifier},select:{id:true,profile:{select:{id:true}}}})
 const tokenCount=await db.verificationToken.count({where:{identifier:'email-verify:'+identifier}})
 const ok=a.status===201&&Boolean(user?.profile)&&tokenCount===1&&body.verificationEmailSent===false
 checks.push({status:ok?'PASS':'FAIL',http:a.status,profile:Boolean(user?.profile),verificationRecords:tokenCount,emailSent:body.verificationEmailSent===true})
} catch(error){checks.push({status:'BLOCKED',type:error.name})}
finally{
 await db.$disconnect()
 writeFileSync('QA_REPORTS/evidence/signup-fix.json',JSON.stringify(checks,null,2))
 console.log(checks)
}

