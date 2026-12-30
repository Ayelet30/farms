'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {december,applications,PGlite,farms,id}=require('./local-definitions.cjs');
const {scan}=require('./source-search.cjs');
const {csv}=require('./audit-input.cjs');
const hash=value=>createHash('sha256').update(value,'utf8').digest('hex');
// Same deparsers as structure-review.sql. Policy scope and command are part of the digest.
const policy=`jsonb_build_array(n.nspname,c.relname,p.polname,p.polpermissive,p.polcmd,
  array(select case when role_id=0 then 'PUBLIC' else pg_catalog.pg_get_userbyid(role_id) end
    from unnest(p.polroles) role_id order by role_id),
  pg_catalog.pg_get_expr(p.polqual,p.polrelid),pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid))::text`;
const definitions=`select 'routine' kind,n.nspname ns,p.proname nm,null::name parent,
 pg_get_function_identity_arguments(p.oid) signature,pg_get_functiondef(p.oid) ddl,p.prosrc src
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname not in ('pg_catalog','information_schema') and p.prokind='f'
 union all select 'policy',n.nspname,p.polname,c.relname,null,${policy},null
 from pg_policy p join pg_class c on c.oid=p.polrelid join pg_namespace n on n.oid=c.relnamespace
 union all select 'index',n.nspname,i.relname,c.relname,null,pg_get_indexdef(i.oid),null
 from pg_index x join pg_class i on i.oid=x.indexrelid join pg_class c on c.oid=x.indrelid
 join pg_namespace n on n.oid=c.relnamespace where n.nspname='bereshit_farm'
 union all select 'trigger',n.nspname,t.tgname,c.relname,null,pg_get_triggerdef(t.oid,false),null
 from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
 where not t.tgisinternal`;
function add(g,ddl,source,mode='definition') {
  assert(ddl&&g.meta);
  const digest=hash(ddl);
  if(!g.versions.has(digest))g.versions.set(digest,{mode,source});
}
function catalogVersions(gaps,rows,source) {
  for(const c of rows) {
    if(!c.definition)continue;
    const g=gaps.find(x=>x.schema===c.schema_name&&(
      (c.kind==='routine'&&x.kind==='routine'&&x.name+'('+x.meta.signature+')'===c.object_name)||
      (c.kind==='v'&&x.kind==='relation'&&x.name===c.object_name)));
    if(g)add(g,c.definition,source,g.kind==='relation'?'view':'definition');
  }
}
function inferred({gaps,records,graph}) {
  for(const g of gaps) {
    const table=g.schema+'.'+g.parent;
    const refs=graph.nodes.get(g.cls+'/'+g.id).out.flatMap(e=>graph.nodes.get(e.target).objects
      .filter(r=>r.kind==='relation'||(r.kind==='column'&&r.sub===e.refsub)));
    if(g.kind==='default') {
      const seq=refs.find(r=>r.meta?.kind==='S')?.meta;
      if(seq)add(g,"nextval('"+seq.s+'.'+seq.name+"'::regclass)",'derived-sequence');
    }
    if(g.kind==='index') {
      const key=records.find(r=>r.kind==='constraint'&&r.meta?.index===g.id&&['p','u'].includes(r.meta.kind));
      const cols=key?.body?.match(/^(?:PRIMARY KEY|UNIQUE) (\([a-z, _]+\))$/)?.[1];
      if(cols)add(g,'CREATE UNIQUE INDEX '+g.name+' ON '+table+' USING btree '+cols,'derived-key');
      if(g.name==='idx_integration_secrets_provider'&&refs.some(r=>r.meta?.name==='provider'))
        add(g,'CREATE INDEX '+g.name+' ON '+table+' USING btree (provider)','derived-column');
    }
    if(g.kind==='constraint'&&g.name==='secretarial_requests_decided_by_uid_fkey'&&
      ['uid','decided_by_uid','secretaries'].every(n=>refs.some(r=>r.meta?.name===n)))
      add(g,'FOREIGN KEY (decided_by_uid) REFERENCES '+g.schema+'.secretaries(uid)','derived-foreign-key');
    if(g.kind==='trigger'){
      for(const t of records.filter(t=>t.kind==='trigger'&&t.body&&t.meta?.function===g.meta.function&&t.meta.name===g.name)){
        const ddl=t.body.replace(' ON '+t.meta.relation+' ',' ON '+table+' ');
        if(ddl!==t.body)add(g,ddl,'derived-trigger');
      }
    }
  }
}
async function collect(data) {
  const {gaps,catalog}=data;
  const tenants=new Map();
  for(const s of farms){
    const values=catalog.filter(c=>c.schema_name===s&&/^(secretary_children_page|get_farm_management_dashboard)\(/.test(c.object_name))
      .flatMap(c=>c.definition.match(/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi)||[]);
    assert.equal(new Set(values).size,1);
    tenants.set(s,values[0]);
  }
  const headers=new Map();
  const capture=async(db,source)=>{
    await db.exec('set search_path=pg_catalog,public');
    for(const row of (await db.query(definitions)).rows){
      const g=gaps.find(g=>g.kind===row.kind&&g.schema===row.ns&&g.name===row.nm&&
        (g.parent||null)===row.parent&&(g.meta.signature??null)===row.signature);
      if(!g)continue;
      const expand=s=>tenants.has(row.ns)?s.replaceAll(id(farms.indexOf(row.ns)),tenants.get(row.ns)):s;
      const ddl=expand(row.ddl);
      add(g,ddl,source);
      if(row.src) {
        const src=expand(row.src);
        if(!headers.has(g))headers.set(g,new Set());
        assert(ddl.includes(src));
        headers.get(g).add(ddl.replace(src,'@@BODY@@'));
        // PostgreSQL deparses the header with LF, preserving literal body bytes.
        add(g,ddl.replace(src,()=>src.replaceAll('\n','\r\n')),source+'-crlf');
        if(g.name==='closing_lines'&&['december-14','december-17'].includes(source))
          g[source]=hash(ddl);
        if(g.name==='record_closing_transfer'&&source==='december-14')
          assert.equal(hash(src),'6893c7ac549bd6086f9317a9dc6610be51f1b31bf3821aa2671b6eaa0bd07037');
      }
    }
  };
  for(const run of [december,applications]){
    const db=new PGlite();
    try { await run(db,capture); } finally { await db.close(); }
  }
  const closing=gaps.find(g=>g.name==='closing_lines');
  assert(closing['december-17']&&closing['december-14']&&closing['december-14']!==closing['december-17']);
  catalogVersions(gaps,catalog,'previous-catalog');
  inferred(data);
  // History is untrusted. Use its body only as a comparison hypothesis with a
  // locally compiled header. Never execute historical DDL or copy it to a report.
  const pattern=/\bcreate\s+(?:or\s+replace\s+)?function\s+(?:([\w%$]+)\.)?(\w+)\s*\([^;]*?\)\s*returns\b[^;]*?\bas\s+(\$\w*\$)([\s\S]*?)\3/gi;
  const search=scan(gaps,(text,origin)=>{
    if(/^schema_name,kind,object_name,definition,execution/.test(text))
      catalogVersions(gaps,csv(text),'catalog-'+hash(origin).slice(0,12));
    if(!/^(?:--|begin\b|create\b|do\b|set\b|\/\*)/i.test(text.trimStart())||!/\bcreate\s+(?:or\s+replace\s+)?function/i.test(text))return;
    for(const [,scope,name,,body] of text.matchAll(pattern)){
      for(const [g,set] of headers) {
        if(g.name!==name||scope&&!['__farm__','__schema__','%1$I',g.schema].includes(scope))continue;
        let s=body;
        if(scope?.startsWith('__'))s=s.replaceAll(scope,g.schema);
        if(scope==='%1$I')s=s.replaceAll(scope,g.schema).replaceAll('%%','%');
        if(tenants.has(g.schema))s=s.replace(/__tenant__|%2\$L/g,"'"+tenants.get(g.schema)+"'");
        if(s.includes('__admin_check__'))continue; // both variants already compiled
        for(const h of set) add(g,h.replace('@@BODY@@',()=>s),'derived-source-'+(origin.startsWith('git:')?origin.slice(4,44):hash(origin).slice(0,12)));
      }
    }
  });
  for(const g of gaps) {
    g.versions=new Map([...g.versions].sort(([a],[b])=>a<b?-1:a>b?1:0));
    const term=g.name||g.parent;
    g.references=search.hits.get(term)?.size||0;
    g.ddlHits=search.ddl.get(term)?.size||0;
  }
  return search.stats;
}
module.exports={collect,policy,hash,definitions};
