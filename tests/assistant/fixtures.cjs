const requireFn = require('node:module').createRequire(require('node:path').resolve('functions/package.json'));
const jwt=requireFn('jsonwebtoken');
const {randomBytes}=require('node:crypto');
const {clients}=requireFn('./lib/assistant/endpoint');
const {PilotState}=requireFn('./lib/assistant/sessions');
const {mockProvider}=requireFn('./lib/assistant/provider');
const {selectActiveMembership}=requireFn('./lib/tenant-access');
const childId='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const ids=['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'];
function fixtures(verify,enabled=[]) {
  const secret=randomBytes(32).toString('hex');
  const farms=ids.map((id,i)=>({id,schema_name:'demo_'+i}));
  const members=farms.flatMap(f=>['secretary','admin','manager'].map(role_in_tenant=>({
    tenant_id:f.id,uid:'office',role_in_tenant,is_active:true,
  })));
  const settings=ids.map((_,i)=>({updated_at:'2026-12-20T09:30:00Z',cancel_before_hours:i?12:24,
    parent_cancel_charge_before_deadline:false,parent_cancel_charge_after_deadline:true,
    parent_cancel_charge_timing:i?'at_makeup':'at_cancel',farm_cancel_is_billable:!!i,
    farm_cancel_charge_target:null}));
  const events=[],requests=[];
  const features=['therapeutic_core','billing'];
  // Supabase-js issues real PostgREST requests to this in-memory read transport only.
  async function transport(input,init) {
    const url=new URL(input), headers=new Headers(init.headers);
    const schema=headers.get('accept-profile')||headers.get('content-profile')||'public';
    const table=url.pathname.split('/').pop();
    const where=Object.fromEntries([...url.searchParams].filter(([,v])=>v.startsWith('eq.')).map(([k,v])=>[k,v.slice(3)]));
    requests.push({schema,table,method:init.method});
    let rows;
    if(schema==='public') {
      if(table==='farms') rows=farms;
      if(table==='tenant_users') rows=members;
      if(table==='get_enabled_features_for_schema' && farms.some(f=>f.schema_name===JSON.parse(init.body).p_schema_name))
        rows=features.map(feature_key=>({feature_key}));
    } else {
      const i=farms.findIndex(f=>f.schema_name===schema);
      const claims=jwt.verify(headers.get('authorization').slice(7),secret,{algorithms:['HS256']});
      if(i<0||claims.tenant_id!==ids[i]||claims.role_in_tenant!=='secretary')throw Error('blocked');
      if(table==='farm_settings') rows=[settings[i]];
      if(table==='children') rows=[{child_uuid:childId},{child_uuid:ids[i]}];
      if(table==='parents') rows=[{uid:'parent-shared'},{uid:'parent-'+i}];
    }
    if(!rows) throw Error('blocked');
    const columns=url.searchParams.get('select')?.split(',');
    const filtered=rows.filter(row=>Object.entries(where).every(([k,v])=>String(row[k])===v))
      .map(row=>columns?Object.fromEntries(columns.map(k=>[k,row[k]])):row);
    return Response.json(filtered);
  }
  const factory=clients(secret,id=>enabled.includes(id),'demo','demo',transport);
  const cfg={db:(...args)=>({...factory(...args),...(verify?{verifyFirebase:verify}:{})}),
    state:new PilotState(),provider:mockProvider,record:event=>events.push(event)};
  function issue(i=0,role='secretary') {
    const selected=selectActiveMembership(members.filter(m=>m.is_active),ids[i],role);
    if(!selected) throw Error('denied');
    return jwt.sign({role:'authenticated',sub:'office',tenant_id:selected.tenant_id,
      role_in_tenant:selected.role_in_tenant},secret,{expiresIn:'15m'});
  }
  return {secret,issue,cfg,requests,settings,events,members,features,enabled};
}
module.exports={fixtures,ids,childId,requireFn};
