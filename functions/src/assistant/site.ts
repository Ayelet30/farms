import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {getApps,initializeApp} from 'firebase-admin/app';
import {createClient} from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';
import {check,exact,Rejected,uuid,validateContext} from './contracts';
import type {Provider} from './provider';
import {PilotState} from './sessions';
import {Config,dispatch} from './orchestrator';
import {topics} from './privacy';
import {acquire,allowed,Ticket} from './site-control';

const state=new PilotState();
type Secrets={url:string;anon:string;secret:string};
const schema='bereshit_farm';

export function identity(uid:string,token:string,secret:string){
  const claims=jwt.verify(token,secret.trim(),{algorithms:['HS256']});
  check(typeof claims!=='string'&&claims.sub===uid&&claims.role==='authenticated'&&
    claims.role_in_tenant==='secretary'&&claims.exp&&uuid(claims.tenant_id));
  return claims.tenant_id;
}

// No service role. Only the signed-in user's JWT travels to PostgREST.
// Each permitted request has a fixed route, schema, projection and row ceiling.
export function siteClients(s:Secrets,ticket:Ticket,uid:string,token:string,send:typeof fetch=fetch):Config['db']{
  const origin=new URL(s.url);
  // The page already uses this public project key. Never accept a privileged
  // or foreign key from the client, even with a valid tenant session.
  try{
    check(s.anon.length>0&&s.anon.length<=4096);
    const key=jwt.verify(s.anon,s.secret.trim(),{algorithms:['HS256']});
    check(typeof key!=='string'&&key.role==='anon'&&key.exp&&key.ref===origin.hostname.split('.')[0]);
  }catch{throw new Rejected(403)}
  check(origin.protocol==='https:'&&/^[a-z0-9]+\.supabase\.co$/.test(origin.host)&&
    !origin.username&&!origin.password&&origin.pathname==='/'&&!origin.search&&!origin.hash,503);
  const permitted=(tool:Parameters<typeof allowed>[1])=>allowed(ticket.flag,tool);
  return (usage,signal)=>{
    const read:typeof fetch=async(input,init)=>{
      const url=new URL(String(input)),headers=new Headers(init?.headers);
      const path=url.pathname,profile=headers.get('accept-profile')??'public',p=url.searchParams;
      check(++usage.reads<=24,429);
      check(url.origin===origin.origin&&init?.method==='GET'&&!init.body&&headers.get('authorization')==='Bearer '+token);
      const farm='eq.'+ticket.flag.farmId;
      if(profile==='public'&&path==='/rest/v1/farms'){
        check(p.get('select')==='id,schema_name'&&(p.get('id')===farm||p.get('schema_name')==='eq.'+schema));
        p.set('limit','2');
      }else if(profile==='public'&&path==='/rest/v1/tenant_users'){
        check(p.get('select')==='role_in_tenant'&&p.get('uid')==='eq.'+uid&&p.get('tenant_id')===farm&&p.get('is_active')==='eq.true');
        p.set('role_in_tenant','eq.secretary');p.set('limit','2');
      }else if(profile==='public'&&path==='/rest/v1/rpc/get_enabled_features_for_schema'){
        check(p.get('p_schema_name')===schema);
        p.set('select','feature_key');p.set('limit','64');
      }else{
        throw new Rejected(403);
      }
      await ticket.fresh();
      signal.throwIfAborted();
      const r=await send(url.toString(),{...init,redirect:'error',signal:init.signal?AbortSignal.any([signal,init.signal]):signal});
      check(r.ok&&Number(r.headers.get('content-length')??0)<=65536,503);
      return r;
    };
    const client=<S extends string>(name:S)=>createClient(origin.origin,s.anon,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},db:{schema:name},
      global:{fetch:read,headers:{Authorization:'Bearer '+token}}
    });
    return {secret:s.secret,verifyFirebase:async()=>({uid}),enabled:id=>id===ticket.flag.farmId,
      pilot:{uid,permitted,fresh:ticket.fresh},publicDb:client('public'),
      userDb:(name,jwtToken)=>{check(name===schema&&jwtToken===token);return client(name)}};
  };
}
// The site has no provider transport, even if a remote flag changes.
export function siteProvider(ticket:Ticket):Provider{
  return {async plan(input,choices,_usage,signal){
    signal.throwIfAborted();
    check(topics.includes(input.topic)&&choices.length===1&&allowed(ticket.flag,choices[0]),422);
    return [{name:choices[0],arguments:'{}'}];
  }};
}

export async function siteRequest(s:Secrets,bearer:string,body:unknown,disconnect:AbortSignal){
  const signal=AbortSignal.any([disconnect,AbortSignal.timeout(20000)]);
  let probe=false;
  if(exact(body,['tenantToken','probe'])&&body.probe===true){
    probe=true;
    body={tenantToken:body.tenantToken,question:'',conversationId:null,
      context:{screen:'home',childId:null,parentUid:null,from:null,to:null}};
  }
  check(exact(body,['tenantToken','question','conversationId','context'])&&typeof body.tenantToken==='string'&&
    body.tenantToken.length<4096&&typeof body.question==='string'&&(probe||body.question.trim())&&body.question.length<=1000&&
    (body.conversationId===null||uuid(body.conversationId)),400);
  validateContext(body.context);
  const c=body.context;
  check(!c.childId&&!c.parentUid&&!c.focus&&(!c.from||!c.to||Date.parse(c.to)-Date.parse(c.from)<=366*86400000),400);
  check(/^Bearer [^\s]{1,8192}$/.test(bearer),401);
  if(!getApps().length)initializeApp();
  const token=body.tenantToken;
  let uid:string,farm:string;
  try{
    uid=(await getAuth().verifyIdToken(bearer.slice(7),true)).uid;
    farm=identity(uid,token,s.secret);
  }catch{throw new Rejected(403)}
  signal.throwIfAborted();
  const ticket=await acquire(getFirestore(),uid,farm);
  try{
    const provider=siteProvider(ticket);
    const result=await dispatch({db:siteClients(s,ticket,uid,token),provider,state,
      record:({status,calls,tools,reads,input,cached,output,usd,ms})=>console.info('assistant',{status,calls,tools,reads,input,cached,output,usd,ms})},
      bearer,body,signal);
    if(probe){
      check(result.status===200&&'enabled' in result.body&&result.body.enabled===true);
      return {status:200,body:{enabled:true,expiresMs:ticket.flag.expiresMs}};
    }
    if(result.status===200){
      check('financialBreakdown' in result.body&&result.body.financialBreakdown.length===0&&
        result.body.verifiedFacts.length===0&&!result.body.destination&&!result.body.actions?.length,502);
    }
    return result;
  }finally{
    await ticket.close();
    await ticket.fresh();
    signal.throwIfAborted();
  }
}
