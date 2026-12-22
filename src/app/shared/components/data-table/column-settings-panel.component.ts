import {
  AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Injector, Input, Output, afterNextRender, inject,
} from '@angular/core';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { ColumnState } from './table-columns';
import { UiTipDirective } from '../../directives/ui-tip.directive';

/**
 * חלון הגדרת העמודות: הצגה/הסתרה, גרירה לשינוי סדר, חלופת מקלדת (למעלה/למטה) ואיפוס.
 * מוצג בתוך שכבת CDK שמעוגנת לכפתור ההגדרות (ראו app-data-table).
 * אין כאן שמירה — כל שינוי מדווח ב־changed והטבלה מתעדכנת.
 */
@Component({
  selector: 'app-column-settings-panel',
  standalone: true,
  imports: [CdkDropList, CdkDrag, CdkDragHandle, UiTipDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ui-colpanel" dir="rtl" role="dialog" aria-label="הגדרת עמודות" (keydown.escape)="onEscape($event)">
      <div class="ui-colpanel__head">
        <span class="ui-colpanel__title" id="ui-colpanel-title">הגדרת עמודות</span>
        <button type="button" class="ui-colpanel__reset" [disabled]="state.isDefault()" (click)="reset()">
          <span class="ui-icon" aria-hidden="true">restart_alt</span>איפוס
        </button>
      </div>
      <p class="ui-colpanel__hint">סימון מציג את העמודה; גרירה או החצים משנים את הסדר</p>
      <ul class="ui-colpanel__list" cdkDropList cdkDropListLockAxis="y" aria-labelledby="ui-colpanel-title"
          (cdkDropListDropped)="drop($event)">
        @for (col of state.all(); track col.id; let i = $index, first = $first, last = $last) {
          <li class="ui-colpanel__item" cdkDrag [attr.data-col]="col.id" [class.is-hidden]="state.isHidden(col.id)">
            <span class="ui-colpanel__handle" cdkDragHandle aria-hidden="true">
              <span class="ui-icon">drag_indicator</span>
            </span>
            <label class="ui-colpanel__check" [class.is-locked]="!state.canToggle(col.id)">
              <input type="checkbox" [checked]="!state.isHidden(col.id)" [disabled]="!state.canToggle(col.id)"
                     (change)="toggle(col.id, $event)">
              <span>{{ col.label }}</span>
            </label>
            <span class="ui-colpanel__moves">
              <button type="button" class="ui-colpanel__move" data-dir="up" [disabled]="first"
                      [attr.aria-label]="'הזזת העמודה ' + col.label + ' למעלה'" uiTip="הזזה למעלה"
                      (click)="moveBy(col.id, -1)"><span class="ui-icon" aria-hidden="true">arrow_upward</span></button>
              <button type="button" class="ui-colpanel__move" data-dir="down" [disabled]="last"
                      [attr.aria-label]="'הזזת העמודה ' + col.label + ' למטה'" uiTip="הזזה למטה"
                      (click)="moveBy(col.id, 1)"><span class="ui-icon" aria-hidden="true">arrow_downward</span></button>
            </span>
          </li>
        }
      </ul>
      @if (state.visibleCount() === 1) {
        <p class="ui-colpanel__note" role="status">חייבת להישאר לפחות עמודה אחת גלויה</p>
      }
    </div>
  `,
})
export class ColumnSettingsPanelComponent implements AfterViewInit {
  @Input({ required: true }) state!: ColumnState;
  @Output() changed = new EventEmitter<void>();
  /** Esc בתוך החלון — גם כשטיפ פתוח על אחד הכפתורים (שכבת הטיפ "בולעת" את Esc של שכבת החלון) */
  @Output() closeRequest = new EventEmitter<void>();

  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  ngAfterViewInit(): void {
    // הפוקוס נכנס לחלון — לתיבת הסימון הזמינה הראשונה
    this.host.nativeElement.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled)')?.focus();
  }

  toggle(id: string, ev: Event): void {
    if (!this.state.toggle(id)) {
      (ev.target as HTMLInputElement).checked = !this.state.isHidden(id);
      return;
    }
    this.changed.emit();
  }

  drop(ev: CdkDragDrop<unknown>): void {
    if (this.state.move(ev.previousIndex, ev.currentIndex)) this.changed.emit();
  }

  moveBy(id: string, delta: -1 | 1): void {
    if (!this.state.moveBy(id, delta)) return;
    this.changed.emit();
    // השורה זזה ב־DOM — מחזירים את הפוקוס לאותו כפתור (או לשכן אם הגיע לקצה)
    afterNextRender(() => {
      const item = this.host.nativeElement.querySelector(`[data-col="${CSS.escape(id)}"]`);
      const same = item?.querySelector<HTMLButtonElement>(`[data-dir="${delta < 0 ? 'up' : 'down'}"]`);
      const other = item?.querySelector<HTMLButtonElement>(`[data-dir="${delta < 0 ? 'down' : 'up'}"]`);
      (same && !same.disabled ? same : other)?.focus();
    }, { injector: this.injector });
  }

  onEscape(ev: Event): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.closeRequest.emit();
  }

  reset(): void {
    this.state.reset();
    this.changed.emit();
  }
}
