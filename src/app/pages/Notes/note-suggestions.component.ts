import { Component, Injectable, computed, inject, model, signal } from '@angular/core';
import { dbTenant } from '../../services/legacy-compat';

// Share a single request across the children in a group, scoped to this screen.
@Injectable()
export class LessonNoteLibrary {
  readonly active = signal<symbol | null>(null);
  readonly texts = signal<string[] | null>(null);
  readonly failed = signal(false);
  private loading = false;

  async load() {
    if (this.loading || this.texts() !== null) return;
    this.loading = true;
    this.failed.set(false);
    try {
      const { data, error } = await dbTenant().from('list_notes').select('note');
      if (error) throw error;
      const texts: string[] = (data ?? []).map((row: { note: string | null }) => row.note?.trim() ?? '');
      this.texts.set([...new Set(texts.filter(Boolean))]);
    } catch {
      this.failed.set(true);
    } finally {
      this.loading = false;
    }
  }
}

@Component({
  selector: 'app-note-suggestions',
  standalone: true,
  template: `
    @if (library.active() === key && library.texts()?.length !== 0) {
      <section aria-label="הערות מוכנות" dir="rtl" (keydown.escape)="$event.stopPropagation(); close()">
        <header>
          <strong>הערות מוכנות</strong>
          <button type="button" (click)="close()">סגירה</button>
        </header>
        @if (library.failed()) {
          <span role="status">טעינת ההערות נכשלה</span>
          <button type="button" (click)="library.load()">ניסיון נוסף</button>
        } @else if (!library.texts()) {
          <span role="status">טוען הערות…</span>
        } @else {
          <input type="search" #search aria-label="חיפוש בהערות מוכנות"
            placeholder="חיפוש לפי מילה או כמה מילים" autocomplete="off"
            [value]="query()" (input)="filter(search.value)">
          @for (text of page(); track $index) {
            <button class="suggestion" type="button" (click)="append(text)">{{ text }}</button>
          } @empty {
            <p role="status">לא נמצאו הערות מתאימות. נסו מילה אחרת.</p>
          }
          @if (results().length > limit) {
            <nav aria-label="דפדוף בהערות מוכנות">
              <button type="button" [disabled]="!start()" (click)="move(-limit)">הקודם</button>
              <span aria-live="polite">{{ start() + 1 }}–{{ start() + page().length }} מתוך {{ results().length }}</span>
              <button type="button" [disabled]="start() + limit >= results().length" (click)="move(limit)">הבא</button>
            </nav>
          }
        }
      </section>
    }
  `,
  styles: `
    :host { display: block; min-width: 0; max-width: 100% }
    :host:empty { display: none }
    section { margin-bottom: 10px; padding: 0 10px 10px; border-radius: 14px; background: var(--olive-50, #edf6f0); color: var(--ink, #193b30); font-size: 14px }
    header, nav { display: flex; align-items: center; justify-content: space-between; gap: 4px }
    input, button { font: inherit; min-height: 44px; border-radius: 10px; color: inherit; box-sizing: border-box }
    input, .suggestion { width: 100%; padding: 8px 10px; border: 1px solid var(--line, #c2dfcd); background: white }
    input { font-size: 16px }
    button { border: 0; background: transparent; color: var(--olive-600, #14634e); font-weight: 600; cursor: pointer }
    button:disabled { opacity: .45; cursor: default }
    button:focus-visible, input:focus-visible { outline: 2px solid var(--olive-600, #14634e) }
    .suggestion { display: block; text-align: start; margin-top: 6px; color: inherit; font-weight: 500; overflow-wrap: anywhere }
    .suggestion:hover { border-color: var(--olive-600, #14634e) }
  `,
})
export class NoteSuggestionsComponent {
  readonly draft = model.required<string>();
  readonly library = inject(LessonNoteLibrary);
  readonly key = Symbol();
  readonly query = signal('');
  readonly start = signal(0);
  readonly limit = 3;
  readonly results = computed(() => {
    const words = this.query().toLowerCase().split(/\s+/).filter(Boolean);
    return (this.library.texts() ?? []).filter(text => {
      const value = text.toLowerCase();
      return words.every(word => value.includes(word));
    });
  });
  readonly page = computed(() => this.results().slice(this.start(), this.start() + this.limit));

  open() {
    if (this.library.active() === this.key) return;
    this.filter('');
    this.library.active.set(this.key);
    void this.library.load();
  }

  close() {
    if (this.library.active() === this.key) this.library.active.set(null);
  }

  filter(value: string) {
    this.query.set(value);
    this.start.set(0);
  }

  move(delta: number) {
    this.start.update(start => start + delta);
  }

  append(text: string) {
    this.draft.update(value => [value.trimEnd(), text].filter(Boolean).join('\n'));
    this.close();
  }
}
