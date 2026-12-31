// One non-refundable operator allocation from the original local USD 5 ledger.
// Never create a fresh budget. No cloud writes.
const {DatabaseSync}=require('node:sqlite');
const {join}=require('node:path');
const {homedir}=require('node:os');
const {existsSync}=require('node:fs');
const amount=1_000_000;
function allocation(apply=false,folder=join(homedir(),'.bereshit-ai')){
 const path=join(folder,'synthetic-budget.sqlite');
 if(!existsSync(path))throw Error('Original operator ledger required');
 const db=new DatabaseSync(path,{readOnly:!apply});
 try{
  db.exec('PRAGMA busy_timeout=3000');
  if(apply){
   db.exec('PRAGMA synchronous=FULL; BEGIN IMMEDIATE');
   db.exec('CREATE TABLE IF NOT EXISTS pilot_site (id INTEGER PRIMARY KEY CHECK(id=1), amount INTEGER NOT NULL) STRICT');
   const inserted=db.prepare('INSERT OR IGNORE INTO pilot_site VALUES(1,?)').run(amount);
   if(inserted.changes&&db.prepare('UPDATE budget SET used=used+? WHERE id=1 AND used BETWEEN 0 AND ?').run(amount,5_000_000-amount).changes!==1)
    throw Error('Insufficient unreserved budget');
  }
  const row=db.prepare('SELECT used,amount FROM budget JOIN pilot_site USING(id) WHERE id=1').get();
  if(row?.amount!==amount||row.used<amount||row.used>5_000_000)throw Error('Invalid allocation');
  if(apply)db.exec('COMMIT');
  return {allocated:amount,localRemaining:5_000_000-row.used};
 }finally{db.close()}
}
module.exports={allocation};
if(require.main===module)console.log(allocation(process.argv[2]==='--allocate-site-once'));
