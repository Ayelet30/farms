// Offline only. Writes only to the Git-ignored audit folder.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {load,csv,folder}=require('./audit-input.cjs');
const {build}=require('./audit-query.cjs');
const {classify}=require('./audit-risk.cjs');
const {collect}=require('./audit-candidates.cjs');
const {PGlite}=require('./local-definitions.cjs');
const file=name=>path.join(folder,name);
const save=(name,content)=>fs.writeFileSync(file(name),content);
const tsv=rows=>rows.map(row=>row.map(v=>String(v??'').replace(/[\r\n\t]/g,' ')).join('\t')).join('\n')+'\n';
const flags=['base_ok','review_ok','relation_shape_ok','slot_shape_ok','core_count_ok'];
const signals=['owner_context','anon_execute','user_execute','execute_word','target_word'];
function validate(gaps,batch,rows){
  assert.equal(rows.length,gaps.length);
  const seen=new Set();
  for(const r of rows){
    const g=gaps[Number(r.seq)-1];
    assert(g&&r.batch===batch&&String(Number(r.seq))===r.seq&&!seen.has(r.seq));
    seen.add(r.seq);
    assert(r.cls===g.cls&&r.id===String(g.id)&&r.sub===String(g.sub)&&r.candidates===String(g.versions.size));
    for(const f of [...flags,'found','masked'])assert(['true','false'].includes(r[f]));
    for(const f of signals)assert(['true','false','','NULL','null'].includes(r[f]));
    assert(/^\d+$/.test(r.old_views_matching)&&Number(r.old_views_matching)<=33);
    for(const f of [...flags,'old_views_matching'])assert(r[f]===rows[0][f]);
    for(const v of [r.exact_version,r.pretty_version])assert(/^\d+$/.test(v)&&Number(v)<=g.versions.size);
    assert(!Number(r.pretty_version)||g.kind==='relation');
    if(r.found==='false')assert(!Number(r.exact_version)&&!Number(r.pretty_version));
    const version=[...g.versions.values()][Number(r.exact_version||0)-1];
    const consistent=flags.every(f=>r[f]==='true')&&r.masked===String(!g.meta);
    g.result=r.found!=='true'?'absent':!consistent?'drift-review':!g.meta?'masked-review':
      version?'exact-ddl-only':Number(r.pretty_version)?'pretty-view-only':g.versions.size?'different':'no-candidate';
    g.matched=version?.source;
    g.signals=signals.map(k=>r[k]);
  }
}
function report(gaps){
  const report=[['seq','kind','schema','parent','name','signature','catalog','oid','sub_id','risk','reason',
    'verify_local_body','reference_files','ddl_name_hits','evidence','candidates','full_check','matched_source',...signals]];
  const versions=[['seq','catalog','oid','version','source','form']];
  for(const [i,g] of gaps.entries()){
    const all=[...g.versions.values()];
    const level=!all.length?'none':all.every(x=>x.source.startsWith('derived-'))?'inferred':'local';
    report.push([i+1,g.kind,g.schema,g.parent,g.name||g.column,g.meta?.signature,g.cls,g.id,g.sub,g.risk,g.reason,
      g.bodyResult,g.references,g.ddlHits,level,all.length,g.result||'pending',g.matched,...(g.signals||signals.map(()=>''))]);
    all.forEach((x,j)=>versions.push([i+1,g.cls,g.id,j+1,x.source,x.mode]));
  }
  save('risk.tsv',tsv(report));
  save('sources.tsv',tsv(versions));
  for(const risk of ['critical','direct','separate']){
    const group=report.slice(1).filter(r=>r[9]===risk);
    console.log(risk,group.length,...['local','inferred','none'].map(k=>group.filter(r=>r[14]===k).length));
  }
  console.log('Identity / body matches / total',gaps.filter(g=>['true','false'].includes(g.bodyResult)).length,
    gaps.filter(g=>g.bodyResult==='true').length,gaps.length);
  console.log('Full definition checks',Object.fromEntries(Object.entries(Object.groupBy(gaps,g=>g.result||'pending')).map(([k,v])=>[k,v.length])));
}
async function main(){
  const data=load();
  const plan=await classify(data);
  const stats=await collect(data);
  const {query,batch}=build(data,plan);
  const db=new PGlite();
  try{
    await db.exec('create role anon;create role authenticated;begin read only');
    const {rows}=await db.query(query);
    assert.equal(rows.length,data.gaps.length);
    assert(rows.every(r=>!r.base_ok&&!r.review_ok&&!r.exact_version));
    await db.exec('rollback');
  } finally {await db.close();}
  console.log(stats);
  const result=file('complete.csv');
  if(fs.existsSync(result))validate(data.gaps,batch,csv(fs.readFileSync(result,'utf8')));
  save('complete.sql',query);
  report(data.gaps);
  console.log('Blocked until all gaps and runtime checks are reviewed.');
}
if(require.main===module)main().catch(e=>{
  console.error('Audit stopped. Check local files, batch and snapshot.',e.code||'validation',
    e.stack?.match(/(?:audit[-\w]*|local-definitions|source-search)\.cjs:\d+:\d+/g)?.slice(0,2));
  process.exitCode=1;
});
module.exports={validate,report};
