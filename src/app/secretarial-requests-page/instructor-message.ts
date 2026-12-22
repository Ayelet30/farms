import { Component, Input, OnChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UiRequest } from '../Types/detailes.model';
import { dbTenant } from '../services/supabaseClient.service';

@Component({
  selector:'app-instructor-message',
  imports:[FormsModule],
  template:`
    <article dir="rtl">
      <h3>הודעה למשרד · {{ request.requestedByName }}</h3>
      <p>{{ request.payload?.note || request.summary }}</p>
      @if (request.decisionNote) {
        <strong>תשובת המשרד</strong>
        <p>{{ request.decisionNote }}</p>
      }
      @if (isSecretary && request.status === 'PENDING') {
        <label>תשובה למדריך (לא חובה)
          <textarea rows="3" maxlength="2000" [(ngModel)]="reply" [disabled]="saving"></textarea>
        </label>
        <button type="button" [disabled]="saving" (click)="resolve()">
          {{ saving ? 'בשמירה…' : 'סיום טיפול' }}
        </button>
        @if (error) { <p role="alert">{{ error }}</p> }
      }
    </article>
  `,
  styles:`
    article { padding:16px; color:#193b30; overflow-wrap:anywhere }
    p { white-space:pre-wrap; background:#edf6f0; padding:14px; border-radius:12px }
    textarea { display:block; box-sizing:border-box; width:100%; margin:8px 0; padding:10px; font:inherit; border:1px solid #abc7b9; border-radius:12px }
    button { background:#1a664e; color:white; border:none; border-radius:12px; font:inherit; padding:10px 16px; cursor:pointer }
  `,
})
export class InstructorMessage implements OnChanges {
  @Input({required:true}) request!: UiRequest;
  @Input() decidedByUid?: string;
  @Input() isSecretary = false;
  @Input() onApproved?: (event:{requestId:string}) => void;
  @Input() onRejected?: unknown;
  @Input() onError?: unknown;
  reply = '';
  error = '';
  saving = false;

  ngOnChanges(changes: import('@angular/core').SimpleChanges) {
    if (changes['request']) this.reply = this.error = '';
  }

  async resolve() {
    if (!this.isSecretary || !this.decidedByUid || this.saving || this.request.status !== 'PENDING') return;
    const id = this.request.id;
    this.saving = true;
    this.error = '';
    try {
      const {data,error} = await dbTenant().from('secretarial_requests')
        .update({status:'APPROVED',decision_note:this.reply.trim() || null,
          decided_by_uid:this.decidedByUid,decided_at:new Date().toISOString()})
        .eq('id',id).eq('status','PENDING').eq('request_type','OTHER_REQUEST')
        .eq('requested_by_role','instructor').select('id').maybeSingle();
      if (error || !data) throw new Error('No pending message updated');
      this.onApproved?.({requestId:id});
    } catch {
      if (id === this.request.id) this.error = 'לא ניתן לסיים את הטיפול. יש לרענן ולבדוק אם הפנייה כבר טופלה.';
    } finally {
      this.saving = false;
    }
  }
}
