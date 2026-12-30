// No checkout, network, SQL execution or logging of matched text. Read each Git blob once.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const git=(args,input)=>execFileSync('git',args,{cwd:root,input,windowsHide:true,maxBuffer:512*1024*1024});
function scan(gaps,visit) {
  const names=[...new Set(gaps.flatMap(r=>[r.name,r.parent]).filter(Boolean))];
  const pattern=new RegExp('\\b(?:'+names.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\\b','gi');
  const hits=new Map(), ddl=new Map();
  const stats={files:0,blobs:0,commits:0,archiveMembers:0};
  const add=(map,k,v)=>{if(!map.has(k))map.set(k,new Set());map.get(k).add(v);};
  function inspect(buf,origin,depth=0) {
    if(buf[0]===80&&buf[1]===75&&buf[2]===3&&depth<2) {
      const zip=require('xlsx').CFB.read(buf,{type:'buffer'});
      for(const item of zip.FileIndex)if(item.type===2 && item.content) {
        stats.archiveMembers++;
        inspect(Buffer.from(item.content),origin+'!'+item.name,depth+1);
      }
      return;
    }
    const utf16=buf[0]===255&&buf[1]===254;
    if(!utf16 && buf.subarray(0,4096).includes(0))return;
    const text=buf.toString(utf16?'utf16le':'utf8').replaceAll('\r','');
    const matches=new Set((text.match(pattern)||[]).map(x=>x.toLowerCase()));
    if(!matches.size)return;
    for(const name of matches)add(hits,name,origin);
    // Index quoted, unqualified, templated and dynamically formatted DDL separately from references.
    for(const match of text.matchAll(/\b(?:create\s+(?:or\s+replace\s+)?(?:unique\s+)?(?:function|procedure|policy|trigger|(?:materialized\s+)?view|index|type|table)|(?:add\s+)?constraint|alter\s+(?:function|table|column))\s+(?:if\s+not\s+exists\s+)?(?:(?:"?\w+"?|%[0-9$]*I)\s*\.\s*)?("[^"\n]+"|[\w]+)/gi)){
      const key=match[1].replaceAll('"','').toLowerCase();
      if(matches.has(key))add(ddl,key,origin);
    }
    visit(text,origin,matches);
  }
  function walk(dir) {
    for(const entry of fs.readdirSync(path.resolve(root,dir),{withFileTypes:true})) {
      const file=dir?dir+'/'+entry.name:entry.name;
      if(entry.isSymbolicLink()||['.git','node_modules','.angular','.gradle'].includes(entry.name)
         ||file==='sql/local/farm-audit')continue;
      if(entry.isDirectory())walk(file);
      else if(entry.isFile()){stats.files++;inspect(fs.readFileSync(path.join(root,file)),file);}
    }
  }
  walk('');
  const paths=new Map(git(['rev-list','--objects','--all','--reflog']).toString().trim().split('\n')
    .map(x=>[x.slice(0,40),x.slice(41)]));
  // Includes unreferenced objects still stored locally. No reliance on path suffixes.
  const ids=git(['cat-file','--batch-all-objects','--batch-check=%(objectname) %(objecttype)']).toString()
    .trim().split('\n').filter(x=>/ (blob|commit|tag)$/.test(x)).map(x=>x.split(' ')[0]);
  for(let i=0;i<ids.length;i+=500) {
    const batch=ids.slice(i,i+500);
    const data=git(['cat-file','--batch'],batch.join('\n')+'\n');
    let start=0;
    for(const oid of batch) {
      const end=data.indexOf(10,start);
      const [key,kind,length]=data.subarray(start,end).toString().split(' ');
      if(key!==oid||!Number.isSafeInteger(+length)||end+1+Number(length)>=data.length)throw Error('Git batch mismatch');
      if(kind==='blob')stats.blobs++;
      if(kind==='commit')stats.commits++;
      start=end+1+Number(length)+1;
      inspect(data.subarray(end+1,start-1),'git:'+oid+':'+(paths.get(oid)||kind));
    }
  }
  return {stats,hits,ddl};
}
module.exports={scan};
