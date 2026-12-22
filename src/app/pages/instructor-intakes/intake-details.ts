import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { dbTenant } from '../../services/supabaseClient.service';

interface Details {
  revision: string | null;
  editedAt: string | null;
  editor: string | null;
  parent: {key:string; label:string; answer:string; required:boolean;
    answer_type:string; max_length:number}[];
  instructor: {label:string; answer:string | null}[];
  goals: string[];
}

@Component({
  selector:'app-intake-details',
  standalone:true,
  imports:[CommonModule,FormsModule],
  templateUrl:'./intake-details.html',
  styleUrls:['../parent-intakes/parent-intakes.scss'],
  styles:[`
    article {overflow-wrap:anywhere}
    h3 {font-size:1.08rem; margin:.4rem 0 .8rem}
    li {white-space:pre-wrap; margin-bottom:.5rem}
    footer button + button {margin-inline-start:.5rem}
    [role=status] {color:#246049}
  `]
})
export class IntakeDetailsComponent {
  @ViewChild('viewer') viewer!: ElementRef<HTMLDialogElement>;
  row?: {id:string; name:string};
  details?: Details;
  mode: 'view' | 'fill' | 'completed' = 'view';
  editing = false;
  saving = false;
  answers: Record<string,string> = {};
  error = '';
  notice = '';

  async open(row:{id:string; name:string}, mode: 'view' | 'fill' | 'completed' = 'view') {
    this.row = row;
    this.mode = mode;
    this.details = undefined;
    this.editing = false;
    this.error = this.notice = '';
    this.viewer.nativeElement.showModal();
    try {
      const {data,error} = await dbTenant().rpc('instructor_intake_details',{p_id:row.id});
      if (error || !data) throw error;
      if (this.row === row) this.details = data;
    } catch {
      if (this.row === row) this.error = 'לא ניתן להציג את האינטק. יש לרענן ולבדוק את השיוך.';
    }
  }

  edit() {
    if (this.mode !== 'fill' || !this.details) return;
    this.answers = Object.fromEntries(this.details.parent.map(q=>[q.key,q.answer]));
    this.notice = this.error = '';
    this.editing = true;
  }

  get changed() {
    return this.editing && this.details?.parent.some(q=>this.answers[q.key]!==q.answer);
  }

  close(discard:HTMLDialogElement) {
    if (this.saving) return;
    if (this.changed) discard.showModal();
    else this.viewer.nativeElement.close();
  }

  async save() {
    if (this.mode !== 'fill' || !this.changed || this.saving || !this.details || !this.row) return;
    if (this.details.parent.some(q=>q.required && !this.answers[q.key]?.trim())) {
      this.error = 'יש למלא את כל שאלות החובה.';
      return;
    }
    this.saving = true;
    this.error = '';
    try {
      const {data,error} = await dbTenant().rpc('revise_parent_intake',{
        p_id:this.row.id, p_revision:this.details.revision, p_answers:this.answers
      });
      if (error?.message === 'STALE_REVISION') {
        this.error = 'התשובות עודכנו בחלון אחר. העתיקו את השינויים ופתחו מחדש את האינטק.';
        return;
      }
      if (error || !data) throw error;
      this.details = data;
      this.editing = false;
      this.notice = 'התשובות עודכנו בהצלחה.';
    } catch {
      this.error = 'שמירת התיקונים לא אושרה. בדקו את התשובות ואת השיוך לאינטק.';
    } finally {
      this.saving = false;
    }
  }
}
