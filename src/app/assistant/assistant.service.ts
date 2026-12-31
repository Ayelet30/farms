import {Injectable} from '@angular/core';
import type {Answer,Context,Screen,Destination} from '../../../functions/src/assistant/contracts';
export type {Answer,Context,Screen,Destination};
export type Session={site?:boolean;scope:string; credentials:()=>Promise<{idToken:string;tenantToken:string;anonKey?:string}>};
export const destinations:Record<Screen,string>={
  children:'ילדים בחווה',parents:'הורים בחווה',schedule:'לוח שיעורים',billing:'ניהול חיובים',home:'מזכירות',
  'instructors':'מדריכים בחווה',
  'independent-riders':'רוכבים עצמאיים',
  'horses':'סוסים בחווה',
  'arenas':'מגרשים בחווה',
  'rider-services':'זימון שירות לסוס',
  'regulations':'תקנונים',
  'intakes':'אינטקים',
  'appointment':'זימון תורים',
  'messages':'יצירת קשר',
  'rider-service-tasks':'משימות שירותים',
  'rider-billing':'חיובי רוכבים',
  'claims':'טיפול בתביעות',
  'waitlist':'רשימת המתנה',
  'parent-offers':'ניהול הצעות',
  'monthly-summary':'סיכום וגרפים',
  'requests':'בקשות ואישורים',
  'payments':'תשלומים וחשבוניות',
  'settings':'הגדרות חווה',
};
@Injectable({providedIn:'root'})
export class AssistantService {
  async checkSite(session:Session,signal:AbortSignal):Promise<number>{
    const {idToken,tenantToken,anonKey}=await session.credentials();
    signal.throwIfAborted();
    const res=await fetch('/assistant',{method:'POST',redirect:'error',cache:'no-store',signal,
      headers:{'X-Site-Anon':anonKey??'',Authorization:'Bearer '+idToken,'Content-Type':'application/json'},
      body:JSON.stringify({tenantToken,probe:true})});
    if(!res.ok)throw res.status;
    const data=await res.json();
    if(data.enabled!==true||!Number.isSafeInteger(data.expiresMs)||data.expiresMs<=Date.now())throw 403;
    return data.expiresMs;
  }
  async request(session:Session,context:Context,question:string,conversationId:string|null,signal:AbortSignal,
    progress:(stage:string)=>void,provider:(name:string)=>void) {
    const {idToken,tenantToken,anonKey}=await session.credentials();
    signal.throwIfAborted();
    progress("פרטי החיבור התקבלו");
    // Card identifiers stay in the page while the pilot is restricted to general help.
    if(session.site)context={screen:context.screen,from:null,to:null,childId:null,parentUid:null};
    const res=await fetch('/assistant',{method:'POST',redirect:'error',cache:'no-store',signal,
      headers:{...(session.site?{'X-Site-Anon':anonKey??''}:{}),Accept:'application/x-ndjson',Authorization:'Bearer '+idToken,'Content-Type':'application/json'},
      body:JSON.stringify({tenantToken,question,context,conversationId})});
    if(!res.ok) throw res.status;
    let value;
    if(res.headers.get('content-type')==='application/x-ndjson'){
      const reader=res.body!.pipeThrough(new TextDecoderStream()).getReader();
      let pending='';
      for(;;){
        const chunk=await reader.read();
        if(chunk.done)break;
        const lines=(pending+chunk.value).split('\n');
        pending=lines.pop()!;
        for(const line of lines){
          const event=JSON.parse(line);
          if(typeof event.stage==='string')progress(event.stage);
          else if(event.status!==200)throw event.status;
          else value=event.body;
        }
      }
      if(!value)throw 502;
    }else value=await res.json();
    if (!question) {
      if(value.enabled!==true) throw 403;
      provider(value.provider==='openai'?'OpenAI · אמיתי':'Mock · מדומה');
      return null;
    }
    if(typeof value.answer!=='string' || typeof value.conversationId!=='string' ||
      !Array.isArray(value.navigationLinks) || !value.navigationLinks.every((x:unknown)=>
        typeof x==='string' && Object.hasOwn(destinations,x))) throw 502;
    return value as Answer;
  }
}
