import {Component,inject,Input,OnDestroy} from '@angular/core';
import {runtime} from '../services/runtime';
import {Router} from '@angular/router';
import {CurrentUserService} from '../core/auth/current-user.service';
import {getCurrentRoleInTenantSync,onTenantChange,requireTenant} from '../services/supabaseClient.service';
import {AssistantPanel} from './panel';
import {Session,Context,Screen,Destination,destinations} from './assistant.service';

interface SelectedPage {
  assistantRange?:{start:string;end:string};
  drawerInstructor?:{uid?:string|null}|null;
  detailsOpenFor?:()=>string|null;
  selectedIds?:Set<string>;
  activeTab?:'CLALIT'|'MACCABI'|'MEUHEDET';
  lessons?:{id:string;lesson_id:string;child_id:string;occur_date:string}[];
  drawerChild?:{child_uuid:string}|null;
  drawerParent?:{uid:string}|null;
  lessonsHistoryFrom?:string;
  lessonsHistoryTo?:string;
  dateFrom?:()=>string;
  dateTo?:()=>string;
}

@Component({
  selector:'app-assistant-host',standalone:true,imports:[AssistantPanel],
  template:'<app-bereshit-ai [session]="session" [context]="context" (navigate)="go($event)" />',
})
export class AssistantHost implements OnDestroy {
  @Input() page:unknown;
  private router=inject(Router);
  private auth=inject(CurrentUserService);
  session:Session|null=null;
  private off=onTenantChange(()=>this.sync());
  private sub=this.auth.user$.subscribe(()=>this.sync());

  private sync(){
    this.session=null;
    const user=this.auth.current;
    if(!user || user.role!=='secretary' || getCurrentRoleInTenantSync()!=='secretary')return;
    let tenant;
    try {tenant=requireTenant()}catch{return}
    if(tenant.schema!=='bereshit_farm')return;
    if(user.selectedTenantId!==tenant.id || !tenant.accessToken)return;
    this.session={site:true,scope:JSON.stringify([user.uid,tenant.id,user.role]),credentials:async()=>{
      const idToken=await this.auth.getIdToken();
      if(this.auth.current?.uid!==user.uid || this.auth.current.role!=='secretary' ||
        this.auth.current.selectedTenantId!==tenant.id || requireTenant().id!==tenant.id ||
        requireTenant().schema!=='bereshit_farm'||!requireTenant().accessToken||
        getCurrentRoleInTenantSync()!=='secretary')throw 403;
      return {idToken,anonKey:runtime('SUPABASE_ANON_KEY')??'',tenantToken:requireTenant().accessToken!};
    }};
  }
  get context():Context {
    const name=this.router.url.split(/[?#]/)[0].split('/')[2];
    const screen:Screen=Object.hasOwn(destinations,name)?name as Screen:'home';
    const p=(this.page??{}) as SelectedPage;
    const range=screen==='schedule'?p.assistantRange:undefined;
    let focus:Context['focus'];
    if(screen==='instructors'&&p.drawerInstructor?.uid)focus={instructorUid:p.drawerInstructor.uid};
    if(screen==='billing'){
      const id=p.detailsOpenFor?.();
      if(id)focus={chargeId:id};
    }
    if(screen==='claims'&&p.activeTab&&p.selectedIds?.size===1){
      const row=p.lessons?.find(r=>p.selectedIds!.has(r.id));
      if(row)focus={fund:p.activeTab,lessonId:row.lesson_id,childId:row.child_id,date:row.occur_date};
    }
    return {screen,...(focus?{focus}:{}),childId:screen==='children'?p.drawerChild?.child_uuid??null:null,
      parentUid:screen==='parents'?p.drawerParent?.uid??null:null,
      from:range?.start||(screen==='children'?p.lessonsHistoryFrom:screen==='billing'?p.dateFrom?.():null)||null,
      to:range?.end||(screen==='children'?p.lessonsHistoryTo:screen==='billing'?p.dateTo?.():null)||null};
  }
  go(d:Destination){
    if(!this.session)return;
    const queryParams=d.screen==='children'?{childId:d.childId}:d.screen==='parents'?{parentUid:d.parentUid}:undefined;
    const state=d.lessonId?{dashboardDay:{date:d.date,lessonId:d.lessonId,childId:d.childId}}:undefined;
    void this.router.navigate(d.screen==='home'?['/secretary']:['/secretary',d.screen],{queryParams,state});
  }
  ngOnDestroy(){this.off();this.sub.unsubscribe();}
}
