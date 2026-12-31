import {getAuth} from 'firebase-admin/auth';
import {defineSecret} from 'firebase-functions/params';
import {onRequest} from 'firebase-functions/v2/https';
import {createClient} from '@supabase/supabase-js';

import {Config,dispatch} from './orchestrator';
import {siteRequest} from './site';
import {Rejected} from './contracts';


import type {Request} from 'firebase-functions/v2/https';
import type {ServerResponse} from 'node:http';

const signed=defineSecret('SUPABASE_JWT_SECRET');
const siteUrl=defineSecret('SUPABASE_URL');

export function clients(secret:string,enabled:(id:string)=>boolean,service:string,anon:string,
  transport:typeof fetch=fetch):Config['db'] {
  return (metrics,signal)=>{
    const counted:typeof fetch=async(input,init)=>{
      const url=new URL(String(input));
      const method=init?.method ?? 'GET';
      if (url.origin!=='http://127.0.0.1:54321' || !url.pathname.startsWith('/rest/v1/') ||
        !(method==='GET' || (method==='POST' && url.pathname==='/rest/v1/rpc/get_enabled_features_for_schema')))
        throw Error('Blocked');
      metrics.reads++;
      return transport(input,{...init,redirect:'error',signal:init?.signal ? AbortSignal.any([init.signal,signal]) : signal});
    };
    const auth={persistSession:false,autoRefreshToken:false,detectSessionInUrl:false};
    const url='http://127.0.0.1:54321';
    return {secret,enabled,verifyFirebase:t=>getAuth().verifyIdToken(t,true),
      publicDb:createClient(url,service,{auth,global:{fetch:counted}}),
      userDb:(schema,token)=>createClient(url,anon,{auth,db:{schema},
        global:{fetch:counted,headers:{Authorization:'Bearer '+token}}})};
  };
}

export async function handle(cfg:Config,req:Request,res:ServerResponse) {
  res.setHeader('Cache-Control','no-store');
  if (req.method!=='POST' || !req.is('application/json') || Number(req.headers['content-length'])>16384) {
    res.writeHead(400).end();return;
  }
  const cancel=new AbortController();
  res.on('close',()=>cancel.abort());
  const stream=req.headers.accept==='application/x-ndjson';
  const progress=(stage:string)=>{
    if(stream&&!res.destroyed){
      if(!res.headersSent)res.writeHead(200,{'Content-Type':'application/x-ndjson'});
      res.write(JSON.stringify({stage})+'\n');
    }
  };
  const result=await dispatch(cfg,req.headers.authorization??'',req.body,cancel.signal,progress);
  if(res.headersSent){if(!res.destroyed)res.end(JSON.stringify(result)+'\n');return;}
  if (!res.destroyed) res.writeHead(result.status,{'Content-Type':'application/json'}).end(JSON.stringify(result.body));
}

// Demo clients are used by the loopback test harness only.
export const bereshitAssistant=onRequest({
  region:'us-central1',timeoutSeconds:30,cors:false,maxInstances:1,concurrency:2,minInstances:0,
  secrets:[signed,siteUrl],
},async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  if(process.env.GCLOUD_PROJECT!=='bereshit-ac5d8'||process.env.FUNCTIONS_EMULATOR||
      process.env.FIREBASE_AUTH_EMULATOR_HOST||process.env.FIRESTORE_EMULATOR_HOST){
    res.status(404).end();return;
  }
  if(req.method!=='POST'||!req.is('application/json')||req.rawBody.length>16384||Object.keys(req.query).length){
    res.status(400).end();return;
  }
  const controller=new AbortController();
  res.once('close',()=>controller.abort());
  try{
    const result=await siteRequest({secret:signed.value(),url:siteUrl.value(),anon:req.get('X-Site-Anon')??''},
      req.headers.authorization??'',req.body,controller.signal);
    if(!res.destroyed)res.status(result.status).json(result.body);
  }catch(e){
    if(!res.destroyed&&!res.headersSent)res.status(e instanceof Rejected?e.status:503).end();
  }
});
