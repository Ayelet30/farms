import { UiTipDirective } from '../../shared/directives/ui-tip.directive';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { Component, Injector, OnInit, afterNextRender, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { dbTenant } from '../../services/supabaseClient.service';
import { inject } from '@angular/core';
import { UiDialogService } from '../../services/ui-dialog.service';
import { InlineFormComponent } from '../../shared/components/inline-form/inline-form.component';
import { SegmentedComponent, SegmentOption } from '../../shared/components/segmented/segmented.component';
import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';

interface Arena {
  id?: string;
  name: string;
  max_riders: number;
  is_active: boolean;
  notes?: string | null;
}

@Component({
  selector: 'app-secretary-arenas',
  standalone: true,
  imports: [UiTipDirective, PageHeaderComponent, CommonModule, FormsModule, InlineFormComponent, SegmentedComponent,
    LoadingPanelComponent],
  templateUrl: './secretary-arenas.component.html',
  styleUrls: ['./secretary-arenas.component.scss'],
})
export class SecretaryArenasComponent implements OnInit {
  arenas: Arena[] = [];
  editing: Arena | null = null;

  private ui = inject(UiDialogService);
  private injector = inject(Injector);
  private form = viewChild(InlineFormComponent);

  loading = false;
  error: string | null = null;
  /** שמירה בתהליך — מונעת שמירה כפולה (סבב 6ג) */
  saving = false;
  /** לאן מחזירים את הפוקוס כשהטופס נסגר: מזהה המגרש (כפתור העריכה שלו) או כפתור ההוספה */
  private returnFocusTo: string | null = null;

  /** הסטטוס בטופס — אותו שדה is_active, דרך בורר משותף במקום כפתור מתחלף */
  readonly statusOptions: SegmentOption<boolean>[] = [
    { value: true, label: 'פעיל' },
    { value: false, label: 'לא פעיל' },
  ];

  readonly trackArena = (index: number, arena: Arena) => arena.id ?? index;

  /** אפשר לשמור: יש שם (לא רק רווחים) ואין שמירה בתהליך. אותו כלל שנבדק גם ב־saveArena */
  get canSave(): boolean {
    return !!this.editing && !!this.editing.name?.trim() && !this.saving;
  }

  /** המגרש שבעריכה כרגע (לפי המזהה, לא לפי מיקום או שם) */
  isEditing(arena: Arena): boolean {
    return !!this.editing?.id && this.editing.id === arena.id;
  }

  async ngOnInit(): Promise<void> {
    await this.loadArenas();
  }

  // טעינת כל המגרשים
  async loadArenas(): Promise<void> {
    this.loading = true;
    this.error = null;

    const { data, error } = await dbTenant()
      .from('arenas')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('Failed to load arenas', error);
      this.error = 'אירעה שגיאה בטעינת המגרשים.';
    } else if (data) {
      this.arenas = data as Arena[];
    }

    this.loading = false;
  }

  // התחלת יצירת מגרש חדש
  newArena(): void {
    this.error = null;
    this.editing = {
      name: '',
      max_riders: 1,
      is_active: true,
      notes: null,
    };
    this.openForm(null);
  }

  // עריכת מגרש קיים
  editArena(arena: Arena): void {
    // לחיצה נוספת על המגרש שכבר בעריכה לא מאפסת את מה שהוקלד — רק מחזירה את הפוקוס לטופס
    if (this.isEditing(arena)) {
      this.form()?.focus();
      return;
    }
    this.error = null;
    this.editing = { ...arena };
    this.openForm(arena.id ?? null);
  }

  // ביטול עריכה
  cancelEdit(): void {
    if (this.saving) return;
    this.editing = null;
    this.error = null;
    this.restoreFocus();
  }

  /** אחרי פתיחת הטופס: פוקוס לשדה הראשון והבאת הטופס לתצוגה */
  private openForm(arenaId: string | null): void {
    this.returnFocusTo = arenaId;
    afterNextRender(() => this.form()?.focus(), { injector: this.injector });
  }

  /** אחרי סגירת הטופס: הפוקוס חוזר לכפתור שפתח אותו (עריכה בכרטיס / הוספת מגרש) */
  private restoreFocus(): void {
    const id = this.returnFocusTo;
    this.returnFocusTo = null;
    afterNextRender(() => {
      const selector = id ? `[data-edit-arena="${CSS.escape(id)}"]` : '[data-add-arena]';
      document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: false });
    }, { injector: this.injector });
  }

  // שמירת מגרש (חדש או קיים)
  async saveArena(): Promise<void> {
    if (!this.editing || this.saving) return;

    this.error = null;

    if (!this.editing.name || !this.editing.name.trim()) {
      this.error = 'שם המגרש הוא שדה חובה.';
      return;
    }

    if (!this.editing.max_riders || this.editing.max_riders < 1) {
      this.editing.max_riders = 1;
    }

    const payload: Arena = {
      ...this.editing,
      name: this.editing.name.trim(),
    };

    if (payload.notes === undefined) payload.notes = null;

    this.saving = true;
    try {
      if (payload.id) {
        const { error } = await dbTenant()
          .from('arenas')
          .update({
            name: payload.name,
            max_riders: payload.max_riders,
            is_active: payload.is_active,
            notes: payload.notes,
          })
          .eq('id', payload.id);

        if (error) {
          console.error('Failed to update arena', error);
          this.error = 'אירעה שגיאה בעדכון המגרש.';
          return;
        }
      } else {
        const { error } = await dbTenant()
          .from('arenas')
          .insert({
            name: payload.name,
            max_riders: payload.max_riders,
            is_active: payload.is_active,
            notes: payload.notes,
          });

        if (error) {
          console.error('Failed to insert arena', error);
          this.error = 'אירעה שגיאה ביצירת המגרש.';
          return;
        }
      }
    } finally {
      this.saving = false;
    }

    this.editing = null;
    this.restoreFocus();
    await this.loadArenas();
  }

 async confirmDelete(arena: Arena): Promise<void> {
  const ok = await this.ui.confirm({
    title: 'מחיקת מגרש',
    message: `האם למחוק את המגרש "${arena.name}"?`,
    okText: 'כן, למחוק',
    cancelText: 'ביטול',
    showCancel: true,
  });

  if (!ok) return;

  if (!arena.id) {
    await this.ui.alert('לא נמצא מזהה למגרש (id).', 'שגיאה');
    return;
  }

  try {
    const { error } = await dbTenant().from('arenas').delete().eq('id', arena.id);
    if (error) throw error;

    await this.loadArenas();
    await this.ui.alert('המגרש נמחק בהצלחה.', 'הצלחה');
  } catch (e: any) {
    console.error('Failed to delete arena', e);
    await this.ui.alert('אירעה שגיאה במחיקת המגרש: ' + (e?.message ?? 'שגיאה'), 'שגיאה');
  }
}
}