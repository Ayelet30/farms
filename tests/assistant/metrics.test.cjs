const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pilotBudget,estimateUsd,reservation}=require('../../functions/lib/assistant/budget');
const {report}=require('./metrics.cjs');
test('pending and uncertain attempts survive restart and settle exactly once with cache',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bereshit-metrics-'));
 const a=pilotBudget(dir),b=pilotBudget(dir);
 t.after(()=>{a.close();b.close();fs.rmSync(dir,{recursive:true,force:true})});
 const settle=a.reserve();
 assert.equal(b.snapshot().pending,reservation);
 settle.uncertain();
 assert.equal(b.snapshot().review,reservation);
 assert.equal(b.remaining(),5000000-reservation);
 assert.throws(()=>settle(20,10,21));
 settle(1000,100,800);
 assert.equal(estimateUsd(1000,100,800),.00066);
 assert.equal(b.snapshot().measured,660);
 assert.equal(b.snapshot().review,0);
 assert.throws(()=>settle.release());
 assert.equal(a.remaining(),5000000-660);
 b.reserve().release();
 assert.equal(a.snapshot().legacy,0);
});
test('orphaned attempt after crash moves to review without releasing budget',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bereshit-crash-'));
 const a=pilotBudget(dir);a.reserve();a.close();
 const db=new (require('node:sqlite').DatabaseSync)(path.join(dir,'synthetic-budget.sqlite'));
 db.exec('update pilot_attempts set created=unixepoch()-300');db.close();
 const b=pilotBudget(dir);
 t.after(()=>{b.close();fs.rmSync(dir,{recursive:true,force:true})});
 assert.equal(b.snapshot().review,reservation);assert.equal(b.remaining(),5000000-reservation);
});
test('quantiles, per-thread totals and unknown usage',()=>{
 const r=report([1,3,2,9].map((ms,i)=>({ms,usd:i===3?null:i/100,group:'qa',complexity:'simple',thread:i<2?1:2})));
 assert.equal(r.all.medianMs,2.5);assert.equal(r.all.p95Ms,9);assert.equal(r.all.unpriced,1);
 assert.equal(r.conversations[0].estimatedUsd,.01);assert.equal(r.complexity.simple.meanEstimatedUsd,.01);
});
