import jwt from 'jsonwebtoken';
import type { SupabaseClient } from '@supabase/supabase-js';
import { resolveTenantAccess } from '../tenant-access';
import { Rejected, check, Context, Tool, uuid } from './contracts';

import type { Screen } from './contracts';
export const modules:Partial<Record<Screen,string>>={
  billing:'billing','rider-billing':'billing',payments:'invoices',claims:'claims',
  'monthly-summary':'farm_operations_advanced',arenas:'farm_operations_advanced',
  'rider-services':'rider_services','rider-service-tasks':'rider_services',
  messages:'communications','independent-riders':'independent_riders',
};
export function canOpen(active:Set<string>,screen:Screen){
  return screen!=='regulations'&&active.has(modules[screen]??'therapeutic_core');
}
const office={secretary:true,admin:false,manager:false} as const;
export const permissions = {
  getReferralStatus:office,getChildMakeupCandidates:office,explainClaimFailure:office,getInstructorPayrollBreakdown:office,
  searchChildrenAndParents:office, getChildLessonHistory:office,
  getParentBillingSummary:office, explainParentCharge:office,
  searchSystemDocumentation: {secretary:true, admin:false, manager:false},
  getFarmSettings: {secretary:true, admin:false, manager:false},
} as const;

export interface AccessOptions {
  pilot?:{uid:string; permitted:(tool:Tool)=>boolean; fresh:()=>Promise<void>};
  // Explicitly enabled per tenant and subject by the synthetic pilot only.
  sensitiveRead?:(tenant:string,uid:string,domain:'claims'|'payroll')=>boolean;
  verifyFirebase(token:string):Promise<{uid:string}>;
  secret:string;
  enabled(farm:string):boolean;
  publicDb:SupabaseClient;
  userDb(schema:string, token:string):SupabaseClient<any,'public',string>;
}
export async function authorize(options:AccessOptions, bearer:string, token:string, signal:AbortSignal) {
  const match = /^Bearer ([^\s]+)$/.exec(bearer);
  check(match && typeof token === 'string' && options.secret.trim(),401);
  let identity:{uid:string}, claims;
  try {
    identity = await options.verifyFirebase(match[1]);
    claims = jwt.verify(token,options.secret.trim(),{algorithms:['HS256']});
  } catch { throw new Rejected(401); }
  check(typeof claims !== 'string' && claims.sub === identity.uid && claims.role === 'authenticated' &&
    claims.role_in_tenant === 'secretary' && claims.exp && uuid(claims.tenant_id));
  const tenantId:string = claims.tenant_id;
  const role:'secretary' = claims.role_in_tenant;
  const pilot=options.pilot;
  check(options.enabled(tenantId)&&(!pilot||pilot.uid===identity.uid));
  const farm = await options.publicDb.from('farms').select('id,schema_name').eq('id',tenantId)
    .abortSignal(signal).maybeSingle();
  check(!farm.error && farm.data?.id === tenantId && typeof farm.data.schema_name === 'string');
  const schema = farm.data.schema_name;
  if(pilot)check(schema==='bereshit_farm');
  async function recheck(tool?:Tool) {
    signal.throwIfAborted();
    check(options.enabled(tenantId) && (!tool || permissions[tool][role]));
    if(pilot){
      check(!tool||pilot.permitted(tool),422);
      await pilot.fresh();
    }
    const result = await resolveTenantAccess(identity, schema, tenantId, {
      signedRole:{token,secret:options.secret}, permission:'staff',
    },options.publicDb);
    check(result && result.uid === identity.uid && result.tenantId === tenantId && result.schema === schema);
    const features = await options.publicDb.rpc('get_enabled_features_for_schema',{p_schema_name:schema},pilot?{get:true}:undefined)
      .abortSignal(signal);
    check(!features.error && Array.isArray(features.data));
    const active = new Set(features.data.map(r => r.feature_key));
    check(active.has('therapeutic_core'));
    if(tool==='getParentBillingSummary'||tool==='explainParentCharge')check(active.has('billing'));
    if(tool==='explainClaimFailure')check(active.has('claims')&&options.sensitiveRead?.(tenantId,identity.uid,'claims'));
    if(tool==='getInstructorPayrollBreakdown')check(active.has('farm_operations_advanced')&&options.sensitiveRead?.(tenantId,identity.uid,'payroll'));
    return active;
  }
  const active = await recheck();
  const checked=new Set<Tool>();
  const verify=async(tool?:Tool)=>{
    const current=await recheck(tool);
    if(tool)checked.add(tool);
    return current;
  };
  const finalize=async()=>{
    for(const tool of checked)await recheck(tool);
    return recheck();
  };
  const db = options.userDb(schema,token);
  async function validateEntity(context:Context) {
    if (!context.childId && !context.parentUid) return;
    await recheck();
    const [table,column,id] = context.childId
      ? ['children','child_uuid',context.childId] : ['parents','uid',context.parentUid!];
    const {data,error} = await db.from(table).select(column).eq(column,id).abortSignal(signal).maybeSingle();
    check(!error && data && (data as unknown as Record<string,string>)[column] === id);
  }
  return {role,uid:identity.uid,tenantId,db,active,pilot,recheck:verify,finalize,validateEntity};
}
export type Access = Awaited<ReturnType<typeof authorize>>;
