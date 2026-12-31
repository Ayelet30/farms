// Isolated local rules and transactional checks. No project credentials or production requests.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),{spawn}=require('node:child_process');
const {initializeApp,deleteApp}=require('firebase/app');
require('firebase/firestore/lite').setLogLevel('silent');
const {getFirestore,connectFirestoreEmulator,doc,getDoc,getDocs,collection,setDoc,updateDoc,deleteDoc,writeBatch}=require('firebase/firestore/lite');
const {createRequire}=require('node:module');
const deps=createRequire(path.resolve('functions/package.json'));
const {Firestore}=deps('@google-cloud/firestore');
const projectId='demo-bereshit-pilot',host='127.0.0.1',port=crypto.randomInt(41500,43800);
const jar=path.resolve('tmp/assistant-tools/cloud-firestore-emulator-v1.22.0.jar');
const java=process.env.JAVA_HOME?path.join(process.env.JAVA_HOME,'bin','java.exe'):'java';
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(sha(jar),'9b6498b7f62714d67f48f59b3818883cd682dbcd46b9f59511de81c97bb5166c');
const root=path.resolve(process.argv[2]||'.');
assert.equal(JSON.parse(fs.readFileSync(path.join(root,'manifest.json'))).funded,false);
const {acquire,siteAllowance,allocated}=require(path.join(root,'functions/lib/assistant/site-control'));
assert.equal(allocated,false);
process.env.FIRESTORE_EMULATOR_HOST=host+':'+port;
const farm='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const server=spawn(java,['-Xmx384m','-jar',jar,'--host',host,'--port',String(port),'--project_id',projectId,'--rules',path.resolve('firestore.rules')],
 {windowsHide:true,stdio:['ignore','ignore','pipe'],env:{SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP}});
let errors='';
server.stderr.on('data',s=>errors=(errors+s).slice(-900));
const apps=[],stores=[];
async function run(){
 for(let i=0;;i++){
  if(i===160||server.exitCode!==null)throw Error('Emulator launch failed '+errors);
  const response=await fetch('http://'+host+':'+port+'/',{redirect:'error',signal:AbortSignal.timeout(1000)}).catch(()=>null);
  if(response)break;
  await new Promise(resolve=>setTimeout(resolve,250));
 }
 const connect=()=>{const db=new Firestore({projectId,host:host+':'+port,ssl:false});stores.push(db);return db};
 const a=connect(),b=connect();
 const flag={...require('../../docs/smart-ai-pilot/config.example.json'),testerUid:'tester',farmId:farm,
   accessVerified:true,modelEnabled:true,enabled:true,expiresMs:Date.now()+120000,tools:{searchSystemDocumentation:true}};
 const meter={...require('../../docs/smart-ai-pilot/meter.example.json'),funded:true};
 const cfg=a.doc('assistantPilot/config'),ledger=a.doc('assistantPilot/meter');
 await cfg.set(flag);await ledger.set(meter);
 const paths=['assistantPilot/config','assistantPilot/meter','assistantPilot/usage','assistantPilot/feedback',
  'assistantPilot/conversations','assistantPilot/meter/reservations/example','assistantPilot/config/tools/private'];
 let denied=0;
 async function deny(promise){
  await assert.rejects(promise,e=>e.code==='permission-denied');denied++;
 }
 for(const name of ['anonymous','regular','tester','otherFarm']){
  const app=initializeApp({projectId,apiKey:'synthetic'},name);apps.push(app);
  const db=getFirestore(app);
  connectFirestoreEmulator(db,host,port,name==='anonymous'?{}:{mockUserToken:{sub:name,role_in_tenant:'secretary',tenant_id:name==='otherFarm'?'other':farm}});
  const patch={testerUid:name,enabled:true,accessVerified:true,used:0,funded:true,tools:{getInstructorPayrollBreakdown:true}};
  await deny(getDocs(collection(db,'assistantPilot')));
  for(const key of paths){
   const ref=doc(db,key);
   await deny(getDoc(ref));await deny(setDoc(ref,patch));await deny(deleteDoc(ref));
   if(key===cfg.path||key===ledger.path)await deny(updateDoc(ref,patch));
  }
  const batch=writeBatch(db);
  batch.update(doc(db,cfg.path),{'tools.getParentBillingSummary':true});
  batch.update(doc(db,ledger.path),{used:0});
  await deny(batch.commit());
 }
 assert.deepEqual((await cfg.get()).data(),flag);assert.deepEqual((await ledger.get()).data(),meter);
 const enter=db=>acquire(db,'tester',farm);
 await assert.rejects(acquire(a,'regular',farm),e=>e.status===403);
 const race=await Promise.allSettled([enter(a),enter(b)]);
 assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
 assert.equal(race.find(x=>x.status==='rejected').reason.status,429);
 const first=race.find(x=>x.status==='fulfilled').value;
 await assert.rejects(first.reserve());await first.close();
 assert.equal((await ledger.get()).data().used,0);
 const second=await enter(b);await cfg.update({enabled:false});
 await assert.rejects(second.fresh());await assert.rejects(second.reserve());await second.close();
 await assert.rejects(enter(a));await cfg.update({enabled:true});
 const third=await enter(a);await assert.rejects(third.reserve());
 await ledger.update({used:100,held:100,until:Date.now()-1});
 const fourth=await enter(b);await assert.rejects(third.close());
 const after=(await ledger.get()).data();
 assert.ok(after.review===100&&after.used===after.review);
 await fourth.close();await ledger.update({used:siteAllowance});
 const last=await enter(a);await assert.rejects(last.reserve());await last.close();
 const report={projectId,emulator:'1.22.0',rulesSha256:sha('firestore.rules'),denied,clients:4,paths,
   concurrency:'one admitted',revocation:'blocked',uncertain:'retained',cap:'blocked',productionVerified:false};
 fs.writeFileSync('docs/smart-ai-pilot/firestore-local.json',JSON.stringify(report,null,2)+'\n');
 console.log('PASS',denied,'denied client requests, admin transaction checks passed');
}
run().catch(e=>{console.error(e.name,e.message.slice(0,700),e.stack?.split('\n')[1]);process.exitCode=1}).finally(async()=>{
 await Promise.allSettled([...apps.map(app=>deleteApp(app)),...stores.map(db=>db.terminate())]);
 server.kill();
});
