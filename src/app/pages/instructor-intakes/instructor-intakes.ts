import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { dbTenant, ensureTenantContextReady } from '../../services/supabaseClient.service';
import { IntakeGoals } from './intake-goals';
import { IntakeDetailsComponent } from './intake-details';

interface IntakeRow {
  reopened?: boolean;
  id: string;
  name: string;
  date: string;
}
interface PendingIntake extends IntakeRow {
  token?: string;
  version: number;
  questions: {key:string; label:string; required:boolean; max_length:number; answer_type:string}[];
}

@Component({
  standalone:true,
  imports:[LoadingPanelComponent, CommonModule,FormsModule,IntakeGoals,IntakeDetailsComponent],
  templateUrl:'./instructor-intakes.html',
  styleUrls:['../parent-intakes/parent-intakes.scss'],
  styles:[`
    main > header {display:flex; justify-content:space-between; align-items:center; padding:0 0 1rem}
    main > header button {font-size:.95rem; padding:.6rem 1rem}
    h1 {margin:0}
    [role=alert] {color:#982d20}
    [role=status] {padding:1rem; border-radius:12px; background:#edf5ef}
    footer {display:flex; gap:.6rem; flex-wrap:wrap}
    footer p {width:100%}
    .cards button + button {margin-top:.6rem}
    header .parent-link {float:none;display:block;margin-top:.7rem;font-size:.95rem;padding:.5rem .8rem}
    nav {max-width:100%;flex-wrap:wrap}
  `]
})
export class InstructorIntakesComponent implements OnInit {
  rows: IntakeRow[] = [];
  completed: IntakeRow[] = [];
  opening = '';
  openError = '';
  history = false;
  selected?: PendingIntake;
  answers: Record<string,string> = {};
  goals: {title:string; id?:string}[] = [{title:''}];
  private initialForm = '';
  loading = false;
  saving = false;
  failed = false;
  notice = '';
  error = '';

  ngOnInit() { void this.load(); }

  async load() {
    this.loading = true;
    this.openError = '';
    this.failed = false;
    try {
      await ensureTenantContextReady();
      const [pending,done] = await Promise.all([
        dbTenant().rpc('my_instructor_intakes'), dbTenant().rpc('my_completed_intakes')
      ]);
      if (!Array.isArray(pending.data) || !Array.isArray(done.data)) throw pending.error || done.error;
      this.rows = pending.data;
      this.completed = done.data;
    } catch {
      this.failed = true;
    } finally {
      this.loading = false;
    }
  }

  async open(row:IntakeRow, dialog:HTMLDialogElement) {
    if (this.opening) return;
    this.opening = row.id;
    this.openError = this.error = this.notice = '';
    try {
      const {data,error} = await dbTenant().rpc('start_instructor_intake',{p_intake:row.id});
      if (error || !Array.isArray(data?.questions)) throw error;
      this.selected = {...row,version:data.version,questions:data.questions,token:data.token};
      this.answers = data.answers ?? {};
      this.goals = data.goals?.length ? data.goals.map((title:string,i:number)=>({
        title,id:data.goalIds?.[i]
      })) : [{title:''}];
      this.initialForm = JSON.stringify([this.answers,this.goals]);
      dialog.showModal();
    } catch {
      this.openError = 'לא ניתן לפתוח את השאלון. יש לרענן ולבדוק את השיוך למדריך.';
    } finally {
      this.opening = '';
    }
  }

  close(dialog:HTMLDialogElement, discard:HTMLDialogElement) {
    if (this.saving) return;
    if (JSON.stringify([this.answers,this.goals]) !== this.initialForm) discard.showModal();
    else dialog.close();
  }

  confirm(dialog:HTMLDialogElement) {
    if (this.saving || !this.selected) return;
    if (this.selected.questions.some(q=>q.required && !this.answers[q.key]?.trim())) {
      this.error = 'יש להשלים את שאלות החובה.';
    } else if (!this.goals.length || this.goals.some(g=>!g.title.trim())) {
      this.error = 'יש למלא את מטרות הטיפול או להסיר שורות ריקות.';
    } else {
      this.error = '';
      dialog.showModal();
    }
  }

  async submit(dialog:HTMLDialogElement) {
    if (this.saving || !this.selected) return;
    this.saving = true;
    try {
      const args = {
        p_intake:this.selected.id, p_answers:this.answers, p_goals:this.goals.map(g=>g.title.trim())
      };
      const {error} = this.selected.token
        ? await dbTenant().rpc('save_instructor_submission',{
            ...args,p_token:this.selected.token,p_goal_ids:this.goals.map(g=>g.id ?? null)
          })
        : await dbTenant().rpc('submit_instructor_intake',args);
      if (error) {
        if (error.message === 'INTAKE_UNAVAILABLE') {
          this.error = 'האינטק כבר הוגש או אינו משויך אליך. יש לסגור ולרענן את הרשימה.';
          return;
        }
        throw error;
      }
      this.notice = 'האינטק של ' + this.selected.name + ' הושלם ומטרות הטיפול נשמרו.';
      this.rows = this.rows.filter(r=>r.id!==this.selected?.id);
      dialog.close();
      this.selected = undefined;
      this.answers = {};
      this.goals = [{title:''}];
      await this.load();
    } catch {
      this.error = 'לא התקבל אישור לשמירה. התשובות עדיין כאן, אפשר לנסות שוב.';
    } finally {
      this.saving = false;
    }
  }
}
