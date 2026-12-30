'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {read}=require('./local-definitions.cjs');
const {inspectPages,decode,mergeReview,reconstruct}=require('./structure.cjs');
const folder=path.resolve(__dirname,'../../sql/local/farm-audit');
function csv(data) {
  const rows=[];
  let fields=[],header;
  const pattern=/(?:"((?:[^"]|"")*)"|([^",\n]*))(,|\n|$)/y;
  data=data.replace(/^\uFEFF/,'').replaceAll('\r','');
  while(pattern.lastIndex<data.length){
    const m=pattern.exec(data);
    if(!m)throw Error('Invalid CSV');
    fields.push(m[1]===undefined?m[2]:m[1].replaceAll('""','"'));
    if(m[3]===',')continue;
    if(!header)header=fields;
    else {
      assert.equal(fields.length,header.length);
      rows.push(Object.fromEntries(header.map((k,i)=>[k,fields[i]])));
    }
    fields=[];
  }
  return rows;
}
const key=r=>[r.kind,r.cls,r.id,r.sub].join('/');
function load() {
  const pages=name=>fs.readdirSync(path.join(folder,'..',name)).filter(f=>/^page-\d+\.csv$/.test(f))
    .map(f=>csv(read('sql/local/'+name+'/'+f)));
  const base=pages('farm-structure'),review=pages('farm-review');
  assert.equal(inspectPages(base).suspiciousFragments,0);
  const original=base[0][0].export_id, supplement=review[0][0].export_id;
  const records=mergeReview(decode(base),original,review);
  const graph=reconstruct(records);
  assert.equal(graph.unresolved,0);
  const relations=new Map(records.filter(r=>r.kind==='relation').map(r=>[r.id,r.meta]));
  const gaps=records.filter(r=>r.blocked).map(r=>{
    const m=r.meta||{},parent=relations.get(m.table);
    const column=r.kind==='default'?records.find(x=>x.kind==='column'&&x.id===m.table&&x.sub===m.column)?.meta?.name:null;
    return {...r,schema:m.s||parent?.s,name:m.name,parent:parent?.name,column,versions:new Map()};
  });
  const list=read('sql/local/farm-audit/missing.tsv').trimEnd().split('\n').slice(1);
  assert.equal(gaps.length,321);
  assert.deepEqual(list.map(row=>{const c=row.split('\t');return [c[0],...c.slice(5,8)].join('/');}),gaps.map(key));
  const verify=csv(read('sql/local/farm-audit/verify-local.csv'));
  const expected=read('sql/local/farm-audit/verify-local.sql');
  assert.equal(verify.length,14);
  assert.equal(new Set(verify.map(r=>r.oid)).size,14);
  for(const r of verify) {
    const gap=gaps.find(g=>g.kind==='routine'&&String(g.id)===r.oid&&g.schema===r.ns&&g.name===r.nm);
    assert(gap&&expected.includes("("+r.oid+"::oid,'"+r.ns+"','"+r.nm+"','"+r.source+"','"));
    for(const b of [r.same_identity,r.body_matches])assert(['true','false'].includes(b));
    gap.bodyResult=r.same_identity==='true'?r.body_matches:'wrong-identity';
  }
  return {records,gaps,graph,original,supplement,catalog:csv(read('docs/control-center-catalog-production.csv'))};
}
module.exports={folder,csv,load,key};
