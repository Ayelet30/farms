import { CommonModule } from '@angular/common';
import { Component, ElementRef, EventEmitter, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { dbTenant } from '../../services/supabaseClient.service';
import { IntakeGoals } from '../instructor-intakes/intake-goals';

type Section = 'PARENT' | 'INSTRUCTOR';
interface ResponseForm {
  submitted:boolean;
  token:string;
  version:number;
  questions:{key:string;label:string;answer_type:string;max_length:number;required:boolean}[];
  answers:Record<string,string>;
  goals:string[] | null;
  goalIds:string[] | null;
}

@Component({
  selector:'app-secretary-response-editor',
  standalone:true,
  imports:[CommonModule,FormsModule,IntakeGoals],
  templateUrl:'./secretary-response-editor.html',
  styleUrls:['./secretary-intakes.scss','./secretary-response-editor.scss']
})
export class SecretaryResponseEditor {
  @ViewChild('editor') editor!: ElementRef<HTMLDialogElement>;
  @Output() saved = new EventEmitter<string>();
  section:Section = 'PARENT';
  child = '';
  teacher = '';
  id = '';
  data?: ResponseForm;
  answers:Record<string,string> = {};
  goals:{title:string;id?:string}[] = [];
  loading = false;
  saving = false;
  error = '';
  private initial = '';
  private request = 0;

  get dirty() { return !!this.data && this.initial !== JSON.stringify([this.answers,this.goals]); }
  get person() { return this.section==='PARENT' ? 'ההורה' : 'המדריך ' + this.teacher; }

  async open(row:{id:string|null;name:string;teacher:string}, section:Section, submitted:boolean) {
    if (!row.id) return;
    const request = ++this.request;
    this.section = section;
    this.child = row.name;
    this.teacher = row.teacher;
    this.id = row.id;
    this.data = undefined;
    this.error = '';
    this.loading = true;
    this.editor.nativeElement.showModal();
    try {
      const {data,error} = await dbTenant().rpc('secretary_response_form',{p_intake:this.id,p_section:section});
      if (request!==this.request) return;
      if (error || !data) throw error;
      if (data.submitted !== submitted) throw {message:'STALE_RESPONSE'};
      const form:ResponseForm = data;
      this.data = form;
      this.answers = {...form.answers};
      this.goals = section==='PARENT' ? [] : form.goals?.length
        ? form.goals.map((title,i)=>({title,id:form.goalIds?.[i]})) : [{title:''}];
      this.initial = JSON.stringify([this.answers,this.goals]);
    } catch (error) {
      if (request===this.request) this.showError(error);
    } finally {
      if (request===this.request) this.loading = false;
    }
  }

  private showError(error:unknown) {
    const messages:Record<string,string> = {
      PRIVATE_DRAFT:'קיימת טיוטה פרטית. אפשר לערוך את התשובות רק לאחר ההגשה.',
      INTAKE_UNAVAILABLE:'השאלון אינו זמין. יש לרענן ולבדוק את השיוך.',
      STALE_RESPONSE:'השאלון השתנה מאז הפתיחה. יש להעתיק את השינויים ולפתוח אותו מחדש.',
      GOALS_CHANGED:'מטרות הטיפול השתנו. יש לבדוק אותן לפני העריכה.'
    };
    this.error = messages[(error as {message?:string})?.message ?? ''] ??
      (this.saving ? 'השמירה לא אושרה. השינויים נשארו בעורך.' : 'לא ניתן לטעון את השאלון.');
  }

  close(discard?:HTMLDialogElement) {
    if (this.saving) return;
    if (discard && this.dirty) { discard.showModal(); return; }
    this.request++;
    this.editor.nativeElement.close();
    this.data = undefined;
    this.answers = {};
    this.goals = [];
  }

  confirm(dialog:HTMLDialogElement) {
    if (!this.data || this.saving) return;
    if (this.data.questions.some(q=>q.required && !this.answers[q.key]?.trim()) ||
        this.goals.some(g=>!g.title.trim())) {
      this.error = 'יש להשלים את שאלות החובה ואת מטרות הטיפול או להסיר שורות ריקות.';
      return;
    }
    this.error = '';
    dialog.showModal();
  }

  async save() {
    if (this.saving || !this.data) return;
    this.saving = true;
    try {
      const {error} = await dbTenant().rpc('secretary_save_response',{
        p_intake:this.id,p_section:this.section,p_token:this.data.token,
        p_answers:this.answers,p_goals:this.goals
      });
      if (error) throw error;
    } catch (error) {
      this.showError(error);
      return;
    } finally {
      this.saving = false;
    }
    const message = this.data.submitted ? 'התשובות של ' + this.child + ' עודכנו.'
      : 'השאלון של ' + this.child + ' הוגש בשם ' + this.person + '.';
    this.close();
    this.saved.emit(message);
  }
}
