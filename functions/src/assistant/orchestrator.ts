import {estimateUsd} from './budget';
import {randomUUID,createHmac} from 'node:crypto';
import {authorize,AccessOptions,canOpen} from './access';
import {check,exact,Rejected,uuid,validateContext,Usage} from './contracts';
import {classify,Topic} from './privacy';
import type {Provider} from './provider';
import {runTools} from './registry';
import {PilotState} from './sessions';

export type Metrics=Usage & {category:string;conversation:string;complexity:'simple'|'complex';ms:number;status:number;farm:string;actor:string;requestId:string;usd:number|null};
export interface Config {
  db:(usage:Usage,signal:AbortSignal)=>AccessOptions;
  provider:Provider;
  state:PilotState;
  record:(event:Metrics)=>void;
  price?:{input:number;cached?:number;output:number};
  timeout?:number;
}

export async function dispatch(cfg:Config,bearer:string,body:unknown,disconnect:AbortSignal,progress:(stage:string)=>void=()=>{}) {
  const requestId=randomUUID();
  const started=performance.now();
  const signal=AbortSignal.any([disconnect,AbortSignal.timeout(cfg.timeout??25000)]);
  const usage:Usage={calls:0,reads:0,input:0,output:0,tools:0};
  let actor='',farm='',conversation='',category='unclassified',status=500,completed:Topic|undefined;
  let session:ReturnType<PilotState['enter']>|undefined;
  const work=async()=>{
    check(exact(body,['tenantToken','question','conversationId','context']) &&
      typeof body.tenantToken==='string' && body.tenantToken.length<4096 &&
      typeof body.question==='string' && body.question.length<=1000 &&
      (body.conversationId===null || uuid(body.conversationId)),400);
    const {tenantToken,question,context,conversationId}=body;
    validateContext(context);
    const options=cfg.db(usage,signal);
    const access=await authorize(options,bearer,tenantToken,signal);
    const hash=(s:string)=>createHmac('sha256',options.secret).update('assistant:'+s).digest('hex').slice(0,24);
    farm=hash(access.tenantId);
    actor=hash(access.tenantId+':'+access.uid);
    check(canOpen(access.active,context.screen));
    if (!question && !conversationId) return {enabled:true,provider:cfg.provider.mode??'mock'};
    check(question.trim(),400);
    await access.validateEntity(context);
    signal.throwIfAborted();
    const scope=hash(JSON.stringify([access.uid,access.tenantId,access.role,context.screen,
      context.childId,context.parentUid,context.from,context.to,context.focus]));
    session=cfg.state.enter(scope,access.tenantId,access.uid,conversationId);
    progress('הגישה לחווה אומתה');
    const topic=classify(question,session.previous);
    conversation=hash(session.key);
    category=question.startsWith('@')?'navigation':topic;
    const completedPlan=await runTools(access,topic,context,cfg.provider,{
      requestId,conversationId:session.key,answer:'',dataAsOf:new Date().toISOString(),
      verifiedFacts:[],financialBreakdown:[],tables:[],sourceReferences:[],navigationLinks:[],
      warnings:[],missingInformation:[],suggestedQuestions:[],
    },usage,signal,question,session.memory,session.previous,progress);
    const result=completedPlan.result;
    const final=await access.finalize();
    check(canOpen(final,context.screen)&&result.navigationLinks.every(s=>canOpen(final,s))&&
      (!result.destination||canOpen(final,result.destination.screen)));
    if(result.navigationLinks.includes('billing')||['summary','explain'].includes(completedPlan.topic))check(final.has('billing'));
    signal.throwIfAborted();
    completed=completedPlan.topic;
    result.category=completed;
    result.dataAsOf=new Date().toISOString();
    return result;
  };
  try {
    signal.throwIfAborted();
    const result=await Promise.race([work(),new Promise<never>((_,reject)=>
      signal.addEventListener('abort',()=>reject(new Rejected(504)),{once:true}))]);
    status=200;
    return {status,body:result};
  } catch (err) {
    status=signal.aborted ? 504 : err instanceof Rejected ? err.status : 503;
    return {status,body:{requestId,error:'לא ניתן להשלים את הבקשה.'}};
  } finally {
    session?.finish(completed);
    const usd=cfg.price && usage.input+usage.output>0 ?
      estimateUsd(usage.input,usage.output,usage.cached,cfg.price) : null;
    cfg.record({...usage,category,conversation,complexity:usage.tools>1?'complex':'simple',status,actor,farm,requestId,usd,ms:Math.round(performance.now()-started)});
  }
}
