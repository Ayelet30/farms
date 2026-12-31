const {database}=require('./database.cjs');
const {ids,childId,requireFn}=require('./fixtures.cjs');
const express=requireFn('express');
const {randomBytes}=require('node:crypto');
const path=require('node:path');
const {handle}=requireFn('./lib/assistant/endpoint');
process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9197';
const projectId='demo-bereshit-ai';
requireFn('firebase-admin/app').initializeApp({projectId});
const auth=requireFn('firebase-admin/auth').getAuth();
const port=process.argv.includes('--stage-d-local')?(process.argv.includes('--live-stdin')?4288:4289):4286;
const origin='http://127.0.0.1:'+port;
async function main(){
const live=process.argv.includes('--live-stdin');
let key;
if(live){
  if(process.env.ASSISTANT_PROVIDER!=='openai'||!process.argv.includes('--enable-demo')||process.stdin.isTTY)
    throw Error('Invalid launch');
  key='';
  for await(const buf of process.stdin){
    key+=buf.toString('utf8');
    buf.fill(0);
    if(key.length>1030)throw Error('Invalid input');
  }
  key=key.replace(/^\uFEFF/,'').trim();
  if(!/^sk-[A-Za-z0-9_-]{17,1021}$/.test(key))throw Error('Invalid input');
}
const provider=requireFn('./lib/assistant/provider').localProvider(process.env,()=>live?key:process.env.OPENAI_API_KEY);
key=undefined;
const paid=provider.mode==='openai';
if(paid){
  const authReady=await fetch('http://127.0.0.1:9197/',{redirect:'error',signal:AbortSignal.timeout(3500)});
  if(!authReady.ok)throw Error('Auth unavailable');
  const test=require('node:net').createServer();
  await new Promise((resolve,reject)=>{
    test.once('error',reject);
    test.listen(port,'127.0.0.1',()=>test.close(resolve));
  });
}
let connection;
const {cfg,issue,close}=await database(null,process.argv.includes('--enable-demo')?ids:[]);
cfg.provider=provider;
if(paid){
  try{
    cfg.price=requireFn('./lib/assistant/budget').pilotPrice;
    connection=await require('./connection.cjs').checkConnection(provider);
    console.log('OpenAI OK',JSON.stringify(connection));
  }catch(e){
    console.error(require('./connection.cjs').connectionDiagnostic(e));
    await close();
    process.exitCode=1;
    return;
  }
}
const samples=[];
cfg.record=event=>{
 if(!event.conversation)return;
 samples.push({thread:event.conversation,group:event.category,complexity:event.complexity,ms:event.ms,
  input:event.input,cached:event.cached??null,output:event.output,calls:event.calls,tools:event.tools,usd:event.usd});
 if(samples.length>600)samples.shift();
 const totals=require('./metrics.cjs').report(samples);
 const {estimatedUsd,unpriced}=totals.conversations.find(s=>s.id===event.conversation);
 console.log(JSON.stringify({...event,conversationEstimatedUsd:estimatedUsd,unpriced,
   categoryEstimatedUsd:totals.categories[event.category].estimatedUsd,medianMs:totals.all.medianMs,p95Ms:totals.all.p95Ms,
   simpleMeanUsd:totals.complexity.simple?.meanEstimatedUsd??null,complexMeanUsd:totals.complexity.complex?.meanEstimatedUsd??null}));
};
const app=express();
app.use((req,res,next)=>{
  res.set('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'");
  res.set('Cache-Control','no-store');
  if(req.headers.host!=='127.0.0.1:'+port||(req.method==='POST'&&req.headers.origin!==origin))return res.sendStatus(403);
  next();
});
app.get('/assistant-status',(_req,res)=>res.json({provider:provider.mode,connection,stage:'D'}));
app.use(express.json({limit:'16kb'}));
app.post('/assistant', (req,res)=>handle(cfg,req,res).catch(()=>res.sendStatus(503)));
app.post('/fixture',async(req,res)=>{
  try {
    const {farm,role}=req.body;
    if(![0,1].includes(farm)||!['secretary','admin','manager'].includes(role))return res.sendStatus(400);
    const email='office@demo.invalid',password=randomBytes(24).toString('hex');
    try {await auth.createUser({uid:'office',email,password});}
    catch (e) {if(e.code!=='auth/uid-already-exists' && e.code!=='auth/email-already-exists')throw e;
      await auth.updateUser('office',{password});}
    const result=await fetch('http://127.0.0.1:9197/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
    const {idToken}=await result.json();
    if(!idToken)throw Error();
    res.json({idToken,tenantToken:issue(farm,role),childId});
  } catch {res.sendStatus(503);}
});
app.use(express.static(path.resolve(port!==4286?'dist/assistant-d/browser':'dist/assistant-demo/browser'),{cacheControl:false}));
app.use((error,req,res,next)=>res.sendStatus(400));
const server=app.listen(port,'127.0.0.1',()=>console.log(origin));
server.once('error',async()=>{await close();console.error('Demo port unavailable.');process.exitCode=1;});
const stop=async()=>{server.close();await close();process.exit(0);};
process.once('SIGINT',stop);
process.once('SIGTERM',stop);
if(process.argv.includes('--managed'))process.stdin.once('data',stop);
}
main().catch(()=>{console.error('Local assistant failed to start. Check database tools and provider settings.');process.exitCode=1;});
