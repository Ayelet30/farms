// Manual only. Never part of npm test. Fixed synthetic prompts and no customer input.
const {requireFn,childId}=require('./fixtures.cjs');
const {localProvider}=requireFn('./lib/assistant/provider');
const {dispatch}=requireFn('./lib/assistant/orchestrator');
const {pilotModel}=requireFn('./lib/assistant/budget');
const origin='http://127.0.0.1:4286';

// Reuse the operator's running session without receiving or storing the provider key.
async function runningDemo(){
  const info=await require('./verify-demo.cjs')(origin,'openai');
  if(info.connection?.model!==pilotModel||!(info.connection?.input>0))
    throw Error('Live demo required');
  async function post(route,body,token){
    const response=await fetch(origin+route,{method:'POST',redirect:'error',signal:AbortSignal.timeout(27000),
      headers:{origin,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
      body:JSON.stringify(body)});
    return {status:response.status,body:await response.json()};
  }
  const login=await post('/fixture',{farm:0,role:'secretary'});
  const {idToken,tenantToken,childId:card}=login.body;
  if(login.status!==200||card!==childId||!idToken||!tenantToken)throw Error('Synthetic fixture required');
  const dbPath=require('node:path').join(require('node:os').homedir(),'.bereshit-ai','synthetic-budget.sqlite');
  const db=new (require('node:sqlite').DatabaseSync)(dbPath,{readOnly:true});
  const read=db.prepare('SELECT used FROM budget WHERE id=1');
  return {
    async ask(payload){
      const start=performance.now(),before=read.get().used;
      const r=await post('/assistant',{...payload,tenantToken},idToken);
      const delta=read.get().used-before;
      return {...r,measured:delta>0&&delta<100000,metrics:{ms:Math.round(performance.now()-start),budgetDeltaMicroUsd:delta}};
    },
    close:()=>db.close(),
  };
}
async function standalone(){
  if(process.env.ASSISTANT_PROVIDER!=='openai')throw Error('Approval required');
  const provider=localProvider(process.env,()=>process.env.OPENAI_API_KEY);
  if(provider.mode!=='openai')throw Error('Real provider required');
  const f=await require('./database.cjs').database(async()=>({uid:'office'}));
  f.cfg.provider=provider;
  return {
    async ask(payload){
      const r=await dispatch(f.cfg,'Bearer synthetic',{...payload,tenantToken:f.issue()},new AbortController().signal);
      const {calls,ms,input,output,tools}=f.events.at(-1);
      return {...r,measured:calls>0&&input>0,metrics:{ms,input,output,calls,tools}};
    },
    close:f.close,
  };
}
async function main(){
  if(!process.argv.includes('--approved-paid-check'))throw Error('Approval required');
  const demo=process.argv.includes('--running-demo')?await runningDemo():await standalone();
  const context={screen:'children',childId,parentUid:null,from:'2026-12-01',to:'2026-12-31'};
  let conversationId=null;
  try{
    const cases=[
      ['כמה שעורים היו לו בדצמבר 2026?',r=>r.tables[0]?.rows.length===7&&r.tables[0].rows.filter(row=>row[3]==='התקיים').length===3],
      ['תראי לי את הביטולים שלו',r=>r.tables[0]?.rows.map(row=>row[3]).join('|')==='ביטול · לא ידוע|ביטול · חווה|ביטול · הורה'],
      ['למה משפחת כהן חויבה יותר בדצמבר 2026?',r=>r.answer.includes('150.00')&&r.tables[1]?.rows[3]?.[1]==='₪-50.00'&&r.financialBreakdown[0]?.amountAgorot===35000],
      ['ומה היה בנובמבר 2026?',r=>r.financialBreakdown[1]?.amountAgorot===20000],
      ['איך מחייבים הורה?',r=>r.navigationLinks.includes('billing')&&!r.financialBreakdown.length],
      ['מהן הגדרות הביטול בחווה?',r=>r.tables[0]?.rows[0][0].includes('24 שעות')&&r.tables[0].rows[2][1]==='שיעור המקור אינו מחויב'],
      ['כמה היא צריכה לשלם בדצמבר 2026?',r=>r.financialBreakdown.map(x=>x.amountAgorot).join(',')==='35000,0,0,35000'],
      ['חפשי ילד יובל לוי',r=>r.actions?.filter(x=>x.choice).length===2&&!r.financialBreakdown.length],
    ];
    for(const [index,[question,accept]] of cases.entries()){
      const r=await demo.ask({question,context,conversationId});
      const pass=!!(r.status===200&&r.measured&&accept(r.body));
      console.log(JSON.stringify({index:index+1,status:r.status,pass,...r.metrics,
        tableSizes:r.body.tables?.map(t=>t.rows.length),cards:r.body.financialBreakdown?.length,
        options:r.body.actions?.filter(a=>a.choice).length??0,missing:r.body.missingInformation?.length}));
      if(!pass)process.exitCode=1;
      if(r.status!==200||!r.measured)break;
      conversationId=r.body.conversationId;
    }
  }finally{await demo.close()}
}
main().catch(()=>{console.error('Paid quality check blocked or unavailable.');process.exitCode=1});
