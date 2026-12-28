import { A11yModule } from '@angular/cdk/a11y';
import { OverlayModule } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

type Instructor = { id_number: string; first_name: string | null; last_name: string | null };

@Component({
  selector: 'app-month-staff-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OverlayModule, A11yModule],
  templateUrl: './month-staff-filter.html',
  styleUrl: './month-staff-filter.scss',
})
export class MonthStaffFilterComponent {
  @Input({required:true}) staff: Instructor[] = [];
  @Input() selection: string[] = [];
  @Input() disabled = false;
  @Output() apply = new EventEmitter<string[]>();
  open = false;
  draft = new Set<string>();
  results: Instructor[] = [];

  show() {
    this.results = this.staff;
    this.draft = new Set(this.selection.length ? this.selection : this.staff.map(i => i.id_number));
    this.open = true;
  }

  search(text: string) {
    const terms = text.trim().toLowerCase().split(/\s+/);
    this.results = this.staff.filter(i => {
      const name = [i.first_name, i.last_name].join(' ').toLowerCase();
      return terms.every(term => name.includes(term));
    });
  }

  toggle(id: string) {
    if (this.draft.has(id)) this.draft.delete(id);
    else this.draft.add(id);
  }

  selectAll() {
    this.draft = new Set(this.staff.map(i => i.id_number));
  }

  submit() {
    if (!this.draft.size || this.disabled) return;
    this.open = false;
    // The unfiltered month uses the session's automatic day and weekly summary.
    this.apply.emit(this.draft.size === this.staff.length ? [] : [...this.draft]);
  }
}
