// Parse sanitized pages as data. Never execute downloaded code or echo CSV fields.
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const hash = data => createHash('sha256').update(data, 'utf8').digest('hex');
function check(ok, label) {
  if (!ok) throw new Error(label);
}
// Local only. Never print fragments, role names, tokens or matched values.
// An incomplete export can be inspected, but never passed to reconstruct().
function inspectPages(pages,format='farm-structure-v1') {
  check(Array.isArray(pages) && pages.length, 'Missing pages');
  const rows = pages.flat().slice().sort((a,b)=>Number(a.chunk_no)-Number(b.chunk_no));
  const first = rows[0];
  check(first?.format === format, 'Invalid format');
  const expected = Number(first.page_count), total = Number(first.total_chunks);
  check(Number.isSafeInteger(expected) && expected > 0 && expected <= 10000 &&
    Number.isSafeInteger(total) && total >= expected, 'Invalid header');
  const found = new Set();
  let previous = 0, part = '', suspicious = 0;
  const kinds = {};
  const indicators = [
    /-----BEGIN|(?:postgres(?:ql)?|https?|redis|amqps?):\/\/|eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]+/i,
    /(?:sb_(?:secret|publishable)_|sk_(?:live|test)_|gh[pousr]_|xox[baprs]-|AKIA[A-Z0-9]{16})/i,
    /(?:pass(?:word|wd|phrase)|api[ _-]?key|credential|secret|token|signature|authorization|cookie|private[ _-]?key)\s*['"]?\s*(?::=|:(?!:)|=>|=|,)\s*['"]?[^\s'",)\\]{3,}/i,
    /\bbearer\s+\S+|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\+972[- .]?\d|(?:^|\D)05\d[- .]?\d{3}[- .]?\d{4}/i,
    /['"][a-zA-Z0-9_+/=-]{40,}['"]/,
  ];
  function scan(text) {
    // Allow only the two observed unquoted SQL operations, never a literal token.
    const checked = text.replace(/(?:\b|_)token\s*=\s*(?:null\b|gen_random_uuid\(\s*\))/gi,' ');
    if (indicators.some(p=>p.test(checked))) suspicious++;
  }
  function scanValues(value) {
    if (typeof value === 'string') scan(value);
    else if (value && typeof value === 'object') Object.values(value).forEach(scanValues);
  }
  for (const row of rows) {
    const i = Number(row.chunk_no), p = Number(row.page_no);
    check(['format','pg_version','export_id','page_count','total_chunks','record_count','withheld_count']
      .every(k=>row[k]===first[k]),'Mixed snapshots');
    check(Number.isSafeInteger(i) && i>previous && i<=total && Number.isSafeInteger(p) &&
      p>0 && p<=expected && row.payload?.startsWith('>'),'Invalid chunk');
    found.add(p);
    if (i!==previous+1) {scan(part); part='';}
    const lines = (part+row.payload.slice(1)).split('\n');
    part=lines.pop();
    if(i===total) {lines.push(part);part='';}
    for (const line of lines) {
      if (!line.startsWith('["')) { scan(line); continue; }
      try {
        const entry = JSON.parse(line);
        // A column identifier ending in "key" and the next JSON attribute
        // are separate fields. Scan actual decoded values, including SQL bodies.
        scanValues(entry);
        if (entry.length===8 && ['schema','role','routine','relation','column','constraint','default','index','trigger','policy','rule','dependencies','type','membership','sequence','event_trigger','external','partition_bound','extension','path','default_acl'].includes(entry[0])) {
          const name = entry[0];
          if (!Object.hasOwn(kinds,name)) kinds[name]=0;
          kinds[name]++;
        }
      } catch { scan(line); /* Partial boundaries are never accepted by decode(). */ }
    }
    previous=i;
  }
  scan(part);
  const missingPages = Array.from({length:expected},(_,i)=>i+1).filter(i=>!found.has(i));
  return { receivedChunks:rows.length,totalChunks:total,missingPages,parsed:kinds,
    reportedWithheld:Number(first.withheld_count),suspiciousFragments:suspicious };
}
function decode(pages,format='farm-structure-v1') {
  check(Array.isArray(pages) && pages.length > 0, 'Missing pages');
  const rows = pages.flat();
  const first = rows[0];
  check(first && first.format === format && /^[0-9a-f]{64}$/.test(first.export_id), 'Invalid format');
  const positive = n => Number.isSafeInteger(Number(n)) && Number(n) > 0;
  const total = Number(first.total_chunks);
  check(positive(total) && rows.length === total && positive(first.record_count), 'Missing or duplicate chunks');
  check(positive(first.page_count) && pages.length === Number(first.page_count), 'Missing or duplicate pages');
  const chunks = new Map(), seen = new Set();
  for (const page of pages) {
    const n = Number(page[0]?.page_no);
    check(positive(n) && n <= pages.length && !seen.has(n), 'Duplicate/invalid page');
    seen.add(n);
    for (const row of page) {
      check(['format','pg_version','export_id','page_count','total_chunks','record_count','withheld_count']
        .every(k => row[k] === first[k]) && Number(row.page_no) === n, 'Mixed snapshots');
      const pos = Number(row.chunk_no);
      check(positive(pos) && pos <= total && !chunks.has(pos) && row.payload?.startsWith('>'), 'Invalid chunk');
      chunks.set(pos, row.payload.slice(1));
    }
  }
  const text = Array.from({length:total}, (_,i) => chunks.get(i+1)).join('').replace(/\r\n/g,'\n');
  check(hash(text) === first.export_id, 'Truncated or changed CSV. Download the pages again without Excel.');
  const records = text.split('\n').map(line => {
    const row = JSON.parse(line);
    check(Array.isArray(row) && row.length === 8, 'Invalid record');
    const [kind,cls,id,sub,meta,body,blocked,acl] = row;
    const supplemental = format === 'farm-review-v1';
    if (supplemental) {
      // The review returns classification flags even for a hidden identifier.
      // It must never contain the original metadata, ACL or a withheld body.
      check(meta && Object.keys(meta).sort().join(',')==='claims_setting,original_reason,role_word,updatable'
        && [null,'manual','sensitive'].includes(meta.original_reason)
        && typeof meta.role_word==='boolean' && typeof meta.claims_setting==='boolean'
        && (meta.updatable===null || Number.isInteger(meta.updatable)) && acl===null, 'Invalid review flags');
    }
    check(!blocked || (body === null && (blocked !== 'metadata' || meta === null || supplemental)), 'Unexpected blocked payload');
    check(body == null || typeof body === 'string', 'Invalid definition');
    return {kind,cls,id,sub,meta,body,blocked,acl};
  });
  check(records.length === Number(first.record_count), 'Missing records');
  check(records.filter(x => x.blocked).length === Number(first.withheld_count), 'Mask count mismatch');
  return records;
}

// Structural model only. Keep column coordinates even when an endpoint is an
// external reference. A catalog edge is not proof that a dynamic call is safe.
function reconstruct(records) {
  const nodes = new Map();
  const key = (cls,id) => cls.replace(/^pg_catalog\./,'') + '/' + id;
  for (const r of records) {
    if (r.kind === 'dependencies' || r.kind === 'path') continue;
    const k = key(r.cls,r.id);
    if (!nodes.has(k)) nodes.set(k,{objects:[],out:[],incoming:[]});
    nodes.get(k).objects.push(r);
  }
  let unresolved = 0, edges = 0;
  for (const row of records) {
    if (row.kind !== 'dependencies') continue;
    const source = key(row.cls,row.id);
    for (const [sub,cls,id,refsub,type] of row.meta) {
      const target = key(cls,id);
      const edge = {source,sub,target,refsub,type};
      if (!nodes.has(source) || !nodes.has(target)) { unresolved++; continue; }
      nodes.get(source).out.push(edge);
      nodes.get(target).incoming.push(edge);
      edges++;
    }
  }
  return {nodes,unresolved,edges};
}
function accessComparison(records, extra) {
  const roles=new Map(records.filter(r=>r.kind==='role' && r.meta).map(r=>[r.meta.name,String(r.id)]));
  const namespaces=new Map(records.filter(r=>r.kind==='schema' && r.meta).map(r=>[r.meta.s,r]));
  const objects=new Map(records.filter(r=>r.kind==='relation' && r.meta).map(r=>[r.meta.s+'.'+r.meta.name,r]));
  const granted=(row,role)=>new Set((row?.acl?.grants||[]).filter(g=>Number(g[1])===0 || String(g[1])===roles.get(role)).map(g=>g[2]));
  let compared=0,differences=0;
  const api=['anon','authenticated','service_role'];
  const memberships=records.filter(r=>r.kind==='membership' && api.some(role=>roles.get(role)===String(r.meta?.member))).length;
  for(const old of extra){
    if(old.kind==='routine')continue;
    const now=objects.get(old.schema_name+'.'+old.object_name);
    if(!now)continue;
    const before=JSON.parse(old.info);
    for(const role of api){
      compared++;
      const prev=before.roles[role];
      const rights=granted(now,role);
      rights.delete('MAINTAIN'); // previous export measured the seven table privileges
      if(memberships || !roles.has(role) || roles.get(before.owner)!==String(now.meta.owner) ||
         now.meta.rls!==before.rls || prev.usage!==granted(namespaces.get(old.schema_name),role).has('USAGE') ||
         rights.size!==prev.grants.length || prev.grants.some(g=>!rights.has(g)))differences++;
    }
  }
  return {compared,differences,memberships};
}
function compare(records, extra = [], catalog = []) {
  const kinds = {}, objects = new Map(), previous = new Map(), withheld = [];
  let definers = 0, definitions = 0, definerBodies = 0, matched = 0, changed = 0;
  let columnsMissingParent = 0, missingGrantRoles = 0, relations = 0, missingSignatures = 0;
  const roles = new Set(['0']);
  const key = (s,n) => JSON.stringify([s,n]);
  for (const row of catalog) if (row.definition) previous.set(key(row.schema_name,row.object_name),row.definition);
  for (const row of records) {
    const { kind, cls, id, sub, meta, body, blocked } = row;
    kinds[kind] = (kinds[kind] || 0) + 1;
    if (blocked) withheld.push({kind,cls,id,sub,blocked});
    if (kind === 'role') roles.add(String(id));
    if (!meta) continue;
    if (kind === 'relation') relations++;
    if (kind === 'routine' || kind === 'relation') {
      const name = kind === 'routine' ? meta.name+'('+meta.signature+')' : meta.name;
      const k = key(meta.s,name);
      check(!objects.has(k + kind), 'Duplicate identity');
      objects.set(k + kind,row);
      if (body && previous.has(k)) {
        const norm = s => s.replace(/\r\n/g,'\n').trim();
        if (norm(previous.get(k)) === norm(body)) matched++;
        else changed++; // also includes formatting differences
      }
    }
    if (kind === 'routine') {
      if (body) definitions++;
      if (meta.definer) { definers++; if (body) definerBodies++; }
    }
  }
  const ids = new Set(records.filter(x => x.kind === 'relation').map(x => String(x.id)));
  for (const row of records) {
    if (row.kind === 'column' && !ids.has(String(row.id))) columnsMissingParent++;
    for (const [grantor,grantee] of row.acl?.grants ?? [])
      if (!roles.has(String(grantor)) || !roles.has(String(grantee))) missingGrantRoles++;
  }
  let missingRelations = 0, changedDefinerFlags = 0, priorDefiners = 0, priorDefinersWithoutBody = 0;
  for (const old of extra) {
    const routine = old.kind === 'routine';
    const now = objects.get(key(old.schema_name,old.object_name) + (routine ? 'routine' : 'relation'));
    if (!routine) { if (!now) missingRelations++; continue; }
    const info = JSON.parse(old.info);
    if (!now) missingSignatures++;
    else if (now.meta.definer !== info.definer) changedDefinerFlags++;
    if (info.definer) {
      priorDefiners++;
      if (!now?.body) priorDefinersWithoutBody++;
    }
  }
  const {edges,unresolved} = reconstruct(records);
  const access=accessComparison(records,extra);
  const hiddenByKind={},availability={};
  for(const r of records){
    if(r.blocked)hiddenByKind[r.kind]=(hiddenByKind[r.kind]||0)+1;
    if(r.kind!=='routine'||!r.meta)continue;
    if(['find_series_slots_with_skips','find_open_ended_series_slots_with_skips','find_makeup_slots_for_lesson_by_id_number'].includes(r.meta.name)
      && !r.meta.definer && /\b(?:join|from)\s+[a-z_]+\.instructors\b/i.test(r.body))
      availability[r.meta.name]=(availability[r.meta.name]||0)+1;
  }
  return { kinds, edges, unresolved, access, hiddenByKind, availability, relations, definitions, definers, definerBodies, priorDefiners, priorDefinersWithoutBody,
    missingSignatures, missingRelations, changedDefinerFlags, matched, changed, columnsMissingParent,
    missingGrantRoles, withheld:withheld.length };
}
function mergeReview(records,originalId,pages) {
  const inspection=inspectPages(pages,'farm-review-v1');
  check(!inspection.suspiciousFragments,'Possible sensitive content. Keep review local.');
  check(pages.flat().every(row=>row.original_id===originalId),'Original export changed');
  const rows=decode(pages,'farm-review-v1');
  const key=r=>JSON.stringify([r.kind,r.cls,r.id,r.sub]);
  const supplements=new Map(rows.map(r=>[key(r),r]));
  check(supplements.size===rows.length && rows.length===records.filter(r=>r.blocked).length,'Wrong supplement size');
  return records.map(r=>{
    if(!r.blocked)return r;
    const s=supplements.get(key(r));
    check(s && (r.blocked==='metadata' ? s.blocked==='metadata' : s.meta.original_reason===r.blocked),'Unexpected supplement');
    if(s.blocked) return r;
    check(s.body && r.meta && (s.meta.role_word||s.meta.claims_setting),'Unexpected unmasking');
    return {...r,body:s.body,blocked:null};
  });
}
// Save only identities and coverage flags under sql/local, never SQL bodies.
function coverageReport(records,folder,review=[]) {
  const path=require('node:path');
  const table=new Map(records.filter(r=>r.kind==='relation').map(r=>[r.id,r.meta]));
  const reviewed=new Set(review);
  const field=x=>String(x??'').replace(/[\r\n\t|]/g,' ');
  const identity=r=>{
    const m=r.meta??{},parent=table.get(m.table);
    const schema=m.s??m.schema??parent?.s;
    const name=m.name??m.identity??'';
    return [r.kind,schema,parent?.name,name,r.kind==='routine'?m.signature:'',r.cls,r.id,r.sub];
  };
  const header=['kind','schema','parent','name','signature','catalog','oid','sub_id'];
  function write(name,cols,rows){
    const text=[cols,...rows].map(row=>row.map(field).join('\t')).join('\n')+'\n';
    fs.writeFileSync(path.join(folder,name+'.tsv'),text,'utf8');
  }
  fs.mkdirSync(folder,{recursive:true});
  write('missing',[...header,'reason'],records.filter(r=>r.blocked).map(r=>[...identity(r),r.blocked]));
  write('coverage',[...header,'coverage','security_definer','search_path'],records.filter(r=>
    ['routine','policy'].includes(r.kind)).map(r=>[...identity(r),r.blocked?'missing':
      reviewed.has(r)?'reviewed-template':'available-not-certified',r.meta?.definer,r.meta?.search_path?.join(',')]));
}
if (require.main === module) {
  try {
    const {pages,extra,catalog,review} = JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''));
    const inspection = inspectPages(pages);
    console.log(JSON.stringify(inspection,null,2));
    check(!inspection.suspiciousFragments,'Possible sensitive content. Keep files local for review.');
    let records = decode(pages);
    if (review?.length) records=mergeReview(records,pages[0][0].export_id,review);
    const result = compare(records,extra,catalog);
    if(process.argv.includes('--report'))coverageReport(records,'sql/local/farm-audit');
    console.log(JSON.stringify(result,null,2));
    // Counts identify gaps. This is not installation approval or SQL execution.
    if (process.argv.includes('--replay')) {
      require('./structure-replay.cjs').replay(records,extra).then(changed=>{
        if (changed) process.exitCode=2;
      }).catch(()=>{console.error('Isolated replay failed. Review local fixtures.');process.exitCode=1;});
    }
    if (result.withheld || result.unresolved || result.access.differences || result.missingSignatures || result.missingRelations ||
        result.changedDefinerFlags || result.columnsMissingParent || result.missingGrantRoles) process.exitCode = 2;
  } catch (e) {
    console.error('Structure validation failed.', e instanceof SyntaxError ? 'Invalid JSON/CSV.' :
      (/^[A-Za-z .\/-]+$/.test(e.message) ? e.message : 'Check the page files.'));
    process.exitCode = 1;
  }
}
module.exports = { decode,compare,reconstruct,inspectPages,mergeReview,coverageReport };
