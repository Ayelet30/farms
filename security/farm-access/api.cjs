const {farms,id,fixture}=require('./fixture.cjs');
const {Client}=require('pg');
const {exposed,search}=require('./exposure.cjs');
const {checkProvisioning}=require('./provisioning-test.cjs');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {spawn,execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const sql=n=>fs.readFileSync(path.join(__dirname,n+'.sql'),'utf8');
const catalog=process.argv.includes('--catalog')?JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,'')).extra:null;
if(process.argv.includes('--catalog'))assert(catalog?.length,'Catalog required');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'farm-guard-test-'));
const bin=process.env.FG_BIN, pgr=process.env.FG_REST;
const port=49000+crypto.randomInt(4000),httpPort=port+4001;
const password=crypto.randomBytes(30).toString('hex'),secret=crypto.randomBytes(36).toString('hex');
const env={SystemRoot:process.env.SystemRoot,TEMP:root,TMP:root,PATH:bin+path.delimiter+process.env.PATH};
const db=new Client({host:'127.0.0.1',port,user:'postgres',database:'postgres',password,ssl:false});
const run=(prog,...args)=>execFileSync(path.join(bin,prog),args,{env,windowsHide:true,cwd:root,timeout:prog==='initdb'?420000:180000,stdio:'ignore'});
let api,started=false,checks=0;
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function token(role,i,user){
 const data=encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:user,tenant_id:id(i),role_in_tenant:role,
 role:role==='service_role'?role:'authenticated',exp:Math.floor(Date.now()/1000)+600});
 return data+'.'+crypto.createHmac('sha256',secret).update(data).digest('base64url');
}
async function test(i,role,resource,want,user='a',body,claim=i,method=body?'POST':'GET'){
 const headers={Accept:'application/json','Accept-Profile':farms[i]??'public','Content-Profile':farms[i]??'public','Content-Type':'application/json',Prefer:'return=representation'};
 if(role!=='anon')headers.Authorization='Bearer '+token(role,claim,user);
 const resp=await fetch('http://127.0.0.1:'+httpPort+'/'+resource,{headers,method,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(7000)});
 const data=await resp.json().catch(()=>null);
 const info=[i,role,resource,resp.status,JSON.stringify(data)?.slice(0,260)].join(' ');
 if(want==='deny')assert.ok([401,403].includes(resp.status),info);
 else if(want==='private')assert.ok([401,403,404].includes(resp.status),info);
 else {assert.ok(resp.ok,info);assert.deepEqual(typeof want==='number'?data.length:data,want,info)}
 checks++;
}
async function main(){
 fs.writeFileSync(path.join(root,'pass'),password+'\n');
 run('initdb','-D','data','-U','postgres','-A','scram-sha-256','--pwfile=pass','--no-locale','-E','UTF8','--no-sync');
 run('pg_ctl','-D','data','-l','pg.log','-o','-h 127.0.0.1 -p '+port,'-w','start'); started=true;
 await db.connect();
 await db.query(fixture+"alter role authenticator password '"+password+"';");
 if(catalog)await require('./catalog-replay.cjs').applyGrants(db,catalog);
 const snapshot=async()=>(await db.query(`select n.nspname,c.relname,c.relrowsecurity,c.reloptions,
 (select jsonb_agg(to_jsonb(z) order by to_jsonb(z)::text) from aclexplode(c.relacl) z) acl,
 case when relkind='v' then pg_get_viewdef(c.oid) end def,
 (select jsonb_agg(to_jsonb(p) order by p.policyname) from pg_policies p where p.tablename=c.relname and p.schemaname=n.nspname) pol
 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname=any($1) and relkind in ('r','v') order by 1,2`,[['public',...farms]])).rows;
 await db.query(fs.readFileSync(path.join(__dirname,'../../sql/control-center.sql'),'utf8'));
 await checkProvisioning(s=>db.query(s),s=>db.query(s),sql('provisioning-before'));
 if(catalog)await require('./catalog-replay.cjs').instructorAccess(db,catalog,token,false);
 const before=await snapshot();
 console.log('before',(await db.query(sql('before'))).rowCount);
 await db.query(sql('install')); await db.query(sql('install'));
 if(catalog)await require('./catalog-replay.cjs').instructorAccess(db,catalog,token,true);
 const after=(await db.query(sql('after'))).rows;
 assert.equal(after.length,151); assert.ok(after.every(x=>x.verified),after.filter(x=>!x.verified).map(x=>x.ns+'.'+x.nm).slice(0,12).join(','));
 console.log('double install + after',after.length);
 api=spawn(pgr,[],{env:{...env,PGRST_DB_URI:'postgres://authenticator:'+password+'@127.0.0.1:'+port+'/postgres',
 PGRST_DB_ANON_ROLE:'anon',PGRST_DB_SCHEMAS:exposed.join(','),PGRST_DB_EXTRA_SEARCH_PATH:search.join(','),PGRST_SERVER_HOST:'127.0.0.1',PGRST_SERVER_PORT:String(httpPort),
 PGRST_JWT_SECRET:secret,PGRST_DB_CONFIG:'false',PGRST_LOG_LEVEL:'error'},cwd:root,windowsHide:true,stdio:['ignore','ignore','pipe']});
 api.stderr.on('data',buf=>console.error(buf.toString().replaceAll(password,'[redacted]').slice(0,250)));
 for(let t=0;t<350;t++){
  await new Promise(resolve=>setTimeout(resolve,100));
  if(await fetch('http://127.0.0.1:'+httpPort+'/').then(r=>r.ok).catch(()=>false))break;
 }
 if(catalog)await require('./catalog-replay.cjs').signup(db,httpPort,token,catalog);
 for(const profile of ['new_farm','future_farm','farm_guard_v1','extensions']){
  const resp=await fetch('http://127.0.0.1:'+httpPort+'/profile_probe',{headers:{'Accept-Profile':profile,Authorization:'Bearer '+token('secretary',0,'a')},signal:AbortSignal.timeout(7000)});
  assert.equal(resp.status,406,profile);
  assert.equal((await resp.json()).code,'PGRST106',profile); checks++;
 }
 await test(5,'anon','future_object','private');
 await test(5,'parent','future_object','private','a',null,0);
 await test(5,'anon','rpc/fixture_private','private','a',{});
 await test(5,'service_role','rpc/fixture_private',{ok:true},'a',{});
 for(const [i,farm] of farms.entries()){
  for(const x of after.filter(x=>x.ns===farm)) await test(i,'anon',x.nm,'private');
  await test(i,'parent','children?select=child_uuid',[{child_uuid:1}]);
  await test(i,'instructor','children?select=child_uuid',[{child_uuid:1}]);
  await test(i,'parent','children?child_uuid=eq.2',0);
  await test(i,'parent','rpc/list_students?select=child_uuid',[{child_uuid:1}]);
  await test(i,'anon','rpc/list_students','deny');
  await test(i,'secretary','children',2);
  await test(i,'admin','children',2,'boss');
  await test(i,'secretary','children',0,'inactive');
  await test(i,'secretary','children',0,'outsider');
  await test(i,'secretary','children',0,'a',null,(i+1)%5);
  await test(i,'parent','payments?select=amount',[{amount:100}]);
  await test(i,'instructor','payments',0);
  await test(i,'instructor','lessons_occurrences?select=child_id',[{child_id:1}]);
  await test(i,'parent','lessons_occurrences?child_id=eq.2',0);
  await test(i,'parent','children?child_uuid=eq.2',0,'a',{status:'Deleted'},i,'PATCH');
  await test(i,'parent','children?child_uuid=eq.1','deny','a',{parent_uid:'b'},i,'PATCH');
  await test(i,'anon','children','deny','a',{child_uuid:3});
  await test(i,'instructor','rpc/payroll_month_data','private','a',{p_month:'2026-01-01'});
  if(i===4)continue;
  const adjustments='charge_items?select=source_id,amount_agorot&child_id=eq.1&item_code=eq.prior_month_lesson_credit';
  for(const role of ['parent','instructor']) await test(i,role,adjustments,0);
  for(const user of ['inactive','outsider']) await test(i,'secretary',adjustments,0,user);
  await test(i,'secretary',adjustments,0,'a',null,(i+1)%5);
  for(const role of ['secretary','service_role']) await test(i,role,adjustments,[{source_id:11,amount_agorot:-4500}]);
  await test(i,'admin',adjustments,1,'boss');
  await test(i,'parent','charge_items','deny','a',{child_id:1,amount_agorot:-1});
  await test(i,'instructor','charge_items','deny','a',{child_id:1,amount_agorot:-1});
  await test(i,'parent','rpc/my_completed_intakes',[],'a',{});
  await test(i,'instructor','rpc/my_completed_intakes',[1],'a',{});
  await test(i,'instructor','rpc/my_instructor_intakes',[],'a',{},(i+1)%5);
  await test(i,'parent','rpc/get_farm_management_dashboard','deny','a',{p_year:2026});
  await test(i,'secretary','rpc/get_farm_management_dashboard',{},'a',{p_year:2026});
  const payload={p_uid:'a',p_role:'instructor',p_tenant:id(i),p_month:'2026-01-01',p_section:'payAccess'};
  await test(i,'service_role','rpc/control_center_activity',{allowed:true,teacher:'I'},'a',payload);
  await test(i,'service_role','rpc/control_center_activity',{allowed:true,teacher:null},'a',{...payload,p_role:'secretary'});
  await test(i,'instructor','rpc/control_center_activity','private','a',{...payload,p_uid:'b'});
  await test(i,'service_role','rpc/control_center_activity','deny','a',{...payload,p_tenant:id((i+1)%5)});
  await test(i,'parent','children?child_uuid=eq.1',1,'a',{status:'Pending Deletion Approval'},i,'PATCH');
  await test(i,'parent','children?child_uuid=eq.1',1,'a',{status:'Active'},i,'PATCH');
  await test(i,'parent','v_parent_charges?select=amount,office_note',[{amount:100,office_note:null}]);
  await test(i,'instructor','lessons_schedule_view?select=child_id,office_note',[{child_id:1,office_note:null}]);
  await test(i,'parent','instructors',0);
  await test(i,'parent','booking_instructors_v1',2);
  await test(i,'anon','booking_instructors_v1','private');
  await test(i,'service_role','booking_instructors_v1',2);
  await test(i,'parent','booking_instructors_v1',0,'a',null,(i+1)%5);
  await test(i,'parent','lesson_claims',0);
  await test(i,'manager','lesson_claims',1,'m');
  await test(i,'service_role','children',2);
  await test(i,'service_role','lessons_occurrences',2);
  await test(i,'instructor','instructors?id_number=eq.I','deny','a',{id_number:'J'},i,'PATCH');
  const row={lesson_id:1,child_id:1,occur_date:'2026-01-01',marked_by_role:'instructor',marked_by_id:'a'};
  await test(i,'instructor','lesson_attendance',1,'a',row);
  await test(i,'instructor','lesson_attendance','deny','a',{...row,lesson_id:2,child_id:2});
  await test(i,'instructor','lesson_notes_simple',1,'a',{lesson_id:1,child_id:1,occur_date:row.occur_date,note:'synthetic'});
  await test(i,'parent','secretarial_requests','deny','a',{requested_by_uid:'b',requested_by_role:'parent',status:'PENDING'});
  await test(i,'parent','secretarial_requests',1,'a',{requested_by_uid:'a',requested_by_role:'parent',status:'PENDING',child_id:1});
  await test(i,'instructor','lessons_with_children?select=child_id,child',[{child_id:1,child:null}]);
  await test(i,'parent','v_secretarial_requests',1);
  await test(i,'instructor','v_secretarial_requests',0);
  await test(i,'parent','v_secretary_payments',0);
  await test(i,'parent','secretarial_requests','deny','a',{status:'APPROVED'},i,'PATCH');
 }
 if(catalog){
  for(let i=0;i<4;i++){
   await test(i,'parent','secretarial_requests?requested_by_uid=eq.PUBLIC',0);
   await test(i,'secretary','secretarial_requests?requested_by_uid=eq.PUBLIC',2);
   await test(i,'anon','secretarial_requests','deny','a',{request_type:'PARENT_SIGNUP',status:'PENDING',requested_by_uid:'PUBLIC',requested_by_role:'parent'});
   for(const kind of ['SINGLE_LESSON','MAKEUP_LESSON','NEW_SERIES','FILL_IN']){
    const request={request_type:kind,status:'PENDING',requested_by_uid:'a',requested_by_role:'parent',child_id:1,instructor_id:'I',payload:{}};
    await test(i,'parent','secretarial_requests',1,'a',request);
    await test(i,'parent','secretarial_requests','deny','a',{...request,child_id:2});
    await test(i,'parent','secretarial_requests','deny','a',request,(i+1)%4);
    await test(i,'instructor','secretarial_requests','deny','a',request);
   }
  }
 }
 await test(5,'anon','tenant_users','deny','a',{tenant_id:id(0),uid:'a',role_in_tenant:'admin',is_active:true},0);
 await test(5,'parent','tenant_users','deny','a',{tenant_id:id(0),uid:'a',role_in_tenant:'admin',is_active:true},0);
 await test(5,'parent','tenant_users?uid=eq.b',0,'a',null,0);
 await test(5,'parent','lessons_with_children',0,'a',null,0);
 await test(5,'anon','lessons_with_children','private');
 console.log('PostgREST checks',checks);
 api.kill();
 await db.query(sql('rollback'));
 assert.deepEqual(await snapshot(),before);
 console.log('exact rollback OK');
}
main().catch(e=>{console.error(e.message,e.where||'',e.position||'',e.stderr?.toString().slice(0,620)||'',checks);process.exitCode=1}).finally(async()=>{
 if(api && api.pid && api.exitCode===null && api.signalCode===null) {
   await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(new Error('PostgREST shutdown timeout')),30000);
     api.once('exit',()=>{clearTimeout(timer);resolve();});
     if(!api.killed)api.kill();
   });
 }
 await db.end().catch(()=>{});
 if(started)run('pg_ctl','-D','data','-m','fast','-w','stop');
 if(!fs.existsSync(path.join(root,'data','postmaster.pid'))&&path.dirname(root)===path.resolve(os.tmpdir())&&/^farm-guard-test-[a-zA-Z0-9]+$/.test(path.basename(root)))
 fs.rmSync(root,{recursive:true,maxRetries:20,retryDelay:180});
});
