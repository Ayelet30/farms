// The operator explicitly selects the paid suite. Each batch uses the same SQLite budget.
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const {report}=require('./metrics.cjs');
const {pilotModel}=require('../../functions/lib/assistant/budget');
async function run(){
 const live=process.argv.includes('--live-stdin');
 const mode=live?'openai':'mock';
 const secret=Buffer.alloc(1030);
 let size=0;
 try{
  if(live){
   if(!process.argv.includes('--approved-paid-check')||process.stdin.isTTY||process.env.ASSISTANT_PROVIDER!=='openai')throw Error();
   for await(const buf of process.stdin){
     if(size+buf.length>secret.length)throw Error();
     size+=buf.copy(secret,size);
     buf.fill(0);
   }
   if(size<20)throw Error();
  }
  const results={mode,model:live?pilotModel:null},all=[];
  const original=[];
  for(const set of ['evaluation','holdout','generalization']){
   const cases=require('./'+set+'.json'),events=[];
   const batches=live?(set==='evaluation'?9:set==='generalization'?2:1):1;
   for(let n=1;n<=batches;n++){
    const args=['tests/assistant/evaluate.cjs'];
    if(set!=='evaluation')args.push('--'+set);
    if(live)args.push('--batch='+n,'--live-stdin','--approved-paid-check');
    const r=spawnSync(process.execPath,args,{stdio:['pipe','inherit','inherit'],windowsHide:true,input:secret.subarray(0,size)});
    if(![0,2].includes(r.status))throw Error();
    const batch=JSON.parse(fs.readFileSync('docs/smart-ai-pilot/rerun/'+set+'-'+mode+(live?'-'+n:'')+'.json','utf8'));
    if(batch.mode!==mode||batch.model!==results.model||batch.holdout!==(set==='holdout')||batch.batch!==(live?n:0)||
       batch.events.some(e=>e.status!==200||live&&(e.trace.local?e.calls!==0||e.input||e.output:!e.input||!e.output)))throw Error();
    events.push(...batch.events);
   }
   if(events.length!==cases.length||events.some((e,i)=>e.index!==i+1))throw Error();
   results[set]={summary:report(events),passed:events.filter(e=>e.pass).length,
     failed:events.filter(e=>!e.pass).map(e=>({index:e.index,resolution:e.resolution,
       checks:Object.keys(e.checks).filter(k=>e.checks[k]===false)}))};
   if(set!=='generalization')original.push(...events.map(e=>({...e,thread:set+'-'+e.thread})));
   all.push(...events.map(e=>({...e,thread:set+'-'+e.thread})));
  }
  results.original=report(original);
  results.summary=report(all);
  const file='docs/smart-ai-pilot/rerun/suite-'+mode+'.json';
  fs.writeFileSync(file,JSON.stringify(results,null,2)+'\n');
  require('./rerun-report.cjs').writeReport(mode);
  console.log(file,'passed',results.evaluation.passed,results.holdout.passed,results.generalization.passed,'estimated USD',results.summary.all.estimatedUsd);
  if(all.some(e=>!e.pass))process.exitCode=2;
 }finally{secret.fill(0)}
}
run().catch(()=>{console.error('Suite stopped. Only completed batches have valid results.');process.exitCode=1});
