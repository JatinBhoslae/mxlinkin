
const fs=require('fs'),path=require('path'),cp=require('child_process')
const dst=fs.mkdtempSync(path.resolve('.runtime/qa-refresh-'))
for(const item of ['app','pages','components','contexts','hooks','lib','prisma','public','types','scripts','package.json','next.config.ts','tsconfig.json','auth.ts','proxy.ts','instrumentation.ts','postcss.config.mjs','next-env.d.ts']){
 if(fs.existsSync(item))fs.cpSync(item,path.join(dst,item),{recursive:true})
}
fs.symlinkSync(path.resolve('node_modules'),path.join(dst,'node_modules'),'junction')
const env={...process.env,AUTH_URL:'http://localhost:3099',AUTH_TRUST_HOST:'true',NEXT_FONT_GOOGLE_MOCKED_RESPONSES:path.resolve('QA_REPORTS/qa-fonts.cjs')}
console.log('Synthetic QA mirror',path.basename(dst))
const result=cp.spawnSync(process.execPath,[require.resolve('next/dist/bin/next'),'dev','--webpack','--hostname','127.0.0.1','--port','3099'],{env,cwd:dst,stdio:'inherit'})
process.exitCode=result.status??1

