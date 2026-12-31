// Only closed categories and aggregate measurements. No credential, name, prompt or response.
function summary(events){
  const times=events.map(e=>e.ms).sort((a,b)=>a-b);
  const n=times.length;
  const priced=events.filter(e=>Number.isFinite(e.usd));
  const sum=k=>events.reduce((total,e)=>total+(e[k]??0),0);
  const scores={};
  for(const metric of new Set(events.flatMap(e=>Object.keys(e.checks??{})))){
    const checked=events.filter(e=>typeof e.checks[metric]==='boolean');
    scores[metric]={pass:checked.filter(e=>e.checks[metric]).length,tested:checked.length};
  }
  return {n,medianMs:n?(times[Math.floor((n-1)/2)]+times[Math.floor(n/2)])/2:null,p95Ms:n?times[Math.ceil(.95*n)-1]:null,
    calls:sum('calls'),tools:sum('tools'),input:sum('input'),output:sum('output'),
    cached:events.some(e=>e.cached!=null)?sum('cached'):null,
    estimatedUsd:priced.length?sum('usd'):null,unpriced:n-priced.length,
    meanEstimatedUsd:priced.length?sum('usd')/priced.length:null,...(Object.keys(scores).length?{scores}:{})};
}
function report(events){
  const group=k=>Object.fromEntries([...new Set(events.map(e=>e[k]))].map(v=>[v,summary(events.filter(e=>e[k]===v))]));
  return {all:summary(events),categories:group('group'),complexity:group('complexity'),
    conversations:Object.entries(group('thread')).map(([id,{n,estimatedUsd,unpriced}])=>({id,n,estimatedUsd,unpriced}))};
}
module.exports={summary,report};
