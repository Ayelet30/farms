const {hosting,rules}=require('./firebase-readonly.cjs');
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const local=fs.readFileSync('firestore.rules','utf8');
for(const scenario of ['ok','missing','changed','rules','extra']){
 test('offline Firebase verification '+scenario,async()=>{
  let reads=0;
  const get=async(service,path,query)=>{
   if(path.endsWith('/channels/live')){
    reads++;
    return {release:{name:scenario==='changed'&&reads>1?'r2':'r1',version:{name:'sites/bereshit-ac5d8/versions/a1'}}};
   }
   if(path.endsWith('/files')){
    if(!query.pageToken)return {files:[{path:'/a',hash:'abc'}],nextPageToken:'A+B'};
    assert.equal(query.pageToken,'A+B');
    return {files:[{path:'/__/firebase/init.js',hash:'js'},...(scenario==='missing'?[]:[{path:'/b',hash:'def'}]),
      ...(scenario==='extra'?[{path:'/extra',hash:'extra'}]:[])]};
   }
   if(path.endsWith('/releases/cloud.firestore'))return {rulesetName:'projects/bereshit-ac5d8/rulesets/test'};
   if(path.endsWith('/rulesets/test'))return {source:{files:[{content:scenario==='rules'?'different':local}]}};
   throw Error('Unexpected metadata path');
  };
  const result=hosting(get,{base:'local',files:{'/a':'abc','/b':'def'}});
  if(scenario==='changed')await assert.rejects(result);
  else assert.equal((await result).AllFilesMatch,!['missing','extra'].includes(scenario));
  assert.equal((await rules(get)).DefaultFirestoreRulesMatch,scenario!=='rules');
 });
}
