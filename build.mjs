import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
let html=readFileSync('index.html','utf8')
if(process.env.CONTEXT!=='production'||process.env.BRANCH!=='main'){
  html=html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net[^"]+"><\/script>/,'')
    .replace(/window\.supabase\.createClient\([^)]*\)/,'null')
  if(/supabase\.co|sb_publishable_/.test(html)) throw Error('Unexpected cloud configuration')
}
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',html)
