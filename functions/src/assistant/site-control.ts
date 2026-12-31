import type {Firestore} from 'firebase-admin/firestore';
import {randomUUID} from 'node:crypto';
import {check,Tool,uuid} from './contracts';
import {cost,outputLimit,reservation} from './budget';

export const allocated:boolean=false; // This release cannot reserve provider spend.
export const siteAllowance=1_000_000; // Reserved from the existing local cap before paid activation.
export type Flag={enabled:boolean;farmId:string;testerUid:string;accessVerified:boolean;
  settingsVerified:boolean;modelEnabled:boolean;tools:Partial<Record<Tool,boolean>>;expiresMs:number};
export type Meter={minute:number;day:number;count:number;daily:number;owner:string;until:number;
  used:number;held:number;review:number;funded:boolean};
export function allowed(flag:Flag,tool:Tool){
  if(flag.tools?.[tool]!==true)return false;
  // Hard ceiling for this release, independent of remote switches.
  return tool==='searchSystemDocumentation';
}
export function permit(flag:Flag|undefined,uid:string,farm:string,now:number):asserts flag is Flag{
  check(flag?.enabled===true&&flag.accessVerified===true&&flag.testerUid===uid&&uid.length>0&&
    flag.farmId===farm&&uuid(farm)&&Number.isSafeInteger(flag.expiresMs)&&flag.expiresMs>now&&
    allowed(flag,'searchSystemDocumentation'));
}
export function admit(m:Meter,id:string,now:number):Meter{
  check(m&&[m.minute,m.day,m.count,m.daily,m.until,m.used,m.held,m.review].every(x=>Number.isSafeInteger(x)&&x>=0)
    &&m.used>=m.held+m.review&&m.used<=siteAllowance&&typeof m.owner==='string',503);
  check(m.until<=now,429);
  const minute=Math.floor(now/60000),day=Math.floor(now/86400000);
  const count=minute===m.minute?m.count+1:1,daily=day===m.day?m.daily+1:1;
  check(count<=12&&daily<=300,429);
  return {...m,minute,day,count,daily,owner:id,until:now+45000,held:0,review:m.review+m.held};
}
export function hold(m:Meter,id:string,now:number):Meter{
  check(m.owner===id&&m.until>now&&m.funded===true&&m.held===0&&m.used+reservation<=siteAllowance,429);
  return {...m,held:reservation,used:m.used+reservation};
}
export function finish(m:Meter,id:string,actual?:number):Meter{
  check(m.owner===id&&id.length>0,409);
  if(actual!==undefined)check(Number.isSafeInteger(actual)&&actual>0&&actual<=m.held,503);
  return {...m,owner:'',until:0,held:0,review:m.review+(actual===undefined?m.held:0),
    used:m.used-m.held+(actual??m.held)};
}

export async function acquire(store:Firestore,uid:string,farm:string){
  const flags=store.doc('assistantPilot/config'),meter=store.doc('assistantPilot/meter');
  const id=randomUUID();
  const ticket=await store.runTransaction(async tx=>{
    const cfg=await tx.get(flags);
    const flag=cfg.data() as Flag|undefined;
    permit(flag,uid,farm,Date.now());
    const row=await tx.get(meter);
    tx.set(meter,admit(row.data() as Meter,id,Date.now()));
    return {flag,revision:cfg.updateTime!};
  });
  let actual:number|undefined;
  const fresh=async()=>{
    const cfg=await flags.get();
    check(cfg.updateTime?.isEqual(ticket.revision));
    permit(cfg.data() as Flag,uid,farm,Date.now());
  };
  return {
    flag:ticket.flag,fresh,
    async reserve(){
      await store.runTransaction(async tx=>{
        const cfg=await tx.get(flags);
        check(allocated&&cfg.updateTime?.isEqual(ticket.revision)&&ticket.flag.modelEnabled===true);
        permit(cfg.data() as Flag,uid,farm,Date.now());
        const row=await tx.get(meter);
        tx.set(meter,hold(row.data() as Meter,id,Date.now()));
      });
    },
    measure(input:number,output:number,cached=0){
      check(actual===undefined&&Number.isSafeInteger(input)&&input>0&&input<=400000&&
        Number.isSafeInteger(output)&&output>=0&&output<=outputLimit&&
        Number.isSafeInteger(cached)&&cached>=0&&cached<=input,502);
      actual=cost(input,output,cached);
    },
    async close(){
      await store.runTransaction(async tx=>{
        const row=await tx.get(meter);
        tx.set(meter,finish(row.data() as Meter,id,actual));
      });
    }
  };
}
export type Ticket=Awaited<ReturnType<typeof acquire>>;
