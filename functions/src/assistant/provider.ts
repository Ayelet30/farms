import {pilotBudget,pilotModel,outputLimit} from './budget';
import OpenAI from 'openai';
import {setTimeout as wait} from 'node:timers/promises';
import {check, Rejected, Tool, Usage} from './contracts';
import {sanitizedInput,semanticInput} from './privacy';

export interface Provider {
  onLocal?:(topic:ReturnType<typeof sanitizedInput>['topic'],plan:Tool[])=>void;
  mode?:"mock"|"openai";
  plan(input:ReturnType<typeof sanitizedInput>, allowed:Tool[], usage:Usage, signal:AbortSignal):
    Promise<{name:string; arguments:string}[]>;
}

export const mockProvider:Provider = {
  mode:"mock",
  async plan(_input,allowed,usage,signal) {
    signal.throwIfAborted();
    usage.calls++;
    return allowed.map(name=>({name,arguments:'{}'}));
  },
};

const descriptions:Record<Tool,string> = {
  getReferralStatus:'Read referral document validity, recorded referral status and approval status.',
  getChildMakeupCandidates:'Check saved eligibility flags and booking candidates. No balance.',
  explainClaimFailure:'Actual health fund claim submission status and cause of failure, including missing evidence.',
  getInstructorPayrollBreakdown:'Actual instructor pay, projected earnings and calculation breakdown.',
  searchChildrenAndParents:'Find a person by name or resolve a family, without any billing query.',
  getChildLessonHistory:'Actual schedule, attendance, cancellations, moves and makeup occurrences.',
  getParentBillingSummary:'Amounts charged, credited, paid or due, by month.',
  explainParentCharge:'Reason for a charge, compare months, cancellations, credits and line items.',
  searchSystemDocumentation:'UI navigation and how-to instructions only. Cannot retrieve records or policy values.',
  getFarmSettings:'Current farm cancellation rules for staff, farm or parent cancellations, including deadlines and billing.',
};

// Never retain a provider message, headers, URL or arbitrary code in a diagnostic.
const limits=new Set(['insufficient_quota','credit_balance_exhausted','organization_spend_limit_exceeded',
  'project_spend_limit_exceeded','api_key_spend_limit_exceeded','organization_usage_limit_exceeded',
  'billing_hard_limit_reached','billing_not_active']);
const codes=new Set([...limits,'invalid_api_key','model_not_found','unsupported_country_region_territory',
  'missing_scopes','permission_denied','unsupported_parameter','unsupported_value','invalid_function_parameters',
  'invalid_request_error','rate_limit_exceeded','ip_not_authorized','invalid_model']);
const networkCodes=new Set(['EACCES','ENOTFOUND','EAI_AGAIN','ECONNRESET','ECONNREFUSED','ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT','UNABLE_TO_VERIFY_LEAF_SIGNATURE','SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY','CERT_HAS_EXPIRED','ERR_TLS_CERT_ALTNAME_INVALID']);
export class ProviderFailure extends Rejected {
  constructor(public diagnostic:string,public http=0){
    super(http===429||diagnostic==='local_budget'||diagnostic==='attempt_limit'?429:502);
  }
}
function classifyFailure(error:InstanceType<typeof OpenAI.APIError>){
  if(error instanceof OpenAI.APIConnectionTimeoutError)return 'timeout';
  if(error instanceof OpenAI.APIConnectionError){
    let cause:unknown=error;
    for(let i=0;i<4&&cause&&typeof cause==='object';i++){
      const details=cause as {code?:string;cause?:unknown};
      if(details.code&&networkCodes.has(details.code))return details.code;
      cause=details.cause;
    }
    return 'network';
  }
  for(const value of [error.code,error.type]){
    if(value&&codes.has(value))return value;
  }
  return 'api_error';
}
type Settle=((input:number,output:number,cached?:number)=>void)&{release?:()=>void;uncertain?:()=>void};

// A single bounded planning turn. Render verified results on the server, never send them back.
export function openaiProvider(client:OpenAI,model:string,reserve:()=>Settle|undefined=()=>undefined,site=false):Provider {
  return {
    mode:"openai",
    async plan(input,allowed,usage,signal) {
      check(model.trim(),503);
      for (let n=0; ;n++) {
        signal.throwIfAborted();
        const settle=reserve();
        try {
          usage.calls++;
          const response = await client.responses.create({
            model,store:false,service_tier:"default",max_output_tokens:outputLimit,tool_choice:'required',parallel_tool_calls:false,
            instructions:'Select one read tool for the stated request. A question about a record, status, calculation or policy requires its data source even when the person or period is implicit. Only UI navigation needs documentation. Use charge detail for comparisons, reasons and offsets, summary for totals. The server handles references and permissions. Empty arguments only.',
            input: site?JSON.stringify({topic:input.topic}):JSON.stringify(semanticInput(input)),
            tools: allowed.map(name=>({type:'function' as const,name,description:descriptions[name],
              strict:true,parameters:{type:'object',properties:{},required:[],additionalProperties:false}})),
          },{signal,maxRetries:0,timeout:8500});
          if(settle){
            if(response.model!==pilotModel)throw new ProviderFailure('unexpected_model');
            if(!response.usage)throw new ProviderFailure('missing_usage');
            try{settle(response.usage.input_tokens,response.usage.output_tokens,response.usage.input_tokens_details?.cached_tokens??0);}
            catch{throw new ProviderFailure('usage_accounting');}
          }
          const cached=response.usage?.input_tokens_details?.cached_tokens;
          if(cached!==undefined)usage.cached=(usage.cached??0)+cached;
          usage.input+=response.usage?.input_tokens ?? 0;
          usage.output+=response.usage?.output_tokens ?? 0;
          if(response.status!=='completed')throw new ProviderFailure(
            response.incomplete_details?.reason==='max_output_tokens'?'output_limit':'incomplete_response');
          return response.output.filter(item=>item.type==='function_call')
            .map(item=>({name:item.name,arguments:item.arguments}));
        } catch (error) {
          if (!(error instanceof OpenAI.APIError)){settle?.uncertain?.();throw error;}
          const status=error.status ?? 0;
          const code=classifyFailure(error);
          if([400,401,403,404,422,429].includes(status))settle?.release?.();
          else settle?.uncertain?.();
          const retryAfter=Number(error.headers?.get('retry-after') ?? '0.35');
          if (site || n || limits.has(code) || ![408,429,500,502,503,504].includes(status) || !(retryAfter>=0 && retryAfter<=2))
            throw new ProviderFailure(code,status);
          await wait(Math.max(300,retryAfter*1000),undefined,{signal});
        }
      }
    }
  };
}
export function localProvider(env:NodeJS.ProcessEnv,key:()=>string|undefined,openBudget=pilotBudget):Provider {
  if(env.ASSISTANT_PROVIDER===undefined || env.ASSISTANT_PROVIDER==='mock')return mockProvider;
  check(env.ASSISTANT_PROVIDER==='openai' && env.ASSISTANT_APPROVED==='synthetic-only' &&
    env.ASSISTANT_MODEL===pilotModel,503);
  const apiKey=key()?.trim();
  let remaining=Number(env.ASSISTANT_CALL_LIMIT);
  check(apiKey && Number.isInteger(remaining) && remaining>=1 && remaining<=20,503);
  const budget=openBudget();
  return openaiProvider(new OpenAI({apiKey,baseURL:'https://api.openai.com/v1',logLevel:'off',maxRetries:0,
    fetch:(url,init)=>{
      check(String(url)==='https://api.openai.com/v1/responses'&&init?.method==='POST',503);
      return fetch(url,{...init,redirect:'error'});
    }}),env.ASSISTANT_MODEL,()=>{
    if(remaining<=0)throw new ProviderFailure('attempt_limit');
    remaining--;
    try{return budget.reserve();}
    catch(e){throw new ProviderFailure(e instanceof Rejected&&e.status===429?'local_budget':'budget_store');}
  });
}
