'use strict';
const assert=require('node:assert/strict');
const {read}=require('./local-definitions.cjs');
const {hash,policy}=require('./audit-candidates.cjs');
const sha=x=>"pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to("+x+",'UTF8')),'hex')";
function build({gaps,original,supplement,records,catalog},{relations,slots,core}){
  const source=read('security/farm-access/structure-review.sql');
  const split=source.indexOf("\nSELECT 'farm-review-v1'");
  assert(split>0);
  // Retain both original snapshots including the exact masking and ACL rules.
  const prefix=source.slice(source.indexOf('WITH\n'),split);
  const targets=[],expected=[];
  const number=x=>{assert(/^\d+$/.test(x));return x;};
  for(const [i,g] of gaps.entries()){
    assert(/^[a-z_]+$/.test(g.kind)&&/^pg_[a-z]+$/.test(g.cls));
    targets.push(`(${i+1},'${g.kind}','${g.cls}',${number(g.id)}::oid,${number(g.sub)})`);
    for(const [j,digest] of [...g.versions.keys()].entries()){
      assert(/^[a-f0-9]{64}$/.test(digest));
      expected.push(`(${i+1},${j+1},'${digest}')`);
    }
  }
  for(const code of [original,supplement])assert(/^[a-f0-9]{64}$/.test(code));
  const ids=items=>items.map(x=>number(x.id)).join(',');
  const views=[];
  for(const row of catalog.filter(x=>x.kind==='v')){
    const view=records.find(r=>r.kind==='relation'&&r.meta?.s===row.schema_name&&r.meta.name===row.object_name);
    if(view?.body&&view.body.trim()!==row.definition.trim())views.push("("+number(view.id)+"::oid,'"+hash(row.definition)+"')");
  }
  assert.equal(views.length,33);
  const words=[...new Set([...relations,...slots,...core].map(r=>r.meta?.name).filter(Boolean))].sort();
  assert(words.every(w=>/^[a-z_0-9]+$/.test(w)));
  const bind=hash(JSON.stringify([original,supplement,targets,expected,views,words])).slice(0,24);
  const query=`-- PostgreSQL 17. Run the entire SELECT once in the same SQL Editor context.
-- Export the final 321 rows only. No DDL, definition hashes, strings from bodies or identifiers from hidden metadata in the result.
${prefix},
wanted(seq,kind,cls,id,sub) as (values
${targets.join(',\n')}
),
local_versions(seq,version,digest) as (values
${expected.join(',\n')}
),
old_views(id,digest) as (values ${views.join(',\n')}),
checks as materialized (
 select (select ${sha('data')} from original_bundle)='${original}' as base_ok,
        (select export_id from snapshot)='${supplement}' as review_ok,
        (select count(*) from rels where oid in (${ids(relations)})
          and (relkind='r' or (relkind='v' and pg_catalog.pg_relation_is_updatable(oid,true)=0
            and not coalesce(reloptions && array['security_invoker=true','security_invoker=on'],false))))=151 as relation_shape_ok,
        (select count(*) from fn where oid in (${ids(slots)}) and not prosecdef)=17 as slot_shape_ok,
        (select count(*) from fn where oid in (${ids(core)}))=13 as core_count_ok,
        (select count(*) from old_views v join rels c on c.oid=v.id and c.relkind='v'
where v.digest in (${sha('pg_catalog.pg_get_viewdef(c.oid,true)')},${sha('pg_catalog.pg_get_viewdef(c.oid,false)')})) as old_views_matching
),
observed as materialized (
 select w.*,s.id is not null as found,coalesce(s.hidden_meta,false) as masked,
   case when s.kind='policy' then (select ${policy} from pg_catalog.pg_policy p
     join pg_catalog.pg_class c on c.oid=p.polrelid join pg_catalog.pg_namespace n on n.oid=c.relnamespace where p.oid=s.id)
     else s.body end as definition,
   case when s.kind='relation' and s.meta->>'kind'='v' then pg_catalog.pg_get_viewdef(s.id,true) end as pretty,
   case when s.kind='routine' then (s.meta->>'definer')::boolean end as owner_context,
   case when s.kind='routine' then pg_catalog.has_function_privilege('anon',s.id,'execute') end as anon_execute,
   case when s.kind='routine' then pg_catalog.has_function_privilege('authenticated',s.id,'execute') end as user_execute,
   case when s.kind='routine' then s.body ~* '\\mexecute\\M' end as execute_word,
   case when s.kind='routine' then s.body ~* '\\m(${words.join('|')}|booking_instructors_v1)\\M' end as target_word
 from wanted w left join screen s using(kind,cls,id,sub)
),
matches as materialized (
 select o.seq,min(v.version) filter(where v.digest=${sha('o.definition')}) as exact_version,
   min(v.version) filter(where v.digest=${sha('o.pretty')}) as pretty_version,
   count(*) as candidates
 from observed o join local_versions v using(seq) group by o.seq
)
select 'fa_${bind}' as batch,o.seq,o.cls,o.id,o.sub,o.found,o.masked,
 c.base_ok,c.review_ok,c.relation_shape_ok,c.slot_shape_ok,c.core_count_ok,c.old_views_matching,
 coalesce(m.candidates,0) as candidates,coalesce(m.exact_version,0) as exact_version,
 coalesce(m.pretty_version,0) as pretty_version,
 o.owner_context,o.anon_execute,o.user_execute,o.execute_word,o.target_word
from observed o cross join checks c left join matches m using(seq)
order by o.seq;
`;
  return {query,batch:'fa_'+bind};
}
module.exports={build};
