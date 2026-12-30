'use strict';
const assert=require('node:assert/strict');
const {fixture}=require('./fixture.cjs');
const {PGlite,read,farms}=require('./local-definitions.cjs');
const {key}=require('./audit-input.cjs');

async function classify({gaps,records,graph}) {
  const db=new PGlite();
  let plan;
  try {
    await db.exec(fixture);
    const part=read('security/farm-access/install.sql').match(/with farms as \([\s\S]*?union all select 'public','tenant_users'\s*\)/);
    plan=(await db.query(part[0]+' select ns,nm from plan')).rows;
  } finally { await db.close(); }
  const targets=new Set(plan.map(x=>x.ns+'.'+x.nm));
  const relations=records.filter(r=>r.kind==='relation'&&targets.has(r.meta?.s+'.'+r.meta?.name));
  const active=records.filter(r=>r.kind==='routine'&&farms.slice(0,4).includes(r.meta?.s));
  const slots=active.filter(r=>['find_makeup_slots_for_lesson_by_id_number','find_open_ended_series_slots_with_skips',
    'find_series_slots_with_skips','get_public_riding_slots'].includes(r.meta.name));
  const core=active.filter(r=>['my_completed_intakes','my_instructor_intakes','get_farm_management_dashboard'].includes(r.meta.name)
    ||(r.meta.s==='bereshit_farm'&&r.meta.name==='get_farm_billing_summary'));
  assert.deepEqual([targets.size,relations.length,core.length,slots.length],[151,151,13,17]);
  const patched=[...relations,...core,...slots];
  const direct=new Set(patched.map(key));
  const protectedIds=new Set(relations.map(r=>r.id));
  const rules=new Set(records.filter(r=>['policy','rule','trigger'].includes(r.kind)&&protectedIds.has(r.meta?.table))
    .map(r=>r.cls+'/'+r.id));
  for(const g of gaps){
    const node=graph.nodes.get(g.cls+'/'+g.id);
    const onTarget=protectedIds.has(g.meta?.table);
    const dependency=node.incoming.some(e=>rules.has(e.source));
    let risk='direct',reason='workflow-consumer';
    if(direct.has(key(g))) [risk,reason]=['critical','rewritten'];
    else if(!g.meta) [risk,reason]=['critical','masked-identity'];
    else if(onTarget&&['policy','trigger'].includes(g.kind)) [risk,reason]=['critical','target-'+g.kind];
    else if(dependency) [risk,reason]=['critical','target-rule-dependency'];
    else if(onTarget) reason='target-'+g.kind;
    else if(g.name==='closing_lines')reason='receipt-reader';
    else if(g.kind==='policy')reason='related-rls';
    else if(g.kind==='trigger'&&g.name==='trg_matching_data_revision')reason='booking-trigger';
    else if(g.name==='tenant_role'||/^is_(instructor|secretary|parent)$/.test(g.name))reason='role-resolution';
    else if(g.parent==='integration_secrets'||/^(get_integration_secrets|upsert_integration_secret|admin_|create_farm_schema|clone_schema_from_template|validate_farm_settings|send_parent_contact)/.test(g.name)
      ||g.kind==='default'||['farms_logo_url_chk','december_decline_audit_authorization_number_check'].includes(g.name))
      [risk,reason]=['separate','outside-plan-review'];
    else if(g.meta.definer)reason='workflow-definer';
    Object.assign(g,{risk,reason});
  }
  return {relations,slots,core};
}
module.exports={classify};
