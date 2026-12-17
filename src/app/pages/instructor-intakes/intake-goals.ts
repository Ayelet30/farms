import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-intake-goals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <fieldset [disabled]="disabled">
      <legend>מטרות הטיפול *</legend>
      <p>מה תרצו להשיג עם הילד במהלך הטיפול? כתבו כל מטרה בנפרד. יש להזין לפחות מטרה אחת.</p>
      <div *ngFor="let goal of goals; index as i">
        <label>מטרה {{i+1}}
          <textarea rows="2" [(ngModel)]="goal.title" [ngModelOptions]="{standalone:true}"
            required placeholder="לדוגמה, חיזוק הביטחון העצמי"></textarea>
        </label>
        <button type="button" *ngIf="goals.length>1" (click)="goals.splice(i,1)"
          [attr.aria-label]="'הסרת מטרה '+(i+1)">הסרה</button>
      </div>
      <button type="button" (click)="goals.push({title:''})">＋ הוספת מטרה</button>
    </fieldset>`,
  styles: [`
    fieldset {margin:1.4rem 0 0; padding:1rem; border:1px solid #bcd5c4; border-radius:14px; background:white; min-width:0}
    legend {font-weight:700; padding-inline:6px; color:#1c513b}
    p {margin:0 0 1rem; line-height:1.5; font-size:.92rem}
    div {display:flex; gap:.5rem; align-items:center; margin-bottom:.75rem}
    label {flex:1; min-width:0; font-weight:600}
    textarea {display:block; box-sizing:border-box; width:100%; margin-top:.4rem; border:1px solid #adc4b7; border-radius:10px; padding:.6rem; font:inherit; font-weight:400; resize:vertical}
    button {font:inherit; cursor:pointer; color:#246049; background:#edf5ef; border:0; border-radius:10px; padding:.55rem .8rem}
    div button {color:#983d32; background:#fff3ee}
  `]
})
export class IntakeGoals {
  @Input() goals = [{title:''}];
  @Input() disabled = false;
}
