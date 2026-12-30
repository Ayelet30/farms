// Generate the supplemental SELECT from the same catalog and redaction rules.
// The original six pages must remain unchanged. No production identifiers embedded.
const fs=require('node:fs'), path=require('node:path');
function build(sql) {
  const section=(from,to)=>{
    const a=sql.indexOf(from), b=sql.indexOf(to,a+1);
    if(a<0||b<0)throw new Error('Catalog layout changed; review the generator');
    return sql.slice(a,b);
  };
  const prefix=section('WITH\nparams','screen AS MATERIALIZED');
  const pass=section('screen AS MATERIALIZED','safe AS (');
  const original=section('safe AS (','snapshot AS MATERIALIZED')
    .replace('safe AS (','original_safe AS (').replace('bundle AS MATERIALIZED','original_bundle AS MATERIALIZED')
    .replace('FROM safe','FROM original_safe');
  const second=pass.replace('screen AS MATERIALIZED','recheck AS MATERIALIZED')
    .replaceAll('r.body ~*','r.probe ~*')
    .replace('FROM records r','FROM candidates r');
  // Only exact words used as role/schema terms or JWT configuration names.
  // No values are stripped, no decryption, no removal of token/key/URL checks.
  // Keep the first-pass metadata decision for every hidden identifier.
  return '-- Read only. Export CSV as sql/local/farm-review/page-1.csv (repeat for page_count).\n'
    + prefix + pass + original +
    String.raw`candidates AS MATERIALIZED (
  SELECT s.kind,s.cls,s.id,s.sub,s.meta,s.body,s.hold,s.acl,regexp_replace(
    replace(s.body,'''request.jwt.claims''','''request_claims'''),
    '(^|[^[:alnum:]])(secretary|secretarial)(?=[^[:alnum:]]|$)', '\1office','gi') AS probe
  FROM screen s
  WHERE NOT s.hidden_meta AND s.blocked IS NOT NULL AND NOT s.hold
    AND s.kind IN ('routine','relation','trigger','policy','rule','constraint','index','default')
    AND s.body IS NOT NULL
),
` + second +
    String.raw`safe AS (
  SELECT s.kind,s.cls,s.id,s.sub,
    (r.id IS NULL OR r.blocked IS NOT NULL OR r.hidden_meta OR r.probe=s.body) AS withheld,
    jsonb_build_array(s.kind,s.cls,s.id,s.sub,
      jsonb_build_object('original_reason',s.blocked,
        'role_word',coalesce(s.body ~* '(^|[^[:alnum:]])(secretary|secretarial)(?=[^[:alnum:]]|$)',false),
        'claims_setting',coalesce(position('''request.jwt.claims''' in s.body)>0,false),
        'updatable',CASE WHEN s.kind='relation' AND s.meta->>'kind'='v'
           THEN pg_relation_is_updatable(s.id,true) END),
      CASE WHEN r.blocked IS NULL AND NOT r.hidden_meta AND r.probe<>s.body THEN s.body END,
      CASE WHEN s.hidden_meta THEN 'metadata'
        WHEN r.id IS NULL OR r.probe=s.body THEN s.blocked ELSE r.blocked END,NULL)::text AS line
  FROM screen s LEFT JOIN recheck r USING(kind,cls,id,sub)
  WHERE s.blocked IS NOT NULL OR s.hidden_meta
),
` + sql.slice(sql.indexOf('bundle AS MATERIALIZED')).replace('farm-structure-v1','farm-review-v1')
    .replace('AS pg_version,', "AS pg_version, (SELECT encode(sha256(convert_to(data,'UTF8')),'hex') FROM original_bundle) AS original_id,");
}
if(require.main===module) {
  const sql=fs.readFileSync(path.join(__dirname,'structure.sql'),'utf8').replace(/\r/g,'');
  fs.writeFileSync(path.join(__dirname,'structure-review.sql'),build(sql));
}
module.exports={build};
