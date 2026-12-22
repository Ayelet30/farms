/**
 * הגדרות עמודות ומצב התצוגה שלהן (סדר + הסתרה) — לוגיקה טהורה, בלי Angular.
 *
 * הרכיב המשותף (app-data-table) מחזיק מופע אחד לכל טבלה. המצב מקומי לרכיב
 * בלבד: אין שמירה ל־localStorage או לשרת. מי שירצה לשמור — יקרא ל־layout()
 * דרך האירוע columnLayoutChange ויחזיר אותו עם applyLayout().
 *
 * חשוב:
 * - מזהה עמודה (id) הוא יציב ואינו תלוי בכותרת או בסדר.
 * - שינוי סדר העמודות אינו ממיין את השורות.
 * - הרכיב מציג רק עמודות שהמסך העביר לו: עמודה שהמשתמש אינו מורשה לראות
 *   פשוט לא מועברת ב־columns (ההרשאה נשארת באחריות המסך).
 */
export interface TableColumn {
  /** מזהה יציב — גם המפתח של תבנית התא (uiCell) */
  id: string;
  label: string;
  /** יישור התוכן: start (ברירת מחדל) / center / end */
  align?: 'start' | 'center' | 'end';
  /** רוחב מינימלי (למשל '140px'); מתחתיו הטבלה גוללת אופקית בתוך המסגרת */
  minWidth?: string;
  /** רוחב מקסימלי — טקסט ארוך יותר נחתך עם שלוש נקודות (לא בעמודה wrap) */
  maxWidth?: string;
  /** טקסט ארוך יורד שורה (עד שתי שורות). ברירת מחדל: שורה אחת */
  wrap?: boolean;
  /** false — העמודה לא ניתנת להסתרה (ברירת מחדל: ניתנת) */
  hideable?: boolean;
  /** העמודה מוסתרת כברירת מחדל (מופיעה בחלון ההגדרות) */
  hiddenByDefault?: boolean;
  /** שדה לתצוגה כשאין תבנית תא — ברירת מחדל: row[id] */
  field?: string;
}

export interface ColumnLayout {
  order: string[];
  hidden: string[];
}

export class ColumnState {
  private byId = new Map<string, TableColumn>();
  private defaultOrder: string[] = [];
  private defaultHidden = new Set<string>();
  private order: string[] = [];
  private hidden = new Set<string>();

  constructor(columns: readonly TableColumn[] = []) {
    this.setColumns(columns);
  }

  /** הגדרת עמודות חדשה; שומר סדר/הסתרה קיימים של מזהים שעדיין קיימים */
  setColumns(columns: readonly TableColumn[]): void {
    const prev = this.order.length ? this.layout() : null;
    this.byId = new Map(columns.map(c => [c.id, c]));
    this.defaultOrder = columns.map(c => c.id);
    this.defaultHidden = new Set(columns.filter(c => c.hiddenByDefault).map(c => c.id));
    this.reset();
    if (prev) this.applyLayout(prev);
  }

  /** כל העמודות בסדר הנוכחי (כולל מוסתרות) — לחלון ההגדרות */
  all(): TableColumn[] {
    return this.order.map(id => this.byId.get(id)!);
  }

  /** העמודות הגלויות בסדר הנוכחי — לטבלה */
  visible(): TableColumn[] {
    return this.all().filter(c => !this.hidden.has(c.id));
  }

  isHidden(id: string): boolean {
    return this.hidden.has(id);
  }

  /** אפשר לשנות את הסימון? — לא מסתירים עמודה נעולה ולא את העמודה הגלויה האחרונה */
  canToggle(id: string): boolean {
    if (this.hidden.has(id)) return true;
    if (this.byId.get(id)?.hideable === false) return false;
    return this.visibleCount() > 1;
  }

  visibleCount(): number {
    return this.order.length - this.hidden.size;
  }

  toggle(id: string): boolean {
    if (!this.byId.has(id) || !this.canToggle(id)) return false;
    if (this.hidden.has(id)) this.hidden.delete(id);
    else this.hidden.add(id);
    return true;
  }

  /** העברת עמודה ממקום למקום ברשימה המלאה (גרירה) */
  move(from: number, to: number): boolean {
    const max = this.order.length - 1;
    if (from === to || from < 0 || to < 0 || from > max || to > max) return false;
    const [id] = this.order.splice(from, 1);
    this.order.splice(to, 0, id);
    return true;
  }

  /** הזזה במקום אחד — חלופת המקלדת לגרירה */
  moveBy(id: string, delta: -1 | 1): boolean {
    const from = this.order.indexOf(id);
    return from >= 0 && this.move(from, from + delta);
  }

  reset(): void {
    this.order = [...this.defaultOrder];
    this.hidden = new Set(this.defaultHidden);
  }

  isDefault(): boolean {
    return this.order.every((id, i) => id === this.defaultOrder[i]) &&
      this.hidden.size === this.defaultHidden.size &&
      [...this.hidden].every(id => this.defaultHidden.has(id));
  }

  layout(): ColumnLayout {
    return { order: [...this.order], hidden: [...this.hidden] };
  }

  /** החלת מצב שמור; מתעלם ממזהים לא מוכרים ומשאיר לפחות עמודה אחת גלויה */
  applyLayout(layout: Partial<ColumnLayout> | null | undefined): void {
    if (!layout) return;
    const known = (id: string) => this.byId.has(id);
    if (layout.order) {
      const saved = layout.order.filter(known);
      const rest = this.defaultOrder.filter(id => !saved.includes(id));
      this.order = [...new Set([...saved, ...rest])];
    }
    if (layout.hidden) {
      const hidden = new Set(layout.hidden.filter(id => known(id) && this.byId.get(id)!.hideable !== false));
      if (hidden.size < this.order.length) this.hidden = hidden;
    }
  }
}
