// Generate a single metadata-only SELECT. No DB connection. Never emit source code.
'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const base=path.resolve(__dirname,'../../sql'),dir=path.join(base,'local/farm-audit');
const farms=['bereshit_farm','good_point_farm','moacha_atarim_app','raanana_farm'];
const files=['bereshit-december/14-closing-offsets.sql','install-intakes-all-farms.sql',
  'install-management-dashboard.sql','submit-parent-intake.sql'];
const missing=fs.readFileSync(path.join(dir,'missing.tsv'),'utf8').trimEnd().split('\n').slice(1)
 .map(line=>line.split('\t')).filter(row=>row[0]==='routine');
const values=new Set();
for(const file of files){
 const text=fs.readFileSync(path.join(base,file),'utf8').replace(/\r/g,'');
 const pattern=/\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+(__farm__|__schema__|bereshit_billing_private|bereshit_farm)\.([a-z_0-9]+)\s*\([^;]*?\)\s*RETURNS\b[^;]*?\bAS\s+(\$[a-z_0-9]*\$)([\s\S]*?)\3/gi;
 for(const [,scope,name,,src] of text.matchAll(pattern)){
   const schemas=scope.startsWith('__')?farms:[scope];
   for(const s of schemas){
    for(const row of missing.filter(r=>r[1]===s && r[3]===name)){
      const oid=row[6];
      if(!/^\d+$/.test(oid))throw Error('Invalid OID');
      const body=src.replaceAll(scope,s);
      const digest=crypto.createHash('sha256').update(body).digest('hex');
      values.add("("+oid+"::oid,'"+s+"','"+name+"','"+file+"','"+digest+"')");
    }
   }
 }
}
if(!values.size)throw Error('No local candidates');
const sql=[
 '-- Local only. Only object identities, source filenames and boolean matches leave the database.',
 '-- A match covers the exact function body apart from CR. Check signature, owner, settings and ACL separately.',
 'with expected(oid,ns,nm,source,digest) as (values',
 [...values].sort().join(',\n'),
 ') select e.oid,e.ns,e.nm,e.source, p.oid is not null as same_identity,',
 " coalesce(pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.replace(p.prosrc,chr(13),''),'UTF8')),'hex')=e.digest,false) as body_matches",
 'from expected e left join pg_catalog.pg_namespace n on n.nspname=e.ns',
 'left join pg_catalog.pg_proc p on p.oid=e.oid and p.pronamespace=n.oid and p.proname=e.nm',
 'order by 2,3,1,4;',''
].join('\n');
fs.writeFileSync(path.join(dir,'verify-local.sql'),sql);
console.log('Local body candidates',values.size,'unique routines',new Set([...values].map(x=>x.split('::')[0])).size);
