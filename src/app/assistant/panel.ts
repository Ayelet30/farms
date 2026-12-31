import {NgZone,Component,ElementRef,EventEmitter,Input,OnChanges,OnDestroy,Output,ViewChild,inject,signal} from '@angular/core';
import {CurrencyPipe,DatePipe} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {A11yModule} from '@angular/cdk/a11y';
import {Answer,AssistantService,Context,Destination,Session,destinations} from './assistant.service';

@Component({
  selector:'app-bereshit-ai',standalone:true,
  imports:[FormsModule,DatePipe,CurrencyPipe,A11yModule],
  templateUrl:'./panel.html',styleUrl:'./panel.scss',
})
export class AssistantPanel implements OnChanges,OnDestroy {
  private api=inject(AssistantService);
  @Input({required:true}) session:Session|null=null;
  @Input({required:true}) context!:Context;
  @Output() navigate=new EventEmitter<Destination>();
  @ViewChild('history') history?:ElementRef<HTMLElement>;
  @ViewChild('box') box?:ElementRef<HTMLTextAreaElement>;
  @ViewChild('launch') launch?:ElementRef<HTMLButtonElement>;
  provider=signal('');
  progress=signal('');
  enabled=signal(false);
  open=signal(false);
  busy=signal(false);
  error=signal('');
  copied=signal('');
  entries=signal<{q:string;r?:Answer}[]>([]);
  feedback=signal<Record<string,string>>({});
  rate(id:string,rating:string){
    this.feedback.update(old=>({...old,[id]:rating}));
  }
  async exportFeedback(){
    const counts:Record<string,number>={};
    for(const {r} of this.entries()){
      if(!r)continue;
      const rating=this.feedback()[r.requestId];
      if(!rating)continue;
      const group=[this.context.screen,r.category??'unknown',rating].join(' · ');
      counts[group]=(counts[group]??0)+1;
    }
    try{await navigator.clipboard.writeText(JSON.stringify(counts))}
    catch{this.error.set('הדפדפן חסם העתקה.')}
  }
  draft='';
  labels=destinations;
  private scope='';
  private contextKey='';
  private id:string|null=null;
  private controller?:AbortController;
  private expiry?:ReturnType<typeof setTimeout>;
  private generation=0;
  private zone=inject(NgZone);
  private access?:AbortController;
  private recheck?:ReturnType<typeof setTimeout>;
  private deadline?:ReturnType<typeof setTimeout>;
  private hidePilot(){
    this.access?.abort();
    clearTimeout(this.recheck);clearTimeout(this.deadline);
    this.reset();this.enabled.set(false);this.open.set(false);
  }
  private async verifySite(session:Session,access:AbortController){
    try{
      const until=await this.api.checkSite(session,AbortSignal.any([access.signal,AbortSignal.timeout(25000)]));
      if(access.signal.aborted)return;
      this.enabled.set(true);
      this.provider.set('בטא · הדרכה בלבד');
      clearTimeout(this.deadline);
      this.zone.runOutsideAngular(()=>{
        this.deadline=setTimeout(()=>this.zone.run(()=>this.hidePilot()),Math.max(0,until-Date.now()));
        this.recheck=setTimeout(()=>void this.zone.run(()=>this.verifySite(session,access)),60000);
      });
    }catch{
      if(!access.signal.aborted)this.hidePilot();
    }
  }
  get suggestions() {
    if(this.session?.site)return ['איך מבטלים שיעור?', 'איך מזמינים תור?', 'איך מזיזים שיעור?'];
    const follow=this.entries().at(-1)?.r?.suggestedQuestions;
    if(follow?.length) return follow;
    const check='איך אני יודעת אם שיעור שבוטל מחויב בתשלום?';
    const settings='מהן הגדרות הביטול בחווה?';
    if(this.context.screen==='instructors'||this.context.screen==='monthly-summary')return ['מה השכר של רוני גל בדצמבר 2026?','איך בודקים תעריפי שכר?'];
    if(this.context.screen==='claims')return ['למה הדיווח לכללית של יובל כהן נכשל בדצמבר 2026?','איך בודקים מצב דיווח?'];
    if(this.context.screen==='appointment')return ['איך משבצים השלמה?','איך מזמינים תור?'];
    if(this.context.screen==='children')return ['מה סטטוס ההפניה שלו?','האם הוא זכאי להשלמה?','כמה שיעורים היו לו בדצמבר 2026?',check];
    if(this.context.screen==='schedule') return ['איך מבטלים שיעור?',settings];
    if(this.context.screen==='billing') return ['איך לבצע חיוב ידני?',check];
    if(this.context.screen==='parents') return ['מה קורה כשהורה ביטל שיעור?',settings];
    return ['למה משפחת כהן חויבה יותר בדצמבר 2026?', 'כמה שיעורים היו לו בדצמבר 2026?',check];
  }
  ngOnChanges() {
    const scope=this.session?.scope??'';
    const contextKey=JSON.stringify(this.context);
    if(scope===this.scope && contextKey===this.contextKey)return;
    const changed=scope!==this.scope;
    this.scope=scope;
    this.contextKey=contextKey;
    this.reset();
    if(changed)this.hidePilot();
    if(this.session?.site){
      if(changed){
        this.access=new AbortController();
        void this.verifySite(this.session,this.access);
      }
    }else if(scope&&!this.enabled()) void this.ask('');
  }
  toggle(){
    if(!this.enabled())return;
    if(this.open()){if(this.session?.site)this.reset();else this.stop();this.open.set(false);setTimeout(()=>this.launch?.nativeElement.focus());}
    else {this.open.set(true);setTimeout(()=>{this.box?.nativeElement.focus();this.scroll();});}
  }
  stop(){
    this.generation++;
    this.controller?.abort();
    if(this.busy()){
      this.draft=this.session?.site?'':this.entries().at(-1)?.q??'';
      this.entries.update(list=>list.slice(0,-1));
      this.busy.set(false);
    }
  }
  reset(){
    this.stop();clearTimeout(this.expiry);
    this.draft='';this.id=null;this.feedback.set({});this.error.set('');this.entries.set([]);this.copied.set('');
  }
  onKey(event:KeyboardEvent) {
    if(event.key==='Enter' && !event.shiftKey && !event.isComposing){
      event.preventDefault();
      this.send();
    }
  }
  async send(value=this.draft){
    if(this.open()&&value.trim()&&this.enabled()&&!this.busy()) await this.ask(value.trim());
  }
  private scroll(){
    const el=this.history?.nativeElement;
    if(el) el.scrollTop=el.scrollHeight;
  }
  act(ref:string,label:string){
    if(!this.busy())void this.ask(label,'@'+ref);
  }
  private async ask(q:string,payload=q) {
    if(!this.session||this.session.site&&!this.open())return;
    const version=++this.generation;
    const controller=this.controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),27000);
    if(q){
      this.progress.set('מתחברת…');this.busy.set(true);this.error.set('');this.draft='';
      this.entries.update(list=>[...list.slice(-19),{q:this.session?.site?'השאלה שלך':q}]);
      setTimeout(()=>this.scroll());
      clearTimeout(this.expiry);
      this.expiry=setTimeout(()=>{this.reset();this.open.set(false);},900000);
    }
    try {
      const r=await this.api.request(this.session,this.context,payload,this.id,controller.signal,
        stage=>{if(version===this.generation)this.progress.set(stage);},
        mode=>{if(version===this.generation)this.provider.set(mode);});
      if(version!==this.generation)return;
      if(!r){this.enabled.set(true);return;}
      if(r.destination){
        this.entries.update(list=>list.slice(0,-1));
        this.busy.set(false);
        this.navigate.emit(r.destination);
        this.toggle();
        return;
      }
      this.id=r.conversationId;
      this.entries.update(list=>[...list.slice(0,-1),{q:this.session?.site?'השאלה שלך':q,r}]);
      setTimeout(()=>{
        this.history?.nativeElement.querySelector('.ai-question:last-of-type')?.scrollIntoView({block:'start'});
        this.box?.nativeElement.focus({preventScroll:true});
      });
    }catch(e){
      if(version!==this.generation)return;
      if(this.session.site&&(e===401||e===403||e===404)){
        this.hidePilot();this.error.set('הפיילוט אינו זמין לחשבון הזה או שהחיבור פג.');return;
      }
      if(!q || e===401||e===403){this.reset();this.enabled.set(false);this.open.set(false);return;}
      if(e===409){this.reset();this.error.set('השיחה אינה זמינה עוד. אפשר להתחיל שיחה חדשה.');return;}
      this.entries.update(list=>list.slice(0,-1));this.draft=this.session.site?'':q;
      this.error.set(e===422?'הכלי הדרוש לשאלה זו כבוי בפיילוט. אפשר לבקש הדרכה כללית.':e===413?'התקבלו תוצאות רבות. נסי טווח קצר יותר או שם מלא.':e===429?'הגעת למגבלת השימוש. נסי שוב מאוחר יותר.':
        controller.signal.aborted||e===504?'זמן ההמתנה הסתיים. נסי שוב.':'לא התקבלה תשובה. בדקי את החיבור ונסי שוב.');
    }finally{
      clearTimeout(timeout);
      if(version===this.generation)this.busy.set(false);
    }
  }
  async copy(r:Answer){
    try {
      await navigator.clipboard.writeText([r.answer,...r.financialBreakdown.map(f=>f.label+' · ₪'+(f.amountAgorot/100).toFixed(2)),...r.tables.flatMap(t=>t.rows.map(row=>row.join(' · '))),
        ...r.warnings,...r.missingInformation,...r.sourceReferences,r.dataAsOf].join('\n'));
      if(this.entries().some(x=>x.r===r))this.copied.set(r.requestId);
    }catch{this.error.set('הדפדפן חסם העתקה. ניתן לסמן ולהעתיק את התשובה.');}
  }
  ngOnDestroy(){this.hidePilot();}
}
