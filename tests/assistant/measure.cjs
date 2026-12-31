const assert=require('node:assert/strict');
const origin='http://127.0.0.1:4286';
async function post(route,data,idToken){
  const res=await fetch(origin+'/'+route,{method:'POST',headers:{origin,'Content-Type':'application/json',
    ...(idToken?{Authorization:'Bearer '+idToken}:{})},body:JSON.stringify(data)});
  assert.equal(res.status,200,route+' returned '+res.status);
  return res.json();
}
(async()=>{
  await require('./verify-demo.cjs')(origin);
  const {idToken,tenantToken,childId}=await post('fixture',{farm:0,role:'secretary'});
  const context={screen:'children',childId,parentUid:null,from:null,to:null};
  for(const question of ['איך מבטלים שיעור?','מהן הגדרות הביטול בחווה?','איך אני יודעת אם שיעור שבוטל מחויב בתשלום?']){
    const times=[];
    for(let i=0;i<3;i++){
      const start=performance.now();
      const reply=await post('assistant',{question,tenantToken,context,conversationId:null},idToken);
      assert.ok(reply.sourceReferences.length);
      times.push(Math.round(performance.now()-start));
      if(i===0) console.log(reply.answer,reply.tables);
    }
    console.log(question,times);
  }
})().catch(e=>{console.error(e.message);process.exitCode=1});
