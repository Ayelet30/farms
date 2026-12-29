import {
  ChangeDetectionStrategy, Component, ContentChild, ContentChildren, ElementRef, EventEmitter, Injector, Input, OnChanges,
  Output, QueryList, SimpleChanges, afterNextRender, afterRenderEffect, computed, DestroyRef, inject, signal, viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CdkConnectedOverlay, ConnectedPosition, FlexibleConnectedPositionStrategy } from '@angular/cdk/overlay';
import { ColumnLayout, ColumnState, TableColumn } from './table-columns';
import { UiCellDirective, UiRowActionsDirective } from './ui-cell.directive';
import { ColumnSettingsPanelComponent } from './column-settings-panel.component';
import { UiTipDirective } from '../../directives/ui-tip.directive';

/**
 * טבלת נתונים משותפת — תצוגה בלבד.
 *
 * הפרדת אחריות:
 *  - עיצוב: מחלקות .ui-table* הגלובליות (src/styles/components/_tables.scss)
 *  - עטיפת גלילה + כותרת דביקה + גובה לפי מספר שורות: כאן
 *  - הגדרת עמודות וסדרן: TableColumn / ColumnState (table-columns.ts)
 *  - הצגת תא: תבניות uiCell של המסך (או טקסט פשוט)
 *  - פעולות ולוגיקה עסקית: במסך — דרך rowOpen או תבנית uiRowActions
 *
 * מצבי כפתור הגדרת העמודות (mode):
 *  - details  — עמודה צרה קבועה משמאל: בכותרת כפתור ההגדרות, בכל שורה עין "צפייה בפרטים";
 *               השורה כולה לחיצה ופותחת את אותה פעולה (rowOpen) פעם אחת.
 *  - readonly — אין עמודה נוספת; הכפתור יושב בצד השמאלי של כותרת העמודה הגלויה האחרונה.
 *  - actions  — עמודת פעולות קבועה משמאל (תבנית uiRowActions); הכפתור בכותרת שלה.
 *
 * הרכיב לא מבצע שאילתות, מיון, דפדוף או וירטואליזציה — השורות מגיעות מוכנות מהמסך.
 *
 * כותרת וספירה (סבב 6ב, אופציונלי): שורה אחת מעל הטבלה, מחוץ לאזור הגלילה.
 *   <app-data-table title="היסטוריית שליחות" [total]="24" unit="הודעות" unitOne="הודעה אחת"
 *                   [filtered]="hasFilter" [filteredCount]="8">  →  "היסטוריית שליחות   24 הודעות (8 בסינון)"
 *  - המסך אחראי למספרים; הרכיב רק מציג. total=null → לא מוצג מספר (עדיין לא ידוע — לא 0).
 *  - totalPartial: יש רשומות נוספות שעוד לא נטענו (עימוד) — הנוסח הופך ל"נטענו N …" ולא מוצג כסך הכול.
 *  - filteredCount מוצג רק כש-filtered=true.
 *  - שורת הכותרת מסתיימת בקו מפריד עדין (--color-divider) — מחוץ לאזור הגלילה (סבב 6ג).
 *
 * כיווץ (סבב 6ג, אופציונלי — ברירת המחדל: לא ניתן לכווץ): [collapsible]="true" [(collapsed)]="…"
 *  - דורש title. כפתור אייקון בשורת הכותרת (aria-expanded, uiTip); הכותרת והספירה נשארות גלויות.
 *  - רק מסתיר את אזור הטבלה: השורות, הגדרת העמודות ומיקום הגלילה נשמרים, ואין טעינה מחדש.
 *
 * מילוי (סבב 6ג, אופציונלי): [fill]="true" — הטבלה מתכווצת לשטח שנשאר במעטפת לשוניות שממלאת את המסך
 *  (<app-tabs-frame [fill]>), עם גלילה פנימית. בלי שורות ריקות: מעט שורות — הגובה הטבעי שלהן.
 */
/** מונה למזהים ייחודיים של אזור הטבלה (aria-controls) */
let tableSeq = 0;

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [NgTemplateOutlet, CdkConnectedOverlay, ColumnSettingsPanelComponent, UiTipDirective],
  templateUrl: './data-table.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ui-table-host',
    '[class.ui-table-host--fill]': 'fill',
    '[attr.title]': 'null',
  },
})
export class DataTableComponent<T = any> implements OnChanges {
  @Input({ required: true }) columns: readonly TableColumn[] = [];
  @Input() rows: readonly T[] = [];
  @Input() mode: 'details' | 'readonly' | 'actions' = 'readonly';
  /** שם נגיש לטבלה */
  @Input() label = '';
  /** מפתח יציב לשורה (track) */
  @Input() rowKey: (row: T, index: number) => unknown = (row: any, i) => row?.id ?? i;
  /** שם נגיש לכפתור העין בשורה, למשל "צפייה בפרטי ההודעה: <נושא>" */
  @Input() rowLabel: (row: T) => string = () => 'צפייה בפרטים';
  /** מספר שורות גלויות לפני גלילה פנימית (ברירת מחדל 8, מקסימום 10) */
  @Input() visibleRows = 8;
  /** מניעת פתיחת שורות (למשל בזמן טעינה) */
  @Input() disabled = false;
  @Input() emptyText = 'אין נתונים להצגה';
  @Input() actionsLabel = 'פעולות';
  /** מצב עמודות התחלתי (אם המסך שומר אותו בעצמו) */
  @Input() columnLayout: ColumnLayout | null = null;
  /** שם הטבלה הגלוי (ריק = אין שורת כותרת) */
  @Input() title = '';
  /** רמת הכותרת לקוראי מסך */
  @Input() headingLevel = 3;
  /** מספר הרשומות של הטבלה. null = לא ידוע עדיין (בזמן טעינה) — לא מוצג מספר */
  @Input() total: number | null = null;
  /** יש רשומות נוספות שלא נטענו — total הוא מספר הרשומות שנטענו בלבד */
  @Input() totalPartial = false;
  /** יחידת הספירה ברבים ("הודעות") ובצורת היחיד המלאה ("הודעה אחת") */
  @Input() unit = 'רשומות';
  @Input() unitOne = 'רשומה אחת';
  /** סינון פעיל בפועל — רק אז מוצג filteredCount */
  @Input() filtered = false;
  @Input() filteredCount: number | null = null;
  /** מיקום גלילה פנימי להחזרה כשהטבלה נבנית מחדש (למשל בחזרה מפרטי רשומה). המסך שומר אותו דרך scrollPosition() */
  @Input() initialScroll: { top: number; left: number } | null = null;
  /** אפשר לכווץ את הטבלה מכפתור בשורת הכותרת (דורש title) */
  @Input() collapsible = false;
  /** מצב הכיווץ — המסך יכול לשלוט בו ([(collapsed)]) */
  @Input() set collapsed(value: boolean) { this.isCollapsed.set(!!value); }
  @Output() collapsedChange = new EventEmitter<boolean>();
  /** הטבלה ממלאת את השטח שנשאר במעטפת שממלאת את המסך, עם גלילה פנימית */
  @Input() fill = false;

  /** פתיחת פרטי שורה — לחיצה על השורה או על העין (פעם אחת בלבד) */
  @Output() rowOpen = new EventEmitter<T>();
  /** כל שינוי בהגדרת העמודות — למי שירצה לשמור אותו */
  @Output() columnLayoutChange = new EventEmitter<ColumnLayout>();

  @ContentChildren(UiCellDirective) set cellTemplates(list: QueryList<UiCellDirective<T>>) {
    this.cells = new Map(list.map(d => [d.columnId, d]));
  }
  @ContentChild(UiRowActionsDirective) actionsTemplate?: UiRowActionsDirective<T>;

  readonly state = new ColumnState();
  readonly visibleColumns = signal<TableColumn[]>([]);
  readonly panelOpen = signal(false);
  /** תקרת השורות הגלויות לפני גלילה פנימית (1–10) */
  readonly cap = signal(8);
  private cells = new Map<string, UiCellDirective<T>>();
  private settingsBtn = viewChild<ElementRef<HTMLButtonElement>>('settingsBtn');
  private overlayDir = viewChild(CdkConnectedOverlay);
  private injector = inject(Injector);
  private scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  /** יש תוכן מוסתר מתחת לעמודה הקבועה (גלילה אופקית) — לצל העדין בגבולה */
  readonly hiddenEnd = signal(false);
  readonly isCollapsed = signal(false);
  /** מזהה אזור הטבלה — ל־aria-controls של כפתור הכיווץ */
  readonly scrollId = `ui-table-${++tableSeq}`;
  /** מיקום הגלילה בזמן הכיווץ — מוחזר בפתיחה */
  private collapsedScroll: { top: number; left: number } | null = null;

  constructor() {
    // מדידה אחרי כל עדכון תצוגה (שורות, עמודות, רוחב) — בלי מאזין גלובלי
    afterRenderEffect(() => { this.visibleColumns(); this.measureOverflow(); });
    afterNextRender(() => {
      const el = this.scroller()?.nativeElement;
      const pos = this.initialScroll;
      if (el && pos) { el.scrollTop = pos.top; el.scrollLeft = pos.left; }
    });
    inject(DestroyRef).onDestroy(() => this.resizeObs?.disconnect());
  }
  private resizeObs?: ResizeObserver;

  /** מיקום הגלילה הפנימי הנוכחי — לשמירה במסך לפני שהטבלה מוסרת */
  scrollPosition(): { top: number; left: number } {
    const el = this.scroller()?.nativeElement;
    return { top: el?.scrollTop ?? 0, left: el?.scrollLeft ?? 0 };
  }

  measureOverflow(): void {
    const el = this.scroller()?.nativeElement;
    if (!el) return;
    if (!this.resizeObs && typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(() => this.measureOverflow());
      this.resizeObs.observe(el);
    }
    // RTL: scrollLeft הוא 0 בקצה הימני ושלילי בגלילה שמאלה
    const hidden = this.mode !== 'readonly' && el.scrollWidth - el.clientWidth - Math.abs(el.scrollLeft) > 1;
    if (hidden !== this.hiddenEnd()) this.hiddenEnd.set(hidden);
  }
  /**
   * העוגן של החלון — מתעדכן כשהכפתור עובר לעמודה אחרת (מצב readonly).
   * בזמן המעבר הכפתור הישן כבר הוסר והחדש עוד לא נוצר — נשארים עם העוגן האחרון כדי שהחלון לא ייסגר.
   */
  private lastOrigin: ElementRef<HTMLButtonElement> | null = null;
  readonly panelOrigin = computed(() => (this.lastOrigin = this.settingsBtn() ?? this.lastOrigin));

  /** מתחת לכפתור, מיושר לקצה השמאלי שלו; אם אין מקום — מעליו או מיושר לימין */
  readonly panelPositions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 6 },
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 6 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -6 },
    { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -6 },
  ];

  ngOnChanges(ch: SimpleChanges): void {
    if (ch['columns']) this.state.setColumns(this.columns);
    if (ch['columnLayout'] && this.columnLayout) this.state.applyLayout(this.columnLayout);
    if (ch['columns'] || ch['columnLayout']) this.visibleColumns.set(this.state.visible());
    if (ch['visibleRows']) this.cap.set(Math.max(1, Math.min(10, Math.round(this.visibleRows) || 8)));
  }

  /** טקסט הספירה שליד שם הטבלה ('' = לא מוצג) */
  get countText(): string {
    const n = this.total;
    if (n === null || n === undefined) return '';
    const amount = n === 1 && !this.totalPartial ? this.unitOne : `${n} ${this.unit}`;
    return this.totalPartial ? `נטענו ${amount}` : amount;
  }

  /** "(N בסינון)" — רק כשיש סינון פעיל ומספר ידוע */
  get filteredText(): string {
    if (!this.countText || !this.filtered || this.filteredCount === null || this.filteredCount === undefined) return '';
    return `(${this.filteredCount} בסינון)`;
  }

  get clickable(): boolean {
    return this.mode === 'details';
  }

  colspan(): number {
    return this.visibleColumns().length + (this.mode === 'readonly' ? 0 : 1);
  }

  cell(id: string): UiCellDirective<T> | undefined {
    return this.cells.get(id);
  }

  text(row: T, col: TableColumn): unknown {
    return (row as any)?.[col.field ?? col.id] ?? '';
  }

  // ---------- כיווץ ----------
  toggleCollapsed(): void {
    const collapse = !this.isCollapsed();
    if (collapse) {
      this.collapsedScroll = this.scrollPosition();
      this.closePanel(false);
    }
    this.isCollapsed.set(collapse);
    this.collapsedChange.emit(collapse);
    if (!collapse) {
      afterNextRender(() => {
        const el = this.scroller()?.nativeElement;
        const pos = this.collapsedScroll;
        if (el && pos) { el.scrollTop = pos.top; el.scrollLeft = pos.left; }
        this.collapsedScroll = null;
      }, { injector: this.injector });
    }
  }

  // ---------- חלון העמודות ----------
  togglePanel(): void {
    this.panelOpen.update(v => !v);
  }

  closePanel(returnFocus = true): void {
    if (!this.panelOpen()) return;
    this.panelOpen.set(false);
    if (returnFocus) this.settingsBtn()?.nativeElement.focus();
  }

  onOutsideClick(ev: MouseEvent): void {
    // לחיצה על הכפתור עצמו מטופלת ב־togglePanel
    const btn = this.settingsBtn()?.nativeElement;
    if (btn && ev.target instanceof Node && btn.contains(ev.target)) return;
    this.closePanel(false);
  }

  onPanelKeydown(ev: KeyboardEvent): void {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      this.closePanel();
    }
  }

  onColumnsChanged(): void {
    this.visibleColumns.set(this.state.visible());
    this.columnLayoutChange.emit(this.state.layout());
    // במצב readonly הכפתור עשוי לעבור לכותרת אחרת — מצמידים את החלון מיד לכפתור החדש
    afterNextRender(() => {
      const ref = this.overlayDir()?.overlayRef;
      const btn = this.settingsBtn();
      if (!ref || !btn || !this.panelOpen()) return;
      (ref.getConfig().positionStrategy as FlexibleConnectedPositionStrategy | undefined)?.setOrigin(btn);
      ref.updatePosition();
    }, { injector: this.injector });
  }

  // ---------- שורות לחיצות ----------
  /** לחיצה על שורה — רק במצב details, ולא כשהלחיצה הייתה על רכיב אינטראקטיבי או בחירת טקסט */
  onRowClick(ev: MouseEvent, row: T): void {
    if (!this.clickable || this.disabled) return;
    const target = ev.target as HTMLElement | null;
    const tr = ev.currentTarget as HTMLElement;
    if (target?.closest('button, a, input, select, textarea, label, [role="button"], [role="menu"], [role="menuitem"], [cdkDragHandle], .ui-table__no-open')) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim() && sel.anchorNode && tr.contains(sel.anchorNode)) return;
    this.rowOpen.emit(row);
  }

  onEyeClick(ev: MouseEvent, row: T): void {
    ev.stopPropagation();
    if (this.disabled) return;
    this.rowOpen.emit(row);
  }
}
