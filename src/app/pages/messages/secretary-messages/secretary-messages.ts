import { TabsFrameComponent } from '../../../shared/components/tabs-frame/tabs-frame.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { LoadingPanelComponent } from '../../../shared/components/loading-panel/loading-panel.component';
import { Component, DestroyRef, computed, inject, signal, viewChild } from '@angular/core';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { UiCellDirective } from '../../../shared/components/data-table/ui-cell.directive';
import { ColumnLayout, TableColumn } from '../../../shared/components/data-table/table-columns';
import { FilterPanelComponent } from '../../../shared/components/filter-panel/filter-panel.component';
import { UiTipDirective } from '../../../shared/directives/ui-tip.directive';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { getAuth } from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { ensureTenantContextReady, getCurrentFarmMetaSync } from '../../../services/legacy-compat';

type RuleKind = 'activeChild' | 'lesson' | 'missingSignedIntake' | 'missingReferral';
type Rule = { kind: RuleKind; join: 'and' | 'or'; date: string; instructorIds: string[]; fundId: string };
type Recipient = { uid: string; name: string; emails: string[]; emailStatus?: string; inAppStatus?: string };
type Preview = { id: string; recipients: Recipient[] };
type HistoryItem = { id: string; subject: string; senderName: string; createdAt: string; recipientCount: number };
type Detail = HistoryItem & { body: string; recipients: Recipient[] };
type Option = { id: string; name: string };
/** מצב טעינה של אזור נתונים: טרם נטען / בטעינה / נטען (גם אם ריק) / נכשל */
type LoadState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * מסך "יצירת קשר" של המזכירה (סבב 6ב — ניהול מצב).
 *
 * כל אזור מחזיק מצב טעינה משלו, וכל חיווי טעינה מוצג רק באזור שלו:
 *  - רשימות הטופס (מדריכים, קופות) — options. הטופס מוצג מיד; רק בוררי המדריכים / הקופה ממתינים להן.
 *  - היסטוריית השליחות — history. נטענת ברקע מהכניסה למסך, פעם אחת; מעבר לשוניות לא טוען מחדש.
 *    רענון רק כשהנתונים השתנו בפועל (אחרי שליחה), לבקשה מפורשת (ניסיון חוזר), או כשהחווה / המשתמש התחלפו.
 *  - פרטי הודעה — detail. מחליפים את תצוגת הרשימה; תשובה מאוחרת של הודעה שכבר נסגרה נזרקת.
 *  - תצוגה מקדימה, שליחה וניסיון חוזר — חיווי על הכפתור עצמו.
 * הטיוטה (נושא, תוכן, תנאים), סידור העמודות של כל טבלה, הסינון ומיקום הגלילה נשמרים כאן — בזיכרון
 * של המסך בלבד (לא באחסון), ומתאפסים ביציאה מהמסך.
 * אין במסך Realtime: השרת (parentMessaging) מחזיר נתונים רק לפי בקשה.
 */
@Component({
  selector: 'app-secretary-messages',
  standalone: true,
  imports: [TabsFrameComponent, PageHeaderComponent, LoadingPanelComponent, DataTableComponent, UiCellDirective,
    FilterPanelComponent, UiTipDirective, CommonModule, FormsModule],
  templateUrl: './secretary-messages.html',
  styleUrls: ['./secretary-messages.scss'],
})
export class SecretaryMessagesComponent {
  tab = signal<'compose' | 'sent'>('compose');
  preview = signal<Preview | null>(null);
  /** טבלת הנמענים מכווצת (סבב 6ג). תוצאה חדשה נפתחת תמיד; הכיווץ לא נוגע בתצוגה, באישור או בעמודות */
  readonly previewCollapsed = signal(false);

  // ---------- רשימות הטופס ----------
  readonly optionsState = signal<LoadState>('idle');
  instructors: Option[] = [];
  funds: Option[] = [];

  // ---------- טופס ההודעה (טיוטה בזיכרון המסך) ----------
  subject = '';
  body = '';
  rules: Rule[] = [this.newRule()];
  confirmSend = false;
  submitted = false;
  readonly previewLoading = signal(false);
  readonly sending = signal(false);
  readonly composeError = signal('');

  // ---------- היסטוריית השליחות ----------
  readonly history = signal<HistoryItem[]>([]);
  readonly historyState = signal<LoadState>('idle');
  readonly historyError = signal('');
  readonly historyCursor = signal<string | null>(null);
  readonly moreLoading = signal(false);
  /** הבקשה הפעילה לעמוד הראשון — מעבר ללשונית בזמן טעינה מצטרף אליה ולא שולח בקשה נוספת */
  private historyRequest: Promise<void> | null = null;
  /** מונה דורות: תשובה של טעינה שהוחלפה (רענון, החלפת חווה, יציאה מהמסך) נזרקת */
  private historyGen = 0;
  /** החווה והמשתמש שהרשימה שייכת להם — כדי לא להציג נתונים של חווה / משתמש קודמים */
  private historyContext = '';

  // סינון ההיסטוריה (חל על ההודעות שנטענו — ראו historyComplete)
  readonly historySearch = signal('');
  readonly historyFrom = signal('');
  readonly historyTo = signal('');

  // ---------- פרטי הודעה ----------
  readonly detailId = signal<string | null>(null);
  readonly detail = signal<Detail | null>(null);
  readonly detailState = signal<LoadState>('idle');
  readonly detailError = signal('');
  private detailToken = 0;
  readonly retrying = signal(false);
  readonly retryFeedback = signal('');
  readonly retryError = signal('');

  /** סידור העמודות של כל טבלה — עצמאי, בזיכרון המסך בלבד (הטבלאות נבנות מחדש במעבר תצוגה) */
  readonly historyLayout = signal<ColumnLayout | null>(null);
  readonly previewLayout = signal<ColumnLayout | null>(null);
  readonly detailLayout = signal<ColumnLayout | null>(null);
  /** מיקום הגלילה הפנימי של טבלת ההיסטוריה — נשמר בפתיחת הודעה ומוחזר בחזרה */
  readonly historyScroll = signal<{ top: number; left: number } | null>(null);
  private historyTable = viewChild<DataTableComponent<HistoryItem>>('historyTable');

  private alive = true;

  readonly historyColumns: TableColumn[] = [
    { id: 'subject', label: 'נושא', wrap: true, minWidth: '220px' },
    { id: 'senderName', label: 'שולח/ת', minWidth: '140px' },
    { id: 'recipientCount', label: 'נמענים', align: 'center', minWidth: '96px' },
    { id: 'createdAt', label: 'מועד שליחה', minWidth: '140px' },
  ];
  /** טבלאות הנמענים — אותם שדות שהוצגו קודם, בלי שדות חדשים */
  readonly previewColumns: TableColumn[] = [
    { id: 'name', label: 'הורה', minWidth: '160px' },
    { id: 'emails', label: 'כתובות מייל', wrap: true, minWidth: '220px' },
  ];
  readonly detailColumns: TableColumn[] = [
    ...this.previewColumns,
    { id: 'emailStatus', label: 'מייל', minWidth: '110px' },
    { id: 'inAppStatus', label: 'אזור ההורים', minWidth: '120px' },
  ];
  readonly historyKey = (item: HistoryItem) => item.id;
  readonly recipientKey = (row: Recipient) => row.uid;
  readonly historyRowLabel = (item: HistoryItem) => `צפייה בפרטי ההודעה: ${item.subject}`;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.alive = false;
      this.historyGen++;
      this.detailToken++;
    });
  }

  async ngOnInit() {
    try {
      await ensureTenantContextReady();
    } catch {
      // השגיאה תוצג באזור שבו היא רלוונטית (api זורק הודעה מתאימה)
    }
    if (!this.alive) return;
    // שתי הטעינות במקביל ובלתי תלויות: הטופס לא ממתין להיסטוריה, וכשל באחת לא חוסם את השנייה
    void this.loadOptions();
    void this.ensureHistory();
  }

  // ======================================================================
  //  רשימות הטופס
  // ======================================================================
  async loadOptions() {
    if (this.optionsState() === 'loading') return;
    this.optionsState.set('loading');
    try {
      const options = await this.api<{ instructors: Option[]; funds: Option[] }>('options');
      if (!this.alive) return;
      this.instructors = options.instructors;
      this.funds = options.funds;
      this.optionsState.set('ready');
    } catch {
      if (this.alive) this.optionsState.set('error');
    }
  }

  // ======================================================================
  //  טופס ההודעה
  // ======================================================================
  private newRule(): Rule {
    return { kind: 'activeChild', join: 'and', date: '', instructorIds: [], fundId: '' };
  }

  addRule() {
    this.rules.push(this.newRule());
    this.invalidate();
  }

  removeRule(index: number) {
    this.rules.splice(index, 1);
    this.invalidate();
  }

  /** כל שינוי בתוכן או בתנאים מבטל את התצוגה המקדימה ואת האישור — אי אפשר לאשר מידע מיושן */
  invalidate() {
    this.preview.set(null);
    this.confirmSend = false;
  }

  /** תחילת קבוצת תנאים חדשה ("או") — להפרדה החזותית בין הקבוצות */
  startsGroup(index: number): boolean {
    return index > 0 && this.rules[index].join === 'or';
  }

  get readyToPreview(): boolean {
    return !!this.subject.trim() && !!this.body.trim() && this.rules.every(rule =>
      (rule.kind !== 'lesson' || (!!rule.date && rule.instructorIds.length > 0)) &&
      (rule.kind !== 'missingReferral' || !!rule.fundId));
  }

  /**
   * למה אי אפשר עדיין להציג נמענים — לחיווי ליד הכפתור (aria-describedby). '' = אפשר.
   * השרת שומר את התצוגה המקדימה יחד עם הנושא והתוכן שיישלחו (השליחה היא לפי previewId),
   * ולכן גם הם נדרשים — זו לא דרישה חדשה, רק הסבר לתנאי הקיים של readyToPreview.
   */
  get previewBlockReason(): string {
    if (this.readyToPreview) return '';
    const missing: string[] = [];
    if (this.rules.some(rule => rule.kind === 'lesson' && (!rule.date || !rule.instructorIds.length))) {
      missing.push('תאריך ומדריכים בתנאי השיעור');
    }
    if (this.rules.some(rule => rule.kind === 'missingReferral' && !rule.fundId)) missing.push('קופת חולים בתנאי ההפניה');
    const content: string[] = [];
    if (!this.subject.trim()) content.push('נושא');
    if (!this.body.trim()) content.push('תוכן ההודעה');
    missing.push(...content);
    const text = `כדי להציג את הנמענים יש להשלים: ${missing.join(', ')}.`;
    return content.length ? `${text} התצוגה המקדימה נשמרת יחד עם הנושא והתוכן שיישלחו.` : text;
  }

  async loadPreview() {
    if (this.previewLoading() || this.sending()) return;

    this.confirmSend = false;
    this.composeError.set('');
    this.previewLoading.set(true);
    // הבקשה נשלחת עם התוכן והתנאים של הרגע הזה; אם הם השתנו בזמן ההמתנה — התוצאה כבר לא תקפה
    const sent = this.draftSignature();
    try {
      const result = await this.api<Preview>('preview', {
        subject: this.subject.trim(), body: this.body.trim(),
        rules: this.rules.map((rule, index) => ({ ...rule, join: index ? rule.join : 'and' })),
      });
      if (this.alive && sent === this.draftSignature()) {
        this.previewCollapsed.set(false);
        this.preview.set(result);
      }
    } catch (error) {
      if (this.alive && sent === this.draftSignature()) {
        this.invalidate();
        this.composeError.set(this.message(error));
      }
    } finally {
      if (this.alive) this.previewLoading.set(false);
    }
  }

  private draftSignature(): string {
    return JSON.stringify([this.subject.trim(), this.body.trim(), this.rules]);
  }

  async send() {
    const preview = this.preview();
    if (!preview?.recipients.length || !this.confirmSend || this.submitted || this.sending() || this.previewLoading()) return;
    this.composeError.set('');
    this.sending.set(true);
    try {
      const result = await this.api<{ id: string }>('send', { previewId: preview.id });
      if (!this.alive) return;
      this.submitted = true;
      this.invalidate();
      this.tab.set('sent');
      // הנתונים השתנו בפועל: רענון ההיסטוריה (והמונה) ופתיחת ההודעה שנשלחה — כמו קודם
      void this.ensureHistory(true);
      void this.openMessage(result.id);
    } catch (error) {
      if (this.alive) this.composeError.set(this.message(error));
    } finally {
      if (this.alive) this.sending.set(false);
    }
  }

  /** לשונית "הודעה חדשה". הטיוטה נשמרת; מתאפסת רק אחרי שליחה מוצלחת (כמו קודם) */
  newMessage() {
    if (this.submitted) {
      this.subject = '';
      this.body = '';
      this.rules = [this.newRule()];
      this.submitted = false;
    }
    this.composeError.set('');
    this.tab.set('compose');
  }

  boldSelection(editor: HTMLTextAreaElement): void {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = editor.value.slice(start, end);

    if (!selected.trim() || /[\r\n*]/.test(selected)) return;
    if (editor.maxLength >= 0 && editor.value.length + 4 > editor.maxLength) return;

    editor.setRangeText(`**${selected}**`, start, end, 'select');
    this.body = editor.value;
    this.invalidate();
    editor.focus();
  }

  formatMessageParts(body: string): string[] {
    return body.split(/\*\*([^*\r\n]+)\*\*/g);
  }

  // ======================================================================
  //  היסטוריית השליחות
  // ======================================================================
  /** לשונית "היסטוריית שליחות": מציגה את מה שכבר נטען — בלי בקשה חדשה */
  showHistory() {
    this.tab.set('sent');
    this.closeMessage();
    void this.ensureHistory();
  }

  /**
   * העמוד הראשון של ההיסטוריה.
   *  - כבר נטען (גם אם ריק) / בטעינה → אין בקשה חדשה (מצטרפים לבקשה הפעילה).
   *  - force (אחרי שליחה / ניסיון חוזר), נכשל, או שהחווה / המשתמש התחלפו → טעינה מחדש.
   */
  ensureHistory(force = false): Promise<void> {
    const context = this.currentContext();
    const changed = !!this.historyContext && context !== this.historyContext;
    if (changed) this.resetHistory();
    const state = this.historyState();
    if (!force && state === 'loading' && this.historyRequest) return this.historyRequest;
    if (!force && state === 'ready') return Promise.resolve();
    return this.loadHistoryPage(false);
  }

  /** "שליחות נוספות" — העמוד הבא, מצורף לרשימה */
  loadMoreHistory(): Promise<void> {
    if (!this.historyCursor() || this.moreLoading() || this.historyState() !== 'ready') return Promise.resolve();
    return this.loadHistoryPage(true);
  }

  retryHistory() {
    void this.ensureHistory(true);
  }

  private resetHistory() {
    this.historyGen++;
    this.historyRequest = null;
    this.history.set([]);
    this.historyCursor.set(null);
    this.historyState.set('idle');
    this.historyScroll.set(null);
    this.moreLoading.set(false);
  }

  private loadHistoryPage(append: boolean): Promise<void> {
    const gen = append ? this.historyGen : ++this.historyGen;
    const context = this.currentContext();
    if (append) this.moreLoading.set(true);
    else { this.historyState.set('loading'); this.historyError.set(''); }
    const request = (async () => {
      try {
        const result = await this.api<{ items: HistoryItem[]; nextCursor: string | null }>(
          'history', { cursor: append ? this.historyCursor() : null },
        );
        if (gen !== this.historyGen) return; // הוחלפה בבקשה חדשה יותר / יציאה מהמסך
        if (append) {
          // הגנה מכפילות (למשל אם הודעה חדשה הזיזה את העמודים)
          const known = new Set(this.history().map(item => item.id));
          this.history.update(items => [...items, ...result.items.filter(item => !known.has(item.id))]);
        } else {
          this.history.set(result.items);
          this.historyScroll.set(null);
        }
        this.historyCursor.set(result.nextCursor);
        this.historyContext = context;
        this.historyState.set('ready');
      } catch (error) {
        if (gen !== this.historyGen) return;
        if (append) this.historyError.set(this.message(error));
        else { this.historyError.set(this.message(error)); this.historyState.set('error'); }
      } finally {
        if (gen === this.historyGen) {
          if (append) this.moreLoading.set(false);
          else this.historyRequest = null;
        }
      }
    })();
    if (!append) this.historyRequest = request;
    return request;
  }

  /** מספר ההודעות ללשונית: "—" כשעדיין לא ידוע; "25+" כשיש הודעות שעוד לא נטענו */
  readonly historyTabCount = computed(() => {
    if (this.historyState() !== 'ready') return '—';
    const n = this.history().length;
    return this.historyCursor() ? `${n}+` : String(n);
  });

  readonly historyTabCountLabel = computed(() => {
    if (this.historyState() !== 'ready') return 'מספר ההודעות עדיין לא ידוע';
    const n = this.history().length;
    return this.historyCursor() ? `יותר מ־${n} הודעות` : `${n} הודעות`;
  });

  readonly historyFilterActive = computed(() =>
    !!this.normalize(this.historySearch()) || !!this.historyFrom() || !!this.historyTo());

  readonly historyRangeInvalid = computed(() =>
    !!this.historyFrom() && !!this.historyTo() && this.historyFrom() > this.historyTo());

  /** הסינון חל על ההודעות שנטענו (השרת לא תומך בחיפוש / תאריכים — ראו המדריך, 4.21) */
  readonly filteredHistory = computed(() => {
    const items = this.history();
    if (!this.historyFilterActive()) return items;
    if (this.historyRangeInvalid()) return [];
    const term = this.normalize(this.historySearch());
    const from = this.historyFrom();
    const to = this.historyTo();
    return items.filter(item => {
      if (term && !this.normalize(item.subject).includes(term) && !this.normalize(item.senderName).includes(term)) return false;
      const day = this.localDay(item.createdAt);
      if (from && day < from) return false;
      if (to && day > to) return false; // יום הסיום נכלל במלואו (השוואה לפי יום מקומי)
      return true;
    });
  });

  /**
   * האם תוצאת הסינון כוללת את כל ההיסטוריה:
   * כל העמודים נטענו, או שהסינון כולל "מתאריך" וההודעות שנטענו כבר ישנות ממנו
   * (הרשימה ממוינת מהחדשה לישנה, ולכן בעמודים הבאים אין עוד התאמות).
   */
  readonly historyComplete = computed(() => {
    if (!this.historyCursor()) return true;
    const from = this.historyFrom();
    const items = this.history();
    return !!from && !this.historyRangeInvalid() && !!items.length && this.localDay(items[items.length - 1].createdAt) < from;
  });

  readonly historyEmptyText = computed(() => {
    if (this.historyRangeInvalid()) return 'טווח התאריכים לא תקין';
    if (this.historyFilterActive()) {
      return this.historyComplete() ? 'לא נמצאו הודעות בהתאם לסינון' : 'לא נמצאו התאמות בהודעות שנטענו — אפשר לטעון הודעות ישנות יותר';
    }
    return 'אין שליחות להצגה';
  });

  clearHistoryFilter() {
    this.historySearch.set('');
    this.historyFrom.set('');
    this.historyTo.set('');
  }

  private normalize(value: string | null | undefined): string {
    return (value ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('he');
  }

  /** היום (YYYY-MM-DD) לפי שעון הדפדפן — אותו שעון שבו מוצג "מועד שליחה" בטבלה */
  private localDay(iso: string): string {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  // ======================================================================
  //  פרטי הודעה
  // ======================================================================
  async openMessage(id: string) {
    if (this.detailId() === id && this.detailState() === 'loading') return; // אותה בקשה כבר פעילה
    // שמירת מיקום הגלילה של הרשימה לפני שהיא מוחלפת בתצוגת הפרטים
    const table = this.historyTable();
    if (table && this.detailId() === null) this.historyScroll.set(table.scrollPosition());
    const token = ++this.detailToken;
    this.detailId.set(id);
    this.detail.set(null);
    this.detailError.set('');
    this.retryFeedback.set('');
    this.retryError.set('');
    this.detailState.set('loading');
    try {
      const result = await this.api<Detail>('detail', { id });
      if (token !== this.detailToken) return; // המשתמשת כבר חזרה / פתחה הודעה אחרת
      this.detail.set(result);
      this.detailState.set('ready');
    } catch (error) {
      if (token !== this.detailToken) return;
      this.detailError.set(this.message(error));
      this.detailState.set('error');
    }
  }

  retryDetail() {
    const id = this.detailId();
    if (id) void this.openMessage(id);
  }

  /** חזרה לרשימה — בלי טעינה מחדש; תשובה מאוחרת של הפרטים לא תפתח אותם שוב */
  closeMessage() {
    this.detailToken++;
    this.detailId.set(null);
    this.detail.set(null);
    this.detailState.set('idle');
    this.detailError.set('');
  }

  unverifiedCount(message: Detail): number {
    return message.recipients.filter(row => row.emailStatus === 'unknown').length;
  }

  async retryUnverified(message: Detail): Promise<void> {
    const count = this.unverifiedCount(message);
    if (!count || this.retrying()) return;

    const approved = window.confirm(
      `לנסות שוב לשלוח מייל ל־${count} נמענים שהשליחה אליהם לא אומתה? ` +
      'אם מייל כבר יצא לפני שהסטטוס נשמר, הנמען עשוי לקבל אותו שוב.',
    );
    if (!approved) return;

    this.retryFeedback.set('');
    this.retryError.set('');
    this.retrying.set(true);
    const token = this.detailToken;
    try {
      const { queued } = await this.api<{ queued: number }>('retryUnverified', { id: message.id });
      if (token !== this.detailToken) return;
      this.retryFeedback.set(
        queued ? `${queued} מיילים הועברו לתור השליחה.` : 'אין כרגע מיילים זמינים לניסיון חוזר.',
      );
      const fresh = await this.api<Detail>('detail', { id: message.id });
      if (token === this.detailToken) this.detail.set(fresh);
    } catch (error) {
      if (token === this.detailToken) this.retryError.set(this.message(error));
    } finally {
      if (this.alive) this.retrying.set(false);
    }
  }

  status(value?: string): string {
    const labels: Record<string, string> = {
      pending: 'ממתין', sent: 'נשלח', published: 'פורסם', failed: 'נכשל',
      missing_email: 'אין כתובת מייל', skipped: 'דולג', unknown: 'טרם אומת',
    };
    return value ? labels[value] ?? value : '—';
  }

  /** גוון התגית המשותפת לפי הסטטוס — תצוגה בלבד, המשמעות לא משתנה */
  statusTone(value?: string): string {
    switch (value) {
      case 'sent': case 'published': return 'chip-primary';
      case 'failed': return 'chip-danger';
      case 'missing_email': case 'unknown': return 'chip-warning';
      case 'pending': return 'chip-info';
      default: return 'chip-neutral';
    }
  }

  // ======================================================================
  //  תשתית
  // ======================================================================
  private currentContext(): string {
    return `${getAuth().currentUser?.uid ?? ''}|${getCurrentFarmMetaSync()?.id ?? ''}`;
  }

  private message(error: unknown): string {
    return error instanceof Error && error.message ? error.message : 'אירעה שגיאה. נסי שוב.';
  }

  private async api<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
    const user = getAuth().currentUser;
    if (!user) throw new Error('יש להתחבר מחדש.');
    const farm = getCurrentFarmMetaSync();
    const tenantId = farm?.id;
    if (!tenantId) throw new Error('יש לבחור חווה פעילה.');
    const functions = getFunctions(getAuth().app, 'us-central1');
    const call = httpsCallable<Record<string, unknown>, T>(functions, 'parentMessaging');
    return (await call({ ...payload, action, tenantId: String(tenantId) })).data;
  }
}
