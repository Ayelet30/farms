// Compare a clean build with the Hosting cache only after checking CacheMatched remotely.
// Rebuild the mapping of generated chunk names from byte-identical compressed content.
// No JavaScript evaluation, changes to the build, or source substitutions.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const hash=b=>crypto.createHash('sha256').update(zlib.gzipSync(b,{level:9})).digest('hex');
const cache=fs.readFileSync('.firebase/hosting.ZGlzdFxjaGF2YXQtYmVyZXNoaXRcYnJvd3Nlcg.cache','utf8');
const live=new Map(cache.trim().split(/\r?\n/).map(row=>{const [p,,h]=row.split(',');return [p.replaceAll('\\','/'),h]}));
const browser=path.resolve(process.argv[2],'dist/chavat-bereshit/browser');
const all=fs.readdirSync(browser,{recursive:true}).map(p=>p.replaceAll('\\','/')).filter(p=>!p.split('/').some(x=>x.startsWith('.'))&&fs.statSync(path.join(browser,p)).isFile());
const missing=new Set(live.keys()),remaining=new Set(all),mapped=new Map();
const chunks=/\bchunk-[A-Z0-9]{8}\.js\b/g;
const sha1=b=>crypto.createHash('sha1').update(b).digest('hex');
const digests={};
for(let prior=-1;prior!==remaining.size;){
 prior=remaining.size;
 for(const p of remaining){
  const b=fs.readFileSync(path.join(browser,p));
  if(p==='ngsw.json')continue;
  const content=/\.(js|html)$/.test(p)?Buffer.from(b.toString().replace(chunks,m=>mapped.get(m)??m)):b;
  const value=hash(content);
  const candidates=[...missing].filter(x=>live.get(x)===value&&(x===p||(/^chunk-[A-Z0-9]{8}\.js$/.test(x)&&/^chunk-[A-Z0-9]{8}\.js$/.test(p))));
  if(candidates.length!==1)continue;
  const [name]=candidates;
  remaining.delete(p);missing.delete(name);mapped.set(p,name);digests['/'+name]=sha1(content);
 }
}
console.log({cache:live.size,build:all.length,matched:mapped.size,renamed:[...mapped].filter(([a,b])=>a!==b).length,unverified:[...remaining].slice(0,10)});
if(remaining.size===1&&missing.size===1&&missing.has('ngsw.json')&&remaining.size===1&&remaining.has('ngsw.json')){
 const sw=JSON.parse(fs.readFileSync(path.join(browser,'ngsw.json')));
 const mappedEntries=Object.keys(sw.hashTable).map(k=>'/'+mapped.get(k.slice(1)));
 if(mappedEntries.some(k=>!digests[k]))throw Error('Unknown worker path');
 if(process.argv[3]){
  const bytes=fs.readFileSync(process.argv[3]);
  const assert=require('node:assert/strict');
  assert.equal(hash(bytes),live.get('ngsw.json'),'Live manifest gzip hash differs');
  const expected=JSON.parse(bytes);
  assert(Number.isSafeInteger(expected.timestamp));
  assert.equal(mapped.size,live.size-1);
  sw.timestamp=expected.timestamp;
  sw.hashTable=Object.fromEntries(mappedEntries.map(k=>[k,digests[k]]));
  for(const [i,g] of sw.assetGroups.entries()){
   g.urls=g.urls.map(url=>'/'+mapped.get(url.slice(1))).sort();
   expected.assetGroups[i].urls.sort();
  }
  assert(require('node:util').isDeepStrictEqual(sw,expected),'Worker configuration differs');
  console.log('All assets and worker configuration equivalent after chunk mapping, URL sorting and build timestamp.');
 }else{console.log('Worker verification requires a hash-matched live ngsw.json');process.exitCode=2}
}else process.exitCode=1;
