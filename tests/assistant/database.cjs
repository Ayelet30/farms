// Disposable loopback cluster. No use of PG*, Supabase URLs or live credentials.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn,execFileSync}=require('node:child_process');
const {fixtures,ids,requireFn}=require('./fixtures.cjs');
const {clients}=requireFn('./lib/assistant/endpoint');
const tmp=path.resolve(__dirname,'../../tmp');
const root=path.join(tmp,'assistant-tools');
const modules=path.join(root,'node_modules');
const bin=path.join(modules,'@embedded-postgres/windows-x64/native/bin');
const pgr=path.join(root,'postgrest.exe');
const {Client}=require(path.join(modules,'pg'));
async function database(verify,enabled=ids,inspect){
  const {secret,cfg,issue,requests,events}=fixtures(verify,enabled);
  const dir=fs.mkdtempSync(path.join(tmp,'bereshit-ai-'));
  const port=49000+crypto.randomInt(4000),httpPort=port+4001;
  const password=crypto.randomBytes(30).toString('hex');
  const env={SystemRoot:process.env.SystemRoot,TEMP:dir,TMP:dir,PATH:bin+path.delimiter+process.env.PATH};
  const run=(prog,...args)=>execFileSync(path.join(bin,prog+'.exe'),args,
    {env,windowsHide:true,cwd:dir,timeout:180000,stdio:'ignore'});
  let api,started=false,closed=false;
  const db=new Client({host:'127.0.0.1',port,user:'postgres',database:'postgres',password,ssl:false});
  const cleanup=()=>{
    if(closed)return;
    closed=true;
    api?.kill();
    if(started)run('pg_ctl','-D','data','-m','immediate','-w','stop');
    if(path.dirname(dir)===tmp&&path.basename(dir).startsWith('bereshit-ai-'))
      fs.rmSync(dir,{recursive:true,force:true,maxRetries:10});
  };
  process.once('exit',cleanup);
  async function close(){
    await db.end().catch(()=>{});
    if(api?.pid&&api.exitCode===null&&api.signalCode===null){
      const exited=new Promise(resolve=>api.once('exit',resolve));
      api.kill();
      await Promise.race([exited,new Promise(resolve=>setTimeout(resolve,2000).unref())]);
    }
    cleanup();process.off('exit',cleanup);
  }
  try{
    fs.writeFileSync(path.join(dir,'pass'),password+'\n');
    run('initdb','-D','data','-U','postgres','-A','scram-sha-256','--pwfile=pass','--no-locale','-E','UTF8','--no-sync');
    fs.unlinkSync(path.join(dir,'pass'));
    run('pg_ctl','-D','data','-l','pg.log','-o','-h 127.0.0.1 -p '+port,'-w','start');
    started=true;
    await db.connect();
    await db.query(`create role authenticator noinherit login password '${password}';
      create role authenticated; create role service_role; create role anon;
      grant authenticated,service_role,anon to authenticator;
      create table farms(id uuid,schema_name text);
      create table tenant_users(tenant_id uuid,uid text,role_in_tenant text,is_active boolean);
      grant select on farms,tenant_users to service_role;
      create function get_enabled_features_for_schema(p_schema_name text) returns table(feature_key text)
        language sql stable as $$select unnest(array['therapeutic_core','billing','claims','farm_operations_advanced','communications','invoices','independent_riders','rider_services'])$$;
      revoke all on function get_enabled_features_for_schema(text) from public;
      grant execute on function get_enabled_features_for_schema(text) to service_role;
      create function public.allowed(farm uuid) returns boolean language sql stable security definer
        set search_path=pg_catalog as $$
        with token as (select current_setting('request.jwt.claims',true)::jsonb j)
        select exists(select from public.tenant_users,token where tenant_id=farm and is_active and role_in_tenant='secretary'
        and j->>'role_in_tenant'=role_in_tenant and j->>'sub'=uid and j->>'tenant_id'=farm::text)$$;`);
    const seed=fs.readFileSync(path.join(__dirname,'synthetic.sql'),'utf8');
    for(const [i,id] of ids.entries()){
      await db.query(seed.replaceAll('@farm',id).replaceAll('@i',String(i)));
    }
    api=spawn(pgr,[],{env:{...env,PGRST_DB_URI:'postgres://authenticator:'+password+'@127.0.0.1:'+port+'/postgres',
      PGRST_DB_ANON_ROLE:'anon',PGRST_DB_SCHEMAS:'public,demo_0,demo_1',PGRST_SERVER_HOST:'127.0.0.1',
      PGRST_SERVER_PORT:String(httpPort),PGRST_JWT_SECRET:secret,PGRST_DB_CONFIG:'false',PGRST_LOG_LEVEL:'error'},
      cwd:dir,windowsHide:true,stdio:'ignore'});
    const base='http://127.0.0.1:'+httpPort;
    const service=requireFn('jsonwebtoken').sign({role:'service_role'},secret);
    for(let n=0;;n++){
      if(n===100||api.exitCode!==null)throw Error('Local API unavailable');
      const res=await fetch(base+'/farms',{redirect:'error',headers:{Authorization:'Bearer '+service}}).catch(()=>null);
      if(res?.ok&&(await res.json()).length===2)break;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    const factory=clients(secret,id=>enabled.includes(id),service,'local',async(input,init)=>{
      const url=new URL(input);
      if(verify&&inspect)inspect(url.pathname.split('/').pop(),url.searchParams);
      if(verify)requests.push({table:url.pathname.split('/').pop(),method:init.method});
      return fetch(base+url.pathname.slice('/rest/v1'.length)+url.search,init);
    });
    cfg.db=(...args)=>({...factory(...args),sensitiveRead:(id,uid)=>enabled.includes(id)&&uid==='office',...(verify?{verifyFirebase:verify}:{})});
    if(!verify)await db.end();
    return {cfg,issue,events,requests,close,...(verify?{db}:{})};
  }catch(e){await close();throw e;}
}
module.exports={database};
