// Read only. Keep Firebase CLI authentication entirely within its own API client.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),project='bereshit-ac5d8',site='sites/'+project;
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const doc=f=>JSON.parse(read('docs/smart-ai-pilot/'+f+'.json'));
async function login(lib){
 assert.equal(JSON.parse(read('.firebaserc')).projects.default,project);
 assert(!process.env.FIREBASE_TOKEN&&process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0');
 const cli=name=>require(path.join(lib,name));
 cli('logger').logger.silent=true;
 const auth=cli('auth'),opts={project,projectRoot:root,nonInteractive:true};
 const account=auth.getProjectDefaultAccount(root);
 assert(account?.user);
 auth.setActiveAccount(opts,account);
 assert(await cli('requireAuth').requireAuth(opts,true));
 const {Client}=cli('apiv2');
 return async(service,route,queryParams={})=>{
  assert(['firebasehosting','firebaserules','firestore','secretmanager','cloudfunctions'].includes(service));
  const client=new Client({urlPrefix:'https://'+service+'.googleapis.com',auth:true});
  const r=await client.get(route,{queryParams,redirect:'error',timeout:30000,skipLog:{resBody:true,queryParams:true}});
  return r.body;
 };
}
async function hosting(get,reference){
 const live=async()=> (await get('firebasehosting','/v1beta1/'+site+'/channels/live')).release;
 const release=await live(),version=release.version.name;
 assert(release.name&&/^sites\/bereshit-ac5d8\/versions\/[\w-]+$/.test(version));
 const files=new Map(),seen=new Set();
 let token='';
 do{
  assert(!seen.has(token)&&seen.size<50);seen.add(token);
  const page=await get('firebasehosting','/v1beta1/'+version+'/files',{pageSize:1000,...(token?{pageToken:token}:{})});
  for(const f of page.files){
   assert(typeof f.path==='string'&&typeof f.hash==='string'&&!files.has(f.path));
   files.set(f.path,f.hash);
  }
  token=page.nextPageToken;
 }while(token);
 const end=await live();assert(end.name===release.name&&end.version.name===version);
 const ref=reference??(fs.existsSync(path.join(root,'tmp/claims-reference.json'))?JSON.parse(read('tmp/claims-reference.json')):doc('reference')),local=Object.entries(ref.files),n=local.filter(([p,h])=>files.get(p)===h).length;
 const cache='.firebase/hosting.ZGlzdFxjaGF2YXQtYmVyZXNoaXRcYnJvd3Nlcg.cache';
 const stored=new Map(fs.existsSync(path.join(root,cache))?read(cache).trim().split(/\r?\n/).map(row=>{
  const [key,,hash]=row.split(',');return ['/'+key.replaceAll('\\','/'),hash];
 }):[]);
 const cached=[...files].filter(([p,h])=>stored.get(p)===h).length;
 const system=['/__/firebase/init.js','/__/firebase/init.json'].filter(p=>files.has(p)&&!(p in ref.files));
 const appCount=files.size-system.length;
 const config=release.version.config;
 const baseline=JSON.parse(require('node:child_process').execFileSync('git',['show','54fa711:firebase.json'],{cwd:root,encoding:'utf8'})).hosting;
 const routes=config?.rewrites??[];
 const routeMatches=Object.keys(config??{}).sort().join(',')==='headers,rewrites'&&routes.length===baseline.rewrites.length&&routes.every((r,i)=>{
   const b=baseline.rewrites[i];
   return r.glob===b.source&&(b.destination?r.path===b.destination:
     r.function===b.function||r.run?.serviceId===b.function?.toLowerCase()&&r.run?.region===(b.function==='loginBootstrap'?'europe-west1':'us-central1')&&!r.run.tag);
 });
 const headers=baseline.headers.map(h=>({glob:h.source,headers:Object.fromEntries(h.headers.map(x=>[x.key,x.value]))}));
 const headersMatch=require('node:util').isDeepStrictEqual(headers,config?.headers);
 return {HostingConfigKeys:Object.keys(config??{}).join(','),Routes:routes.length,RoutesMatch:routeMatches,HeadersMatch:headersMatch,
  RouteFormats:[...new Set(routes.map(r=>Object.keys(r).sort().join('/')))].join(','),
  AppFiles:appCount,ManagedFiles:system.length,CacheMatched:cached,ExtraPaths:[...files.keys()].filter(p=>!stored.has(p)).slice(0,6).join(','),
  LiveVersion:version,Released:release.releaseTime,LocalBase:ref.base,FilesMatched:n,LocalFiles:local.length,LiveFiles:files.size,
  AllFilesMatch:n>0&&n===local.length&&n===appCount};
}
async function rules(get){
 const live=()=>get('firebaserules','/v1/projects/'+project+'/releases/cloud.firestore');
 const r=await live(),name=r.rulesetName;
 assert(/^projects\/(bereshit-ac5d8|\d+)\/rulesets\/[\w-]+$/.test(name));
 const {source}=await get('firebaserules','/v1/'+name);
 assert.equal((await live()).rulesetName,name);
 const local=read('firestore.rules'),norm=v=>v.replace(/\r\n/g,'\n');
 const tested=crypto.createHash('sha256').update(local).digest('hex')===doc('firestore-local').rulesSha256;
 return {DefaultFirestoreRulesMatch:tested&&source.files.length===1&&norm(source.files[0].content)===norm(local),RulesUpdated:r.updateTime};
}
async function pilot(get){
 const result={};
 const endpoints={
  Config:['firestore','/v1/projects/'+project+'/databases/(default)/documents/assistantPilot/config'],
  Meter:['firestore','/v1/projects/'+project+'/databases/(default)/documents/assistantPilot/meter'],
  Function:['cloudfunctions','/v2/projects/'+project+'/locations/us-central1/functions/bereshitAssistant'],
  ...Object.fromEntries(['SUPABASE_URL','SUPABASE_JWT_SECRET','SUPABASE_ANON_KEY'].map(k=>[k,['secretmanager','/v1/projects/'+project+'/secrets/'+k+'/versions/latest']]))
 };
 for(const [k,[service,route]] of Object.entries(endpoints)){
  try{
   const data=await get(service,route);
   result[k]=service==='firestore'?'exists':data.state||'exists';
   if(k==='Config')result.ConfigEnabled=data.fields?.enabled?.booleanValue===true;
  }catch(e){result[k]=Number(e.status||e.context?.response?.statusCode||e.context?.response?.status)||'unknown'}
 }
 return result;
}
async function main(){
 const get=await login(process.argv[2]),scope=process.argv[3].toLowerCase(),out=[];
 for(const [key,check] of Object.entries({hosting,rules,pilot})){
  if(scope!=='all'&&scope!==key&&!(scope==='both'&&key!=='pilot'))continue;
  try{out.push(await check(get))}catch(e){
   const status=e.status||e.context?.response?.statusCode||e.context?.response?.status;
   out.push({Failed:key,HTTP:Number(status)||null,Code:/^[A-Z_]+$/.test(e.code)?e.code:'INVALID_RESPONSE'});process.exitCode=1;
  }
 }
 console.log(JSON.stringify(out));
}
module.exports={hosting,rules};
if(require.main===module)main().catch(()=>{console.error('Firebase CLI authentication or project check failed');process.exitCode=1});
