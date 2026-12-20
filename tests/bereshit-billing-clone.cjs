// Preview only, through a local Supabase PostgREST instance. No provider or Firebase calls.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {createClient} = require('../functions/node_modules/@supabase/supabase-js');
const {reconcileMonthlyBilling} = require('../functions/lib/parent-billing-run.js');

async function main() {
  const {CLONE_ANON_KEY:key, CLONE_SECRETARY_JWT:jwt} = process.env;
  assert.ok(key && jwt, 'Set CLONE_ANON_KEY and CLONE_SECRETARY_JWT for the isolated local copy');
  const client = createClient('http://127.0.0.1:54321',key,{
    db: {schema:'bereshit_farm'},
    global:{headers:{Authorization:'Bearer '+jwt},fetch:(url,init)=>fetch(url,{...init,redirect:'error'})},
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  });
  const start = Date.now();
  const run = await reconcileMonthlyBilling(client,'2026-12-10',{mode:'preview'});
  const families = run.plans.filter(p=>p.changes.some(c=>c.kind==='offset'));
  const changes = run.plans.flatMap(p=>p.changes);
  const ids = changes.filter(c=>c.kind==='offset').map(c=>c.exception).sort();
  const removal = changes.filter(c=>c.kind==='remove');
  const expires = Math.min(...run.plans.map(p=>Date.parse(p.expiresAt)));
  const summary = {
    parents:run.plans.length,failed:run.failed.length,issues:run.issues,
    elapsedSeconds:(Date.now()-start)/1000,firstExpirySeconds:Math.floor((expires-Date.now())/1000),
    families:families.length,offsets:ids.length,offsetAgorot:run.offsets,
    before:families.reduce((n,p)=>n+p.before,0),remaining:families.reduce((n,p)=>n+p.remaining,0),
    zero:families.filter(p=>!p.remaining).length,removals:removal.length,removedAgorot:run.removed,
    missingAgorot:run.missing,
  };
  console.log(summary);
  assert.equal(run.failed.length,0);
  assert.ok(expires>Date.now());
  assert.ok(!ids.includes('7ddb477d-5364-4e83-8d63-ed210d9f0ecd'));
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(summary.parents,692);
  assert.equal(summary.families,19);
  assert.equal(summary.offsets,26);
  // SHA-256 of sorted exception ids from report 15, joined with commas.
  assert.equal(createHash('sha256').update(ids.join(',')).digest('hex'),
    '5b338162c1ff863a6a649a680124aea08a13bbd3d3c440c1addd1d4d41757b9d');
  assert.deepEqual([summary.before,run.offsets,summary.remaining,summary.zero],[360000,117000,243000,2]);
  assert.equal(run.missing,0);
  assert.equal(removal.length,1);
  assert.equal(removal[0].exception,'2813e3d7-9feb-4659-ad10-4fe7bae9f981');
  assert.equal(run.removed,4500);
  assert.ok(changes.every(c=>!['offset','remove','missing'].includes(c.kind) ||
    run.plans.some(p=>p.requiresApproval && p.changes.includes(c))));
  console.log('Preview matches the December reference. Review issues separately.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
