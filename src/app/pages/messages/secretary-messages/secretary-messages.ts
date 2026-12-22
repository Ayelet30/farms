import { TabsFrameComponent } from '../../../shared/components/tabs-frame/tabs-frame.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { LoadingPanelComponent } from '../../../shared/components/loading-panel/loading-panel.component';
import { Component, signal } from '@angular/core';
import { DataTableComponent } from '../../../shared/components/data-table/data-table.component';
import { UiCellDirective } from '../../../shared/components/data-table/ui-cell.directive';
import { ColumnLayout, TableColumn } from '../../../shared/components/data-table/table-columns';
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

@Component({
  selector: 'app-secretary-messages',
  standalone: true,
  imports: [TabsFrameComponent, PageHeaderComponent, LoadingPanelComponent, DataTableComponent, UiCellDirective, CommonModule, FormsModule],
  templateUrl: './secretary-messages.html',
  styleUrls: ['./secretary-messages.scss'],
})
export class SecretaryMessagesComponent {
  tab = signal<'compose' | 'sent'>('compose');
  busy = signal(false);
  error = signal('');
  preview = signal<Preview | null>(null);
  history = signal<HistoryItem[]>([]);
  detail = signal<Detail | null>(null);
  historyCursor: string | null = null;
  /** עמודות טבלת היסטוריית השליחות — אותם שדות שהוצגו קודם בשורות, בלי שדות חדשים */
  /**
   * סידור העמודות של טבלת ההיסטוריה — נשמר בזיכרון של המסך בלבד (לא באחסון ולא בפרופיל).
   * הטבלה עצמה נבנית מחדש במעבר בין לשוניות, ולכן המצב מוחזק כאן: הוא שורד מעבר לשוניות,
   * פתיחת פרטי הודעה וחזרה, רענון וטעינת שליחות נוספות, ומתאפס רק ביציאה מהמסך.
   */
  readonly historyLayout = signal<ColumnLayout | null>(null);

  readonly historyColumns: TableColumn[] = [
    { id: 'subject', label: 'נושא', wrap: true, minWidth: '220px' },
    { id: 'senderName', label: 'שולח/ת', minWidth: '140px' },
    { id: 'recipientCount', label: 'נמענים', align: 'center', minWidth: '96px' },
    { id: 'createdAt', label: 'מועד שליחה', minWidth: '140px' },
  ];
  readonly historyKey = (item: HistoryItem) => item.id;
  readonly historyRowLabel = (item: HistoryItem) => `צפייה בפרטי ההודעה: ${item.subject}`;
  instructors: Option[] = [];
  funds: Option[] = [];
  subject = '';
  body = '';
  rules: Rule[] = [this.newRule()];
  confirmSend = false;
  submitted = false;

  /** תצוגה בלבד: טעינת רשימות הטופס (מדריכים, קופות) בכניסה למסך — הטופס מוסתר עד שהיא מסתיימת */
  readonly optionsLoading = signal(true);

  async ngOnInit() {
    try {
      await this.run(async () => {
        await ensureTenantContextReady();
        const options = await this.api<{ instructors: Option[]; funds: Option[] }>('options');
        this.instructors = options.instructors;
        this.funds = options.funds;
      });
    } finally {
      this.optionsLoading.set(false);
    }
  }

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

  invalidate() {
    this.preview.set(null);
    this.confirmSend = false;
  }

  get readyToPreview(): boolean {
    return !!this.subject.trim() && !!this.body.trim() && this.rules.every(rule =>
      (rule.kind !== 'lesson' || (!!rule.date && rule.instructorIds.length > 0)) &&
      (rule.kind !== 'missingReferral' || !!rule.fundId));
  }

  async loadPreview() {
    this.invalidate();
    await this.run(async () => {
      this.preview.set(await this.api<Preview>('preview', {
        subject: this.subject.trim(), body: this.body.trim(),
        rules: this.rules.map((rule, index) => ({ ...rule, join: index ? rule.join : 'and' })),
      }));
    });
  }
  readonly retryFeedback = signal('');

unverifiedCount(message: Detail): number {
  return message.recipients.filter(row => row.emailStatus === 'unknown').length;
}

async retryUnverified(message: Detail): Promise<void> {
  const count = this.unverifiedCount(message);
  if (!count || this.busy()) return;

  const approved = window.confirm(
    `לנסות שוב לשלוח מייל ל־${count} נמענים שהשליחה אליהם לא אומתה? ` +
    'אם מייל כבר יצא לפני שהסטטוס נשמר, הנמען עשוי לקבל אותו שוב.',
  );
  if (!approved) return;

  this.retryFeedback.set('');
  await this.run(async () => {
    const { queued } = await this.api<{ queued: number }>(
      'retryUnverified',
      { id: message.id },
    );
    this.retryFeedback.set(
      queued ? `${queued} מיילים הועברו לתור השליחה.` : 'אין כרגע מיילים זמינים לניסיון חוזר.',
    );
    this.detail.set(await this.api<Detail>('detail', { id: message.id }));
  });
}

  async send() {
    const preview = this.preview();
    if (!preview?.recipients.length || !this.confirmSend || this.submitted) return;
    await this.run(async () => {
      const result = await this.api<{ id: string }>('send', { previewId: preview.id });
      this.submitted = true;
      this.invalidate();
      this.history.set([]);
      this.historyCursor = null;
      this.tab.set('sent');
      this.detail.set(await this.api<Detail>('detail', { id: result.id }));
    });
  }

  newMessage() {
    if (this.submitted) {
      this.subject = '';
      this.body = '';
      this.rules = [this.newRule()];
      this.submitted = false;
    }
    this.error.set('');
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

  async loadHistory(append = false) {
    this.tab.set('sent');
    this.detail.set(null);
    if (!append) {
      this.history.set([]);
      this.historyCursor = null;
    }
    await this.run(async () => {
      const result = await this.api<{ items: HistoryItem[]; nextCursor: string | null }>(
        'history', { cursor: this.historyCursor },
      );
      this.history.update(items => [...items, ...result.items]);
      this.historyCursor = result.nextCursor;
    });
  }

  async openMessage(id: string) {
    this.retryFeedback.set('');
    await this.run(async () => this.detail.set(await this.api<Detail>('detail', { id })));
  }

  status(value?: string): string {
    const labels: Record<string, string> = {
      pending: 'ממתין', sent: 'נשלח', published: 'פורסם', failed: 'נכשל',
      missing_email: 'אין כתובת מייל', skipped: 'דולג', unknown: 'טרם אומת',
    };
    return value ? labels[value] ?? value : '—';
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

  private async run(work: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'אירעה שגיאה. נסי שוב.');
    } finally {
      this.busy.set(false);
    }
  }
}
