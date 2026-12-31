import {mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {check} from './contracts';

// Standard tier, text-only Responses, no hosted tools. USD per million tokens.
export const pilotModel='gpt-5.4-mini-2026-03-17';
export const pilotPrice={input:0.75,cached:0.075,output:4.50};
export const outputLimit=512;
const limit=5_000_000; // integer microdollars
export function estimateUsd(input:number,output:number,cached=0,price:{input:number;cached?:number;output:number}=pilotPrice){
  return ((input-cached)*price.input+cached*(price.cached??price.input)+output*price.output)/1e6;
}
export const cost=(input:number,output:number,cached=0)=>Math.ceil(((input-cached)*750+cached*75+output*4500)/1000);
// Reserve the entire model context, even though the allowlisted prompt is tiny.
// Keep that reservation if a request times out or usage cannot be verified.
export const reservation=cost(400_000,outputLimit);

interface Connection {
  exec(sql:string):void;
  prepare(sql:string):{
    run(...params:(string|number)[]):{changes:number;lastInsertRowid:number};
    get():{used:number;pending:number;review:number;measured:number};
  };
  close():void;
}

export function pilotBudget(folder=join(homedir(),'.bereshit-ai')){
  // Lazy load. Only the local paid pilot needs Node 22.13+ with SQLite.
  const {DatabaseSync}=require('node:sqlite');
  mkdirSync(folder,{recursive:true,mode:0o700});
  const db:Connection=new DatabaseSync(join(folder,'synthetic-budget.sqlite'));
  db.exec(`PRAGMA busy_timeout=3000;
    PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS budget (
      id INTEGER PRIMARY KEY CHECK(id=1), used INTEGER NOT NULL CHECK(used>=0)
    ) STRICT;
    INSERT OR IGNORE INTO budget VALUES(1,0);
    CREATE TABLE IF NOT EXISTS pilot_attempts (
      id INTEGER PRIMARY KEY, created INTEGER NOT NULL, state TEXT NOT NULL,
      held INTEGER NOT NULL, charged INTEGER NOT NULL DEFAULT 0
    ) STRICT;
    UPDATE pilot_attempts SET state='review' WHERE state='pending' AND created<unixepoch()-90;`);
  function atomic<T>(fn:()=>T){
    db.exec('BEGIN IMMEDIATE');
    try{const value=fn();db.exec('COMMIT');return value}
    catch(e){db.exec('ROLLBACK');throw e}
  }
  const debit=db.prepare('UPDATE budget SET used=used+? WHERE id=1 AND used<=?');
  const refund=db.prepare('UPDATE budget SET used=used-? WHERE id=1 AND used>=?');
  return {
    snapshot(){
      const r=db.prepare(`SELECT used,
        coalesce(sum(case when state='pending' AND created>=unixepoch()-90 then held else 0 end),0) pending,
        coalesce(sum(case when state='review' OR (state='pending' AND created<unixepoch()-90) then held else 0 end),0) review,
        coalesce(sum(charged),0) measured FROM budget LEFT JOIN pilot_attempts ON true WHERE budget.id=1`).get();
      return {...r,legacy:r.used-r.pending-r.review-r.measured,remaining:limit-r.used};
    },
    remaining:()=>limit-db.prepare('SELECT used FROM budget WHERE id=1').get().used,
    close:()=>db.close(),
    reserve(){
      const id=atomic(()=>{
        check(debit.run(reservation,limit-reservation).changes===1,429);
        return db.prepare("INSERT INTO pilot_attempts(created,state,held) VALUES(unixepoch(),'pending',?)").run(reservation).lastInsertRowid;
      });
      const finish=(unused:number)=>atomic(()=>{
        check(db.prepare("UPDATE pilot_attempts SET state=?,held=0,charged=? WHERE id=? AND state IN ('pending','review')")
          .run(unused===reservation?'rejected':'measured',reservation-unused,id).changes===1,502);
        check(refund.run(unused,unused).changes===1,503);
      });
      const settle=(input:number,output:number,cached=0)=>{
        check(Number.isSafeInteger(cached)&&cached>=0&&cached<=input,502);
        check(Number.isSafeInteger(input)&&input>0&&input<=400_000&&
          Number.isSafeInteger(output)&&output>=0&&output<=outputLimit,502);
        finish(reservation-cost(input,output,cached));
      };
      // Explicit pre-generation rejection only. Ambiguous failures stay reserved.
      return Object.assign(settle,{release:()=>finish(reservation),
        uncertain:()=>db.prepare("UPDATE pilot_attempts SET state='review' WHERE id=? AND state='pending'").run(id)});
    }
  };
}
