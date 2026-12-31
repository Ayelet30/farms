import {randomUUID} from 'node:crypto';
import {check} from './contracts';
import type {Topic} from './privacy';

// Ephemeral per-instance conversation scope. The site enforces quotas independently in Firestore.
const ttl=15*60*1000;
import type {Memory} from './business';
type Session={memory?:Memory;scope:string; until:number; busy:boolean; topic?:Topic};
export class PilotState {
  private sessions=new Map<string,Session>();
  private counters=new Map<string,{count:number;until:number}>();
  constructor(private quota=300,private rpm=12,private clock=Date.now) {}
  enter(scope:string, tenant:string,uid:string,id:string|null) {
    const now=this.clock();
    for (const [k,s] of this.sessions) if (s.until<=now) this.sessions.delete(k);
    for (const [k,c] of this.counters) if (c.until<=now) this.counters.delete(k);
    const consume=(key:string,limit:number,period:number)=>{
      const c=this.counters.get(key) ?? {count:0,until:now+period};
      check(c.count<limit,429);
      c.count++;
      this.counters.set(key,c);
    };
    consume('u:'+uid,this.rpm,60000);
    consume('f:'+tenant,4*this.rpm,60000);
    consume('q:'+tenant,this.quota,86400000);
    const session:Session|undefined=id ? this.sessions.get(id) : {scope,until:now+ttl,busy:false};
    check(session && session.scope===scope && session.until>now,409);
    check(!session.busy,409);
    const key=id ?? randomUUID();
    session.busy=true;
    this.sessions.set(key,session);
    const memory:Memory=structuredClone(session.memory??{actions:[]});
    return {key,memory,previous:session.topic,finish:(topic?:Topic)=>{
      session.busy=false;
      if (topic) {session.memory=memory;session.topic=topic;session.until=this.clock()+ttl;}
      else if (!id) this.sessions.delete(key);
    }};
  }
}
