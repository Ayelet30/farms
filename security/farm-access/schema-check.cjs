// Static pg_dump coverage check only. No SQL execution, stdout contains counts only.
const fs=require('node:fs'),assert=require('node:assert/strict');
function inspect(text,rows){
 if(text.startsWith('PGDMP')||text.includes('\0'))throw Error('Plain UTF-8 pg_dump schema-only SQL required');
 if(/^-- Data for Name:|^COPY .+ FROM stdin;|^INSERT INTO |^CREATE (?:USER|ROLE) .+PASSWORD /mi.test(text))
  throw Error('Expected a sanitized schema-only export. Data or role statements detected.');
 const scopes=new Set(rows.map(x=>x.schema_name));
 const expected=new Map(),found=new Map();
 for(const r of rows.filter(x=>x.kind==='routine'&&JSON.parse(x.info).definer)){
  const k=r.schema_name+'.'+r.object_name.split('(')[0];expected.set(k,1+(expected.get(k)||0));
 }
 const count={definitions:0,triggers:0,views:0,policies:0,rls:0,grants:0,indexes:0};
 const sections=text.split(/^-- Name: .+?; Type: /m);
 if(sections.length<2)throw Error('Expected plain pg_dump with object headers');
 for(const part of sections.slice(1)){
  const header=part.split('\n',1)[0],type=header.split(';')[0];
  if(type==='TRIGGER')count.triggers++;
  if(type==='VIEW')count.views++;
  if(type==='POLICY')count.policies++;
  if(type==='ROW SECURITY')count.rls++;
  if(type==='INDEX')count.indexes++;
  if(type==='ACL'||type==='DEFAULT ACL')count.grants++;
  if(type!=='FUNCTION')continue;
  const id=/^CREATE (?:OR REPLACE )?FUNCTION "?(\w+)"?\."?(\w+)"?\s*\(/mi.exec(part);
  if(!id||!scopes.has(id[1]))continue;
  const prefix=part.split(/^\s*AS\s+[\$']/mi)[0];
  if(!/\bSECURITY\s+DEFINER\b/i.test(prefix))continue;
  const key=id[1]+'.'+id[2];found.set(key,(found.get(key)||0)+1);count.definitions++;
 }
 const missing=[...expected].filter(([k,num])=>found.get(k)!==num);
 const additional=[...found.keys()].filter(k=>!expected.has(k));
 return {...count,mismatchedFamilies:missing.length,additionalFamilies:additional.length};
}
if(process.argv.includes('--test')){
 const input=[{kind:'routine',schema_name:'public',object_name:'fixture()',info:'{"definer":true}'}];
 const sql='-- Name: fixture(); Type: FUNCTION; Schema: public; Owner: postgres\nCREATE FUNCTION public.fixture() RETURNS int\n LANGUAGE sql SECURITY DEFINER\n AS $$ SELECT 1 $$;';
 assert.equal(inspect(sql,input).mismatchedFamilies,0);
 assert.equal(inspect(sql.replace('DEFINER','INVOKER'),input).mismatchedFamilies,1);
 assert.throws(()=>inspect('PGDMP',input));assert.throws(()=>inspect(sql+'\nCOPY x FROM stdin;',input));
 console.log('Schema-only reader checks passed');
}else{
 const {extra}=JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''));
 const result=inspect(fs.readFileSync('sql/local/farm-schema.sql','utf8'),extra);
 console.log(result);
 if(Object.values(result).slice(0,7).includes(0)||result.mismatchedFamilies||result.additionalFamilies)process.exitCode=1;
}
