import {bootstrapApplication} from '@angular/platform-browser';
import {Component,signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {AssistantPanel} from '../app/assistant/panel';
import {Context,Screen,Destination,Session,destinations} from '../app/assistant/assistant.service';
import {PageHeaderComponent} from '../app/shared/components/page-header/page-header.component';

@Component({
 selector:'app-demo',standalone:true,imports:[FormsModule,AssistantPanel,PageHeaderComponent],
 templateUrl:'./demo.html',styleUrl:'./demo.scss',
})
class Demo {
  pages=(Object.keys(destinations) as Screen[]).filter(s=>s!=='regulations');
  role='secretary';
  farm=0;
  labels=destinations;
  session=signal<Session|null>(null);
  status=signal('');
  parentUid='parent-shared';
  selected='';
  go(d:Destination){
    this.screen=d.screen;
    if(d.childId)this.childId=d.childId;
    if(d.parentUid)this.parentUid=d.parentUid;
    this.selected=d.date?'מועד בלוח · '+d.date:d.childId||d.parentUid?'כרטיס שנבחר בחיפוש':this.labels[d.screen];
  }
  childId='';
  from='2026-12-01';
  to='2026-12-31';
  screen:Screen='children';
  private generation=0;
  constructor(){void this.login();}
  get context():Context {
    return {screen:this.screen,childId:this.screen==='children'?this.childId||null:null,
      parentUid:this.screen==='parents'?this.parentUid:null,from:this.from||null,to:this.to||null};
  }
  async login(){
    this.session.set(null);
    const version=++this.generation;
    this.status.set('מתחברת לסביבת הבדיקה…');
    try {
      const response=await fetch('/fixture',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({farm:this.farm,role:this.role})});
      if(!response.ok)throw Error();
      const {tenantToken,idToken,childId}=await response.json();
      if(version!==this.generation)return;
      this.childId=childId;this.selected='';this.parentUid='parent-shared';
      this.session.set({scope:String(version),credentials:async()=>({tenantToken,idToken})});
      this.status.set(this.role==='secretary'?'':'העוזר זמין למזכירה בלבד.');
    }catch{if(version===this.generation)this.status.set('אין חיבור לאמולטור האימות. הפעילי אותו ונסי שוב.');}
  }
}
bootstrapApplication(Demo);
