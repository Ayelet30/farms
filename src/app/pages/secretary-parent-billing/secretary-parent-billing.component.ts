// src/app/pages/secretary-parent-billing/secretary-parent-billing.component.ts

import { TabsFrameComponent } from '../../shared/components/tabs-frame/tabs-frame.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';
import { FilterPanelComponent } from '../../shared/components/filter-panel/filter-panel.component';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CollectionReviewButton } from './collection-review.component';
import { ClosingLessonsComponent, ClosingTransferDialog, toggleSource } from './closing-lessons.component';
import { verifiedClosing, type ClosingLesson } from '../../../../functions/src/parent-billing-run';
import { MatIconModule } from '@angular/material/icon';
import { createParentCredit, getCurrentFarmMetaSync } from '../../services/supabaseClient.service';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { CreditDialogComponent } from './credit-dialog.component';
import { Component, DestroyRef, ElementRef, OnInit, signal, computed, inject, Inject, viewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import {
  PaymentsService,
  ParentChargeRow,
} from '../../services/payments.service';
import { TranzilaService } from '../../services/tranzila.service';
import { AdditionalChargeDialogComponent } from './additional-charge-dialog.component';
import { MailService } from '../../services/mail.service';
import { dbTenant, dbPublic, onTenantChange, requireTenant } from '../../services/supabaseClient.service';
import { CollectPaymentsDialogComponent, CollectionOverrideDialog } from './collect-payments-dialog.component';
import { blockText, checkPreview, describeBlock, previewRow, type CollectionBlock, type OverrideTicket } from './collection-preview';
import {
  billingPeriod, israelBillingDate, runParentBilling, monthlyBillingSchema,
  reconcileMonthlyBilling, type MonthlyRun, type MonthlyPlan,
} from '../../../../functions/src/parent-billing-run';
import { parseVerified, matchVerified, checkChoices, bindAttempts, type VerifiedCharge } from './verified-selection';
import { readBillingRows, readChargeChildren, readChargeInstructors, type BillingRow as ChargeWithPaymentStatus } from './billing-list';
import { UiTipDirective } from '../../shared/directives/ui-tip.directive';
type ParentChildEmailInfo = {
  first_name: string | null;
  last_name: string | null;
  gov_id: string | null;
};
type PaymentRunReportRow = {
  chargeId?: string;
  exception?: boolean;
  parentName: string;
  amountAgorot: number;
  status: 'success' | 'failed' | 'blocked';
  reason: string;
};
@Component({
  selector: 'app-secretary-parent-billing',
  standalone: true,
  imports: [CollectionReviewButton, ClosingLessonsComponent, UiTipDirective, TabsFrameComponent, PageHeaderComponent, LoadingPanelComponent, FilterPanelComponent, CommonModule, FormsModule, MatIconModule],
  templateUrl: './secretary-parent-billing.component.html',
  styleUrls: ['./secretary-parent-billing.component.scss'],
})

export class SecretaryParentBillingComponent implements OnInit {

  private dialog = inject(MatDialog);
  private tranzila = inject(TranzilaService);

  // === פילטרים ===
  parentNameFilter = signal<string>('');
  successMessage = signal<string | null>(null);
  // נתונים
  charges = signal<ChargeWithPaymentStatus[]>([]);
  // סטטוסים
  loading = signal(false);
  paymentProcessing = signal(false);
  paymentReportOpen = signal(false);
  paymentProgress = signal({ completed: 0, total: 0 });
  error = signal<string | null>(null);
  hasLoadedOnce = signal(false);
  // בחירת חיובים לסליקה
  selectedChargeIds = signal<Set<string>>(new Set());
  private readonly blockedReasons = signal(new Map<string,CollectionBlock>());
  readonly blockedSelection = computed(() => this.selectedRows()
    .filter(c => this.blockedReasons().has(c.id))
    .map(c => this.blockedReasons().get(c.id)!));
  readonly blockText = blockText;
  private reviewedSelection?: {selected: ChargeWithPaymentStatus[]; ready: ChargeWithPaymentStatus[]; tickets:Map<string,OverrideTicket>};
  readonly checkAgain = signal(false);
  private readonly blockPanel = viewChild<ElementRef<HTMLElement>>('blockPanel');
  private readonly removedFromImport = new Set<string>();
  recalculatingChargeIds = signal<Set<string>>(new Set());
  failedChargeIds = signal<Set<string>>(new Set());
  activeTab = signal<'open' | 'all' | 'selected'>('open');
  private returnTab: 'open' | 'all' = 'open';
  private returnPage = 0;
  quick = signal<'ready' | 'blocked' | 'notes' | 'failed' | ''>('');
  statusFilter = signal('');
  cardFilter = signal('');
  methodFilter = signal('');
  creditsOnly = signal(false);
  minimumDue = signal<number | null>(null);
  sortBy = signal('period');
  instructorFilter = signal('');
  instructorsByCharge = signal<Map<string,string> | null>(null);
  instructorError = signal(false);
  loadingInstructors = signal(false);
  imported = signal<VerifiedCharge[] | null>(null);
  importErrors = signal<string[]>([]);
  acceptSubset = signal(false);
  childFilter = signal('');
  childrenByCharge = signal<Map<string, string> | null>(null);
  loadingChildren = signal(false);
  childError = signal(false);
  filtersExpanded = signal(false);
  billingToolsOpen = signal(false);
  reviewing = signal(false);
  busy = computed(() => this.loading() || this.billingRunning() || this.paymentProcessing() ||
    this.paymentReportOpen() || this.reviewing() || this.recalculatingChargeIds().size > 0);
  extraCount = computed(() => [this.childFilter().trim(), this.instructorFilter().trim(), this.cardFilter(), this.methodFilter(),
    this.creditsOnly(), this.minimumDue()].filter(Boolean).length);
  private generation = 0;
  private loadedSchema = '';
  private unsubscribeTenant?: () => void;
  private reviewRef?: MatDialogRef<CollectPaymentsDialogComponent>;
  private overrideRef?: MatDialogRef<CollectionOverrideDialog>;
  private reportRef?: MatDialogRef<PaymentRunReportDialogComponent>;
  private billingReviewRef?: MatDialogRef<BillingReviewDialog>;
  private transferRef?: MatDialogRef<ClosingTransferDialog>;
  readonly receipts = signal<ClosingLesson[]>([]);
  readonly receiptMessage = signal('');
  readonly approvedSources = signal(new Set<string>());
  readonly sourcesReady = computed(() => this.monthlyRun()?.plans.every(p=>verifiedClosing(p,this.approvedSources())) ?? true);
  toggleOffset(id:string) {
    this.historyApproved.set(false);
    this.approvedSources.update(s=>toggleSource(s,id));
  }

  async documentTransfer(uid:string, parent:string, row:ClosingLesson) {
    const generation = this.generation;
    const active = () => this.usesMonthlyPreview() && this.currentSchema() === monthlyBillingSchema && this.generation === generation;
    if (!active() || this.transferRef || row.reason || row.bankRef || row.original<=row.prior) return;
    this.transferRef = this.dialog.open(ClosingTransferDialog, { data:{parent,row}, direction:'rtl',width:'430px' });
    try {
      const receipt = await firstValueFrom(this.transferRef.afterClosed());
      if (!active() || !receipt?.day || !receipt.reference) return;
      this.monthlyRun.set(null);
      this.approvedSources.set(new Set());
      this.historyApproved.set(false);
      this.error.set(null);
      this.successMessage.set(null);
      const {error} = await dbTenant().rpc('record_closing_transfer',{
        p_parent_uid:uid, p_charge_id:row.sourceCharge, p_item:row.source,
        p_amount:row.original-row.prior, p_reference:receipt.reference, p_date:receipt.day
      });
      if (!active()) return;
      if (error) throw error;
      this.checkAgain.set(this.anySelected());
      this.successMessage.set('ההחזר תועד בלבד. היתרה לא השתנתה. יש לחשב מחדש לפני אישור קיזוזים.');
      if (this.detailsOpenFor() === row.sourceCharge) await this.openChargeDetails(row.sourceCharge);
    } catch (e:any) {
      if (active()) {
        const message=e?.message || 'לא ניתן לאמת את שמירת התיעוד. יש לרענן את הפירוט לפני ניסיון נוסף.';
        this.error.set(message);
        this.receiptMessage.set(message);
      }
    } finally {
      this.transferRef=undefined;
    }
  }
  private readonly destroyRef = inject(DestroyRef);
  private readonly listTop = viewChild<ElementRef>('listTop');

removingDraftItem = signal<string | null>(null);

isCurrentDraft(charge: ParentChargeRow): boolean {
  return charge.raw_status === 'draft' && charge.charge_kind === 'monthly' &&
    charge.billing_month === israelBillingDate().slice(0,7) + '-01' && this.paidAgorot(charge) === 0;
}

canEditCredit(charge: ParentChargeRow): boolean {
  return !this.usesMonthlyPreview() || this.isCurrentDraft(charge);
}

canRemoveDraftItem(item: any): boolean {
  const charge = this.activeDetailsCharge();

  if (this.usesMonthlyPreview()) {
    const day = item.occur_date ?? item.item_date;
    return !!charge && this.isCurrentDraft(charge) && item.item_code !== 'prior_month_lesson_credit' &&
      item.source_table !== 'lesson_billing_items' && !item.metadata?.exception_id &&
      (!day || String(day).slice(0,7) === charge.billing_month?.slice(0,7));
  }
  return !!charge &&
    (charge.status === 'draft' || charge.status === 'failed');
}

async removeDraftItem(item: any): Promise<void> {
  if (item.is_removed || !this.canRemoveDraftItem(item)) return;

  const confirmed = window.confirm(
    'להסיר את השורה מהטיוטה?\n' +
    'הסכום יעודכן. השורה תישאר בפירוט ותוכלי להחזיר אותה.'
  );

  if (!confirmed) return;

  await this.changeDraftItem(item, false);
}

async restoreDraftItem(item: any): Promise<void> {
  if (!item.is_removed || !this.canRemoveDraftItem(item)) return;

  await this.changeDraftItem(item, true);
}

private async changeDraftItem(
  item: any,
  restore: boolean
): Promise<void> {
  const chargeId = this.detailsOpenFor();

  if (
    !chargeId ||
    !this.canRemoveDraftItem(item) ||
    this.removingDraftItem() !== null
  ) {
    return;
  }

  this.removingDraftItem.set(item.id);
  this.detailsError.set(null);
  this.successMessage.set(null);

  try {
    const { error } = await dbTenant().rpc(
      restore
        ? 'restore_draft_charge_item'
        : 'remove_draft_charge_item',
      {
        p_charge_id: chargeId,
        p_item_id: item.id,
        p_row_type: item.row_type,
      }
    );

    if (error) throw error;

    await this.loadCharges();

    if (this.detailsOpenFor() === chargeId) {
      await this.openChargeDetails(chargeId);
    }

    this.successMessage.set(
      restore
        ? 'השורה הוחזרה לטיוטה.'
        : 'השורה הוסרה מהטיוטה.'
    );
  } catch (e: any) {
    this.detailsError.set(
      e?.message ??
      (restore ? 'החזרת השורה נכשלה.' : 'הסרת השורה נכשלה.')
    );
  } finally {
    this.removingDraftItem.set(null);
  }
}

  selectableVisibleCharges = computed(() =>
    this.visibleCharges().filter((charge) => this.canSelectForPayment(charge))
  );

  allVisibleSelected = computed(() => {
    const rows = this.selectableVisibleCharges();
    return rows.length > 0 && rows.every((row) => this.selectedChargeIds().has(row.id));
  });

  someVisibleSelected = computed(() => {
    const rows = this.selectableVisibleCharges();
    const count = rows.filter((row) => this.selectedChargeIds().has(row.id)).length;
    return count > 0 && count < rows.length;
  });

  visiblePeriodLabel = computed(() => {
    const from = this.dateFrom();
    const to = this.dateTo();
    const format = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString('he-IL');
    if (from && to) return `${format(from)} – ${format(to)}`;
    if (from) return `מתאריך ${format(from)}`;
    if (to) return `עד ${format(to)}`;
    return 'כל התקופות';
  });

  activeDetailsCharge = computed(() =>
    this.charges().find((charge) => charge.id === this.detailsOpenFor()) ?? null
  );

  detailsOfficeNotes = computed(() => {
    const notes = new Map<string, { text: string; childName: string; occurDate: string | null }>();
    for (const item of this.detailsItems() ?? []) {
      const text = String(item.office_note ?? '').trim();
      if (!text || text.toLowerCase() === 'false') continue;
      const childName = String(item.child_name ?? '').trim() || 'ללא שם ילד';
      const occurDate = item.occur_date ?? null;
      notes.set(`${childName}|${occurDate}|${text}`, { text, childName, occurDate });
    }
    return Array.from(notes.values());
  });



  detailsOpenFor = signal<string | null>(null);
  detailsLoading = signal(false);
  detailsError = signal<string | null>(null);

  detailsItems = signal<any[]>([]);   // lesson items
  detailsPayments = signal<any[]>([]); // credits/payments

  detailsCredits = signal<any[]>([]);
  invoiceExtraLinesByChild = signal<Record<string, string>>({});
  billingRunDate = signal(israelBillingDate());
  billingRunning = signal(false);
  monthlyRun = signal<MonthlyRun | null>(null);
  readonly reviewExpiry = computed(() => {
    const run = this.monthlyRun();
    if (run?.mode !== 'preview' || !run.plans.length) return null;
    return Math.min(...run.plans.map(p => Date.parse(p.expiresAt!)));
  });
  readonly historyApproved = signal(false);
  readonly historyDelta = computed(() => this.monthlyRun()?.plans.reduce((sum, p) =>
    sum + (p.history ?? []).reduce((delta, h) => delta + h.after - h.before, 0), 0) ?? 0);
  readonly needsHistoryApproval = computed(() => this.monthlyRun()?.plans.some(p => p.requiresApproval) ?? false);
  readonly changeLabels = {
    offset: 'קיזוז שיעור ששולם', remove: 'הסרה מטיוטה', missing: 'חיוב השלמה נפרד',
    reprice: 'עדכון מחיר שיעור', lesson: 'הוספת שיעור', special: 'חיוב מיוחד',
  };
  usesMonthlyPreview() { return this.loadedSchema === monthlyBillingSchema; }

  async calculateMonthly(save = false) {
    const date = this.billingRunDate();
    const preview = this.monthlyRun();
    if (!date || this.busy() || !this.usesMonthlyPreview() || this.currentSchema() !== monthlyBillingSchema) return;
    if (save && (!preview || preview.mode !== 'preview' || preview.date !== date ||
        preview.failed.length || !preview.plans.length)) return;
    const approveHistory = save && this.needsHistoryApproval() && this.historyApproved();
    if (save && (!this.sourcesReady() || (this.needsHistoryApproval() && !approveHistory))) return;
    const approvedSources = this.approvedSources();
    this.approvedSources.set(new Set());
    this.historyApproved.set(false);
    const generation = this.generation;
    const active = () => generation === this.generation && this.currentSchema() === monthlyBillingSchema;
    this.billingRunning.set(true);
    this.monthlyRun.set(null);
    this.billingResult.set(null);
    this.error.set(null);
    this.successMessage.set(null);
    try {
      const result = await reconcileMonthlyBilling(dbTenant(), date,
        save && preview ? { mode: 'apply', preview, approveHistory, approvedSources } : { mode: 'preview' }, active, dbTenant);
      if (!active()) return;
      this.monthlyRun.set(result);
      if (save) {
        this.clearSelection();
        this.closeChargeDetails();
        await this.loadCharges();
      }
    } catch (e: any) {
      if (generation === this.generation) this.error.set(e?.message || 'החישוב הופסק');
    } finally {
      this.billingRunning.set(false);
    }
  }
  billingResult = signal<Awaited<ReturnType<typeof runParentBilling>> | null>(null);
  private creditDialogOpen = false;
  private additionalChargeDialogOpen = false;

  // להוסיף ליד signals הקיימים
  private readonly reportMonth = inject(Router).getCurrentNavigation()?.extras.state?.['dashboardMonth'];
  private readonly selectedMonth = /^20\d\d-(0[1-9]|1[0-2])$/.test(this.reportMonth) ? String(this.reportMonth) : '';
  private readonly allPeriods = inject(Router).getCurrentNavigation()?.extras.state?.['dashboardBilling'] === true;
  dateFrom = signal<string>(this.selectedMonth ? this.selectedMonth+'-01' : this.allPeriods ? '' : this.getCurrentMonthStart());
  dateTo = signal<string>(this.selectedMonth ? new Date(Date.UTC(+this.selectedMonth.slice(0,4),+this.selectedMonth.slice(5),0)).toISOString().slice(0,10) : this.allPeriods ? '' : this.getCurrentMonthEnd());

  pageSize = signal<number>(50);
  pageIndex = signal<number>(0);
  totalChargesCount = computed(() => this.filteredCharges().length);

  totalPages = computed(() =>
    Math.max(Math.ceil(this.totalChargesCount() / this.pageSize()), 1)
  );

  pageFrom = computed(() =>
    this.totalChargesCount() === 0 ? 0 : this.pageIndex() * this.pageSize() + 1
  );

  pageTo = computed(() =>
    Math.min((this.pageIndex() + 1) * this.pageSize(), this.totalChargesCount())
  );

  canGoPrev = computed(() => this.pageIndex() > 0);
  canGoNext = computed(() => this.pageIndex() + 1 < this.totalPages());
  constructor(private payments: PaymentsService, private mailService: MailService,
  ) { }

  // === helpers ===

  private shekelsFromAgorot(agorot: number | null | undefined): number {
    if (agorot == null) return 0;
    return agorot / 100;
  }
  remainingAgorot(c: ParentChargeRow): number {
    return this.realRemainingAgorot(c);
  }
  openCharges = computed(() => this.charges().filter(c => this.canSelectForPayment(c)));
  selectedRows = computed(() => this.openCharges().filter(c => this.selectedChargeIds().has(c.id)));
  selectedParentsCount = computed(() => new Set(this.selectedRows().map(c => c.parent_uid)).size);
  selectedTotal = computed(() => this.selectedRows().reduce((sum, c) => sum + this.remainingAgorot(c), 0));
  selectedOffPage = computed(() => this.selectedRows().length -
    this.visibleCharges().filter(c => this.isSelected(c.id)).length);

  private matchesQuick(c: ChargeWithPaymentStatus, key: string) {
    switch (key) {
      case 'notes': return this.hasOfficeNote(c);
      case 'failed': return this.canSelectForPayment(c) && this.displayStatus(c) === 'failed';
      case 'blocked': return this.canSelectForPayment(c) && !!c.paymentBlockReason;
      case 'ready': return this.canSelectForPayment(c) && !c.paymentBlockReason;
      default: return true;
    }
  }

  quickOptions = computed(() => {
    const base = this.activeTab() === 'all' ? this.charges() : this.openCharges();
    return ([
      ['ready','פתוחים עם כרטיס','credit_card'],
      ['blocked','ללא כרטיס בתוקף','credit_card_off'],
      ['failed','גבייה נכשלה','error_outline'],
      ['notes','עם הערת משרד','sticky_note_2'],
    ] as const).map(([key, title, icon]) => ({
      key, title, icon, count: base.filter(c => this.matchesQuick(c, key)).length,
    }));
  });

  filteredCharges = computed(() => {
    if (this.activeTab() === 'selected') return this.selectedRows();
    const base = this.activeTab() === 'open' ? this.openCharges() : this.charges();
    const words = this.parentNameFilter().trim().toLowerCase().split(/\s+/);
    const child = this.childFilter().trim().toLowerCase();
    const instructor = this.instructorFilter().trim().toLowerCase();
    const min = Math.round((this.minimumDue() ?? 0) * 100);
    const result = base.filter(c => {
      const text = [this.chargeParentName(c), c.description, this.officeNotePreview(c)].join(' ').toLowerCase();
      const card = !c.hasPaymentMethod ? 'missing' : c.hasExpiredPaymentMethod ? 'expired' : 'valid';
      return words.every(word => text.includes(word)) &&
        (!instructor || this.instructorsByCharge()?.get(c.id)?.toLowerCase().includes(instructor)) &&
        (!child || this.childrenByCharge()?.get(c.id)?.toLowerCase().includes(child)) &&
        this.matchesQuick(c, this.quick()) &&
        (!this.statusFilter() || this.statusFilter() === this.filterStatus(c)) &&
        (!this.cardFilter() || this.cardFilter() === card) &&
        (!this.methodFilter() || this.methodFilter() === c.collectedPaymentMethod) &&
        (!this.creditsOnly() || this.creditsAgorot(c) > 0) && this.remainingAgorot(c) >= min;
    });
    switch (this.sortBy()) {
      case 'name': return result.sort((a,b) => this.chargeParentName(a).localeCompare(this.chargeParentName(b), 'he'));
      case 'balance': return result.sort((a,b) => this.remainingAgorot(b) - this.remainingAgorot(a));
      case 'created': return result.sort((a,b) => b.created_at.localeCompare(a.created_at));
      default: return result;
    }
  });

  visibleCharges = computed(() => {
    const start = this.pageIndex() * this.pageSize();
    return this.filteredCharges().slice(start, start + this.pageSize());
  });

  chargesSummary = computed(() => this.filteredCharges().reduce((totals, c) => {
    if (c.status !== 'cancelled') {
      totals.total += this.chargeTotalAgorot(c);
      totals.paid += this.paidAgorot(c);
      totals.credits += this.creditsAgorot(c);
      totals.balance += this.remainingAgorot(c);
    }
    return totals;
  }, { total: 0, paid: 0, credits: 0, balance: 0 }));

  collectionRate = computed(() => {
    const { total, paid, credits } = this.chargesSummary();
    return total > 0 ? Math.min(100, Math.round((paid + credits) / total * 100)) : 0;
  });

  anySelected() { return this.selectedRows().length > 0; }

  async searchInstructors(value: string, keepPage = false) {
    this.instructorFilter.set(value);
    if (!keepPage) this.pageIndex.set(0);
    if (!value.trim() || this.instructorsByCharge() || this.loadingInstructors()) return;
    const generation = this.generation;
    this.loadingInstructors.set(true);
    this.instructorError.set(false);
    try {
      const index = await readChargeInstructors(dbTenant(), this.charges().map(c => c.id));
      if (generation === this.generation) this.instructorsByCharge.set(index);
    } catch {
      if (generation === this.generation) this.instructorError.set(true);
    } finally {
      if (generation === this.generation) this.loadingInstructors.set(false);
    }
  }

  async importFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.busy() || !this.usesMonthlyPreview()) return;
    const generation = this.generation;
    this.reviewing.set(true);
    this.clearSelection();
    this.error.set(null);
    this.successMessage.set(null);
    try {
      if (file.size > 4_000_000) throw new Error('קובץ גדול מדי');
      const entries = parseVerified(await file.text());
      if (generation !== this.generation || this.currentSchema() !== this.loadedSchema) return;
      this.resetFilters();
      this.billingToolsOpen.set(false);
      this.closeChargeDetails();
      this.imported.set(entries);
      await this.loadCharges();
      if (this.imported() === entries && this.anySelected()) this.onTabChange('selected');
    } catch (e: any) {
      if (generation === this.generation) {
        this.error.set(e?.message || 'ייבוא הרשימה נכשל');
      }
    } finally {
      this.reviewing.set(false);
    }
  }

  async exitImport() {
    const wasImported = this.imported();
    this.clearSelection();
    if (wasImported) await this.loadCharges();
  }

  clearSelection() {
    this.checkAgain.set(false);
    this.reviewedSelection = undefined;
    this.blockedReasons.set(new Map());
    this.removedFromImport.clear();
    this.imported.set(null);
    this.importErrors.set([]);
    this.acceptSubset.set(false);
    this.selectedChargeIds.set(new Set());
    if (this.activeTab() === 'selected') this.returnToList();
  }

  async searchChildren(value: string, keepPage = false) {
    this.childFilter.set(value);
    if (!keepPage) this.pageIndex.set(0);
    if (!value.trim() || this.childrenByCharge() || this.loadingChildren()) return;
    const generation = this.generation;
    this.loadingChildren.set(true);
    this.childError.set(false);
    try {
      const index = await readChargeChildren(dbTenant(), this.charges().map(c => c.id));
      if (generation === this.generation) this.childrenByCharge.set(index);
    } catch {
      if (generation === this.generation) this.childError.set(true);
    } finally {
      if (generation === this.generation) this.loadingChildren.set(false);
    }
  }

  hasOfficeNote(charge: ParentChargeRow): boolean {
    const note = (charge as any).office_note;
    if (note === true) return true;
    if (note == null || note === false) return false;
    const normalized = String(note).trim().toLowerCase();
    return normalized.length > 0 && normalized !== 'false' && normalized !== '0';
  }

  officeNotePreview(charge: ParentChargeRow): string | null {
    const note = (charge as any).office_note;
    if (note == null || typeof note === 'boolean') return null;
    const text = String(note).trim();
    return text && !['true', 'false', '0'].includes(text.toLowerCase()) ? text : null;
  }

  chargeParentName(charge: ParentChargeRow): string {
    return String(charge.parent_name ?? '').trim() ||
      [charge.first_name, charge.last_name].filter(Boolean).join(' ').trim() || 'הורה ללא שם';
  }

  filterStatus(c: ParentChargeRow) {
    const status = this.displayStatus(c);
    return this.usesMonthlyPreview() && status === 'paid' && !this.paidAgorot(c) ? 'closed' : status;
  }

  displayStatus(c: ParentChargeRow): ParentChargeRow['status'] {
    if (this.usesMonthlyPreview() && c.raw_status === 'draft' && c.status !== 'cancelled' &&
        !this.chargeTotalAgorot(c) && !this.paidAgorot(c) && !this.creditsAgorot(c)) return 'draft';
    if (c.status === 'cancelled' || c.status === 'paid') return c.status;
    if (!this.remainingAgorot(c) && this.chargeTotalAgorot(c) > 0) return 'paid';
    if (c.status === 'failed' || this.failedChargeIds().has(c.id)) return 'failed';
    if (c.status === 'pending') return 'pending';
    return this.paidAgorot(c) > 0 ? 'partial' : c.status;
  }

  closeChargeDetails(): void {
    this.detailsOpenFor.set(null);
    this.detailsLoading.set(false);
    this.detailsError.set(null);
    this.detailsItems.set([]);
    this.detailsCredits.set([]);
  }

  onDetailsBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.closeChargeDetails();
  }

  // === lifecycle ===

  private currentSchema() { return requireTenant().schema; }

  private async changeFarm(schema?: string) {
    if (schema === this.loadedSchema) return;
    this.monthlyRun.set(null);
    this.generation++;
    this.loadedSchema = '';
    this.reviewRef?.close();
    this.overrideRef?.close();
    this.reportRef?.close();
    this.billingReviewRef?.close();
    this.transferRef?.close();
    this.receipts.set([]);
    this.approvedSources.set(new Set());
    this.clearSelection();
    this.closeChargeDetails();
    this.charges.set([]);
    this.childrenByCharge.set(null);
    this.invoiceExtraLinesByChild.set({});
    this.failedChargeIds.set(new Set());
    this.billingResult.set(null);
    this.successMessage.set(null);
    this.resetFilters();
    if (schema) await this.loadCharges();
  }

  async ngOnInit() {
    this.unsubscribeTenant = onTenantChange(tenant => void this.changeFarm(tenant?.schema));
    this.destroyRef.onDestroy(() => {
      this.generation++;
      this.unsubscribeTenant?.();
      this.reviewRef?.close();
      this.overrideRef?.close();
      this.reportRef?.close();
    });
    await this.loadCharges();
  }

  async loadCharges(preserveUntilReport = false) {
    const generation = ++this.generation;
    if (!preserveUntilReport) this.blockedReasons.set(new Map());
    this.loading.set(true);
    this.loadingInstructors.set(false);
    this.instructorsByCharge.set(null);
    this.instructorError.set(false);
    this.loadingChildren.set(false);
    this.childrenByCharge.set(null);
    this.childError.set(false);
    this.error.set(null);
    try {
      this.loadedSchema = this.currentSchema();
      const batch = this.imported();
      const rows = await readBillingRows(this.payments, dbTenant(), batch ? {chargeIds:batch.map(r => r.chargeId)} : {
        dateFrom: this.dateFrom(), dateTo: this.dateTo(),
      }, profile => this.isCardExpired(profile), this.usesMonthlyPreview());
      if (generation !== this.generation) return;
      this.charges.set(rows);
      if (!preserveUntilReport && batch) {
        const {selected, errors} = this.matchImport(batch,rows);
        this.importErrors.set(errors);
        this.acceptSubset.set(false);
        this.updateSelection(selected);
      } else if (!preserveUntilReport) this.reconcileSelection();
      // Wait for the active filters before deciding whether the current page still exists.
      const keepPage = this.usesMonthlyPreview();
      const filters = [];
      if (this.instructorFilter()) filters.push(this.searchInstructors(this.instructorFilter(),keepPage));
      if (this.childFilter()) filters.push(this.searchChildren(this.childFilter(),keepPage));
      if (keepPage) await Promise.all(filters);
      if (generation === this.generation) this.clampPage();
    } catch (e: any) {
      if (generation !== this.generation) return;
      this.charges.set([]);
      this.error.set(e?.message ?? 'שגיאה בטעינת החיובים');
    } finally {
      if (generation === this.generation) {
        this.hasLoadedOnce.set(true);
        this.loading.set(false);
      }
    }
  }

  private reconcileSelection() {
    const valid = new Set(this.selectedRows().map(c => c.id));
    if (valid.size !== this.selectedChargeIds().size) {
      this.selectedChargeIds.set(valid);
      if (!valid.size && this.activeTab() === 'selected') this.returnToList();
    }
  }

  private clampPage() {
    this.pageIndex.set(Math.min(this.pageIndex(), this.totalPages() - 1));
  }

  private updateSelection(ids: Set<string>) {
    this.selectedChargeIds.set(ids);
    if (!ids.size && this.activeTab() === 'selected') this.returnToList();
    this.clampPage();
  }

  // === בחירת חיובים ===

  private matchImport(batch: VerifiedCharge[], rows: ChargeWithPaymentStatus[]) {
    const matched = matchVerified(batch,rows);
    for (const id of this.removedFromImport) {
      if (matched.selected.delete(id)) matched.errors.push(id + ' · הוסר מהבחירה לאחר דחיית האישור');
    }
    return matched;
  }

  removeBlockedCharge(id: string) {
    if (this.busy() || !this.usesMonthlyPreview() || this.currentSchema() !== monthlyBillingSchema ||
        !this.blockedReasons().has(id) || !this.isSelected(id)) return;
    const batch = this.imported();
    if (batch) {
      this.removedFromImport.add(id);
      this.acceptSubset.set(false);
      this.importErrors.set(this.matchImport(batch,this.charges()).errors);
    }
    const next = new Set(this.selectedChargeIds());
    next.delete(id);
    this.updateSelection(next);
  }

  async resolveBlock(id: string) {
    if (this.busy() || !this.usesMonthlyPreview() || this.currentSchema() !== monthlyBillingSchema) return;
    const charge = this.selectedRows().find(c => c.id === id);
    const block = this.blockedReasons().get(id);
    if (!charge || !block) return;
    if (block.action === 'recalculate') await this.recalculateParentCharge(charge);
    else if (block.action === 'details') await this.openChargeDetails(id);
    else await this.loadCharges();
  }

  toggleChargeSelection(chargeId: string, checked: boolean) {
    if (this.imported()) return;
    const next = new Set(this.selectedChargeIds());

    if (this.busy()) return;
    if (checked && this.openCharges().some(c => c.id === chargeId)) {
      next.add(chargeId);
    } else {
      next.delete(chargeId);
    }

    this.updateSelection(next);
  }
  toggleSelectAllVisible(checked: boolean) {
    if (this.imported()) return;
    if (this.busy()) return;
    const next = new Set(this.selectedChargeIds());
    for (const charge of this.selectableVisibleCharges()) {
      if (checked) next.add(charge.id);
      else next.delete(charge.id);
    }
    this.updateSelection(next);
  }

  isSelected(chargeId: string): boolean {
    return this.selectedChargeIds().has(chargeId);
  }

 canRecalculateParentCharge(charge: ParentChargeRow): boolean {
  if (this.usesMonthlyPreview()) return this.isCurrentDraft(charge);
  const isMonthly =
    String((charge as any).charge_kind ?? 'monthly') === 'monthly';

  const isZeroWithoutPayment =
    charge.status === 'paid' &&
    this.chargeTotalAgorot(charge) === 0 &&
    this.paidAgorot(charge) === 0 &&
    this.creditsAgorot(charge) === 0;

  return isMonthly && (
    ['draft', 'failed'].includes(charge.status) ||
    isZeroWithoutPayment
  );
}

  isRecalculatingParentCharge(chargeId: string): boolean {
    return this.recalculatingChargeIds().has(chargeId);
  }

  async recalculateParentCharge(charge: ParentChargeRow): Promise<void> {
    if (!this.canRecalculateParentCharge(charge)) return;

    const parentName = this.chargeParentName(charge);
    const reviewed = this.usesMonthlyPreview();
    let savedPlan: MonthlyPlan | undefined;
    const generation = this.generation;
    if (this.loadedSchema !== this.currentSchema() || this.busy()) return;
    if (!reviewed && !window.confirm(`לחשב מחדש את החיוב של ${parentName}?\n\nשורות השיעורים ייבנו מחדש לפי הנתונים וההגדרות העדכניים.`)) return;

    const next = new Set(this.recalculatingChargeIds());
    next.add(charge.id);
    this.recalculatingChargeIds.set(next);
    this.error.set(null);
    this.successMessage.set(null);

    try {
      if (reviewed) {
        const active = () => generation === this.generation && this.currentSchema() === monthlyBillingSchema;
        const args = { p_parent_uid: charge.parent_uid, p_billing_date: israelBillingDate() };
        const preview = await dbTenant().rpc('reconcile_parent_month', { ...args, p_mode: 'single_preview' });
        if (!active()) return;
        if (preview.error) throw preview.error;
        const plan = preview.data as MonthlyPlan;
        if (plan?.blockedCancellation) {
          const issues = (plan.issues ?? []).map(i => ({
            reason:i.reason, childName:i.source?.childName, day:i.source?.day
          }));
          if (!issues.length) issues.push({reason:plan.blockedCancellation,childName:undefined,day:undefined});
          const block: CollectionBlock = {
            chargeId:charge.id, parentName, amountAgorot:this.remainingAgorot(charge), issues,
            action:'details', instruction:'יש להשוות את השורות בפירוט החיוב ללוח ולבדוק שוב לאחר הטיפול.'
          };
          this.blockedReasons.update(all=>new Map(all).set(charge.id,block));
          this.error.set(`החיוב של ${parentName} לא השתנה. ${blockText(block)}`);
          requestAnimationFrame(()=>this.blockPanel()?.nativeElement.focus());
          return;
        }
        if (!plan?.token || plan.parentUid !== charge.parent_uid || plan.chargeId !== charge.id ||
            plan.date !== args.p_billing_date || plan.protected || !Array.isArray(plan.history) ||
            plan.requiresApproval !== (plan.history.length > 0 || !!plan.closingTotal)) {
          throw new Error('טיוטה לא תואמת. יש לרענן את רשימת החיובים.');
        }
        this.billingReviewRef = this.dialog.open(BillingReviewDialog, { data: plan, width: '650px', direction: 'rtl' });
        const confirmed = await firstValueFrom(this.billingReviewRef.afterClosed());
        this.billingReviewRef = undefined;
        if (!active()) return;
        if (confirmed?.documentBank) {
          await this.documentTransfer(charge.parent_uid,parentName,confirmed.documentBank);
          return;
        }
        if (plan.closingTotal ? !(confirmed instanceof Set && verifiedClosing(plan,confirmed)) :
            confirmed !== true || !verifiedClosing(plan,new Set())) return;
        const saved = await dbTenant().rpc('reconcile_parent_month', {
          ...args, p_mode: plan.closingTotal ? 'single_apply_closing' : 'single_apply',
          p_expected: plan.token, p_approve_history: plan.requiresApproval,
        });
        if (!active()) return;
        if (saved.error) throw saved.error;
        savedPlan = saved.data as MonthlyPlan;
        this.monthlyRun.set(null);
        this.historyApproved.set(false);
        this.checkAgain.set(this.anySelected());
      } else {
        const { error } = await dbTenant().rpc('recalculate_draft_charge', { p_charge_id: charge.id });
        if (error) throw error;
      }

      await this.loadCharges();

      if (reviewed && (generation+1 !== this.generation || this.currentSchema() !== monthlyBillingSchema || this.error())) return;
      if (this.detailsOpenFor() === charge.id) {
        await this.openChargeDetails(charge.id);
      }

      if (reviewed) {
        if (generation+1 !== this.generation || this.currentSchema() !== monthlyBillingSchema) return;
        const current = this.charges().find(c=>c.id===charge.id && c.parent_uid===charge.parent_uid);
        const review = savedPlan?.collectionReview;
        const manual = savedPlan?.closing?.reduce((n,line)=>n+line.manual,0) ?? 0;
        const message = `החיוב של ${parentName} נשמר ללא סליקה.` +
          (manual ? ` נותרו ${this.formatShekelsFromAgorot(manual)} להחזר ידני בלבד.` : '');
        if (!review || !current || savedPlan?.chargeId!==charge.id || savedPlan.parentUid!==charge.parent_uid ||
            savedPlan.remaining!==this.remainingAgorot(current)) {
          this.error.set(message+' לא ניתן לאמת את היתרה המעודכנת. יש לרענן ולבדוק שוב לפני הגבייה.');
          return;
        }
        if (review.noBalance && savedPlan.remaining===0) {
          this.successMessage.set(message+' לא נותרה יתרה לגבייה.');
          return;
        }
        const hold = checkPreview([current],[review],new Map()).get(charge.id);
        if (hold) {
          const block = describeBlock(current,parentName,hold,false);
          this.blockedReasons.update(all=>new Map(all).set(charge.id,block));
          this.error.set(message+' הגבייה עדיין חסומה. '+blockText(block));
        } else if (this.canSelectForPayment(current)) {
          this.successMessage.set(message+' בדיקת הגבייה עברה. יתרה לאישור '+this.formatShekelsFromAgorot(savedPlan.remaining));
        } else {
          this.error.set(message+' יש לבדוק את מצב החיוב והיתרה לפני גבייה.');
        }
        return;
      }
      this.successMessage.set(`החיוב של ${parentName} חושב מחדש בהצלחה.`);
    } catch (e: any) {
      console.error('[recalculateParentCharge] failed', e);
      this.error.set(e?.message ?? `חישוב החיוב של ${parentName} נכשל.`);
    } finally {
      const updated = new Set(this.recalculatingChargeIds());
      updated.delete(charge.id);
      this.recalculatingChargeIds.set(updated);
    }
  }

  // handlers מה־template
  onSelectAllChange(event: Event) {
    const input = event.target as HTMLInputElement | null;
    const checked = !!input?.checked;
    this.toggleSelectAllVisible(checked);
  }

  onRowCheckboxChange(chargeId: string, event: Event) {
    const input = event.target as HTMLInputElement | null;
    const checked = !!input?.checked;

    const charge = this.openCharges().find(c => c.id === chargeId);

    if (checked && charge && !this.canSelectForPayment(charge)) {
      input!.checked = false;
      return;
    }

    this.toggleChargeSelection(chargeId, checked);
  }

  // === זיכוי הורה ===

  async openCreditForCharge(c: ParentChargeRow) {
    if (this.creditDialogOpen || !this.canEditCredit(c)) return;

    this.creditDialogOpen = true;

    try {
      const children = await this.getChildrenForCharge(c.id);

      const ref = this.dialog.open(CreditDialogComponent, {
        width: '560px',
        maxWidth: '92vw',
        autoFocus: false,
        panelClass: 'credit-dialog-panel',
        data: {
          parentUid: c.parent_uid,
          parentName: c.parent_name ?? '',
          relatedChargeId: c.id,
          children,
        },
      });

      ref.afterClosed().subscribe(async (result) => {
        this.creditDialogOpen = false;

        if (result?.saved) {
          await this.loadCharges();

          if (this.detailsOpenFor() === c.id) {
            await this.openChargeDetails(c.id);
          }
        }
      });
    } catch (e) {
      this.creditDialogOpen = false;
      throw e;
    }
  }

  // === תצוגה ===

  private readonly money = new Intl.NumberFormat('he-IL', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  formatShekelsFromAgorot(agorot: number | null | undefined): string {
    return this.money.format(this.shekelsFromAgorot(agorot)) + ' ₪';
  }
  formatPeriod(c: ParentChargeRow): string {
    if (!c.period_start && !c.period_end) return '';

    const format = (d: string) => {
      const date = new Date(d);
      return date.toLocaleDateString('he-IL'); // dd/MM/yyyy
    };

    if (c.period_start && c.period_end) {
      return `מ־${format(c.period_start)} עד ${format(c.period_end)}`;
    }

    if (c.period_start) {
      return `מ־${format(c.period_start)}`;
    }

    if (c.period_end) {
      return `עד ${format(c.period_end)}`;
    }

    return '';
  }
  formatStatus(c: ParentChargeRow): string {
    const total = this.chargeTotalAgorot(c);
    const paid = this.paidAgorot(c);
    const credits = this.creditsAgorot(c);
    const status = this.displayStatus(c);
    if (status === 'cancelled') return 'בוטל';
    if (this.usesMonthlyPreview() && paid === 0) {
      if (status === 'draft' && total === 0 && credits === 0) return 'טיוטה בסכום אפס';
      if (status === 'paid') return credits > 0 ? 'נסגר ללא גבייה · זיכוי' : 'נסגר ללא גבייה';
    }
    if (status === 'failed') return 'נכשל';
    if (status === 'pending') return 'ממתין לחיוב';
    if (status === 'open') return 'פתוח';
    if (status === 'paid') {
      if (total === 0) return 'סגור ללא חיוב';
      if (paid > 0 && credits > 0) return 'שולם עם זיכוי';
      if (credits > 0 && paid === 0) return 'נסגר בזיכוי';
      return 'שולם';
    }

    if (status === 'partial') return 'שולם חלקית';

    return 'טיוטה';
  }
  async openChargeDetails(chargeId: string) {
    try {
      this.detailsOpenFor.set(chargeId);
      this.receipts.set([]);
      this.receiptMessage.set('');
      this.detailsLoading.set(true);
      this.detailsError.set(null);
      this.detailsItems.set([]);
      this.detailsCredits.set([]);
      const { data: newAmount, error: recalcErr } = await dbTenant().rpc(
        'recalc_charge_amount',
        { p_charge_id: chargeId }
      );

      if (recalcErr) throw recalcErr;

      if (newAmount != null) {
        const updated = this.charges().map((c: any) => {
          if (c.id !== chargeId) return c;

          const paid = c.paid_agorot ?? 0;
          const credits = c.credits_agorot ?? 0;
          const newRemaining = Math.max(Number(newAmount) - paid - credits, 0);

          return {
            ...c,
            charge_amount_agorot: Number(newAmount),
            amount_agorot: Number(newAmount),
            remaining_agorot: newRemaining,
          };
        });

        this.charges.set(updated);
      }

      const { data: items, error: e1 } = await dbTenant()
        .from('charge_details_with_office_note')
        .select(`
          id,
          row_type,
          occur_date,
          start_datetime,
          child_id,
          child_name,
          unit_price_agorot,
          quantity,
          amount_agorot,
          office_note,
          billing_source,
          is_cancelled_billable,
          related_lesson_id,
          item_type,
          item_code,
          description
        `)
        .eq('charge_id', chargeId)
        .order('occur_date', { ascending: true });

      if (e1) throw e1;

      const { data: chargeData, error: exclusionsError } = await dbTenant()
  .from('charges')
  .select('status, excluded_draft_items')
  .eq('id', chargeId)
  .single();

if (exclusionsError) throw exclusionsError;

if (this.detailsOpenFor() !== chargeId) return;

// עדכון הסטטוס האמיתי שעליו מבוססת הצגת הפח.
this.charges.update(rows =>
  rows.map(charge =>
    charge.id === chargeId
      ? { ...charge, status: chargeData.status }
      : charge
  )
);
this.reconcileSelection();
this.clampPage();

const excludedItems: any[] = Array.isArray(
  chargeData.excluded_draft_items
)
  ? chargeData.excluded_draft_items
  : [];

const removedChildIds: string[] = Array.from(
  new Set<string>(
    excludedItems
      .map(item => item.child_id as string | null)
      .filter((id): id is string => !!id)
  )
);

const childNames = new Map<string, string>();

if (removedChildIds.length) {
  const { data: children, error: childrenError } = await dbTenant()
    .from('children')
    .select('child_uuid, first_name, last_name')
    .in('child_uuid', removedChildIds);

  if (childrenError) throw childrenError;

  for (const child of children ?? []) {
    childNames.set(
      child.child_uuid,
      [child.first_name, child.last_name]
        .filter(Boolean)
        .join(' ')
    );
  }
}

const removedItems = excludedItems.map(item => ({
  ...item,
  is_removed: true,
  child_name:
    childNames.get(item.child_id) ||
    item.child_name ||
    'ללא שם ילד',
  occur_date:
    item.row_type === 'lesson'
      ? item.occur_date
      : item.item_date,
  related_lesson_id:
    item.row_type === 'lesson'
      ? item.lesson_id
      : item.related_lesson_id,
}));

const allDetailItems = [
  ...(items ?? []).map((item: any) => ({
    ...item,
    is_removed: false,
  })),
  ...removedItems,
];

      const { data: credits, error: e2 } = await dbTenant()
        .from('parent_credits')
        .select(`
      id,
    created_at,
    amount_agorot,
    reason,
    created_by,
    child_id,
    children:child_id (
      first_name,
      last_name,
      gov_id
    )
  `).eq('related_charge_id', chargeId)
        .order('created_at', { ascending: true });

      if (e2) throw e2;
      const sortedItems = allDetailItems.sort((a: any, b: any) => {
        if (a.row_type === b.row_type) {
          const dateCompare = (a.occur_date || '').localeCompare(b.occur_date || '');
          if (dateCompare !== 0) return dateCompare;

          return (a.start_datetime || '').localeCompare(b.start_datetime || '');
        }

        return a.row_type === 'lesson' ? -1 : 1;
      });

     if (this.detailsOpenFor() !== chargeId) return;
      this.detailsCredits.set(credits ?? []);
      
      this.detailsItems.set(sortedItems);
      const bill = this.activeDetailsCharge();
      if (bill && this.usesMonthlyPreview() && this.currentSchema() === monthlyBillingSchema &&
          bill.billing_month && bill.billing_month < '2026-12-01' && this.paidAgorot(bill)>0) {
        const {data,error} = await dbTenant().rpc('closing_receipts',{p_parent_uid:bill.parent_uid,p_charge_id:chargeId});
        if (this.detailsOpenFor()!==chargeId || this.currentSchema()!==monthlyBillingSchema) return;
        if (error || !Array.isArray(data)) this.receiptMessage.set('לא ניתן לטעון את תיעוד ההחזרים הבנקאיים.');
        else this.receipts.set(data);
      }
      this.detailsCredits.set(credits ?? []);
    } catch (e: any) {
      this.detailsError.set(e?.message ?? 'שגיאה בטעינת פירוט חיוב');
    } finally {
      this.detailsLoading.set(false);
    }
  }

  detailsCreditsTotalAgorot = computed(() => {
    return (this.detailsCredits() ?? []).reduce((sum, c) => sum + (c.amount_agorot ?? 0), 0);
  });



  async runbilling(runDate?: string) {
    if (this.currentSchema() === monthlyBillingSchema) return this.calculateMonthly();
    if (this.billingRunning() || this.paymentProcessing()) return;
    this.billingRunning.set(true);
    this.loading.set(true);
    this.error.set(null);
    this.successMessage.set(null);
    this.billingResult.set(null);
    try {
      const billingDate = runDate || this.billingRunDate() || israelBillingDate();
      const result = await runParentBilling(dbTenant(), billingDate, (date, parentUid, error) => {
        console.error('[ParentBilling] calculation failed', { date, parentUid, error });
      });
      await this.loadCharges();
      this.billingResult.set(result);
    } catch (e: any) {
      console.error('[ParentBilling] runbilling error', e);
      this.error.set(e?.message ?? 'שגיאה בהרצת חיוב יזום');
    } finally {
      this.billingRunning.set(false);
      this.loading.set(false);
    }
  }

  async showPreviousBillingMonth() {
    const result = this.billingResult();
    if (!result) return;
    await this.setPeriod(result.period.previousStart, result.period.previousEnd, true);
  }

  async openAdditionalChargeDialog(c: ParentChargeRow) {
    if (this.additionalChargeDialogOpen) return;

    this.additionalChargeDialogOpen = true;

    try {
      const children = await this.getChildrenForCharge(c.id);

      const ref = this.dialog.open(AdditionalChargeDialogComponent, {
        width: '560px',
        maxWidth: '92vw',
        autoFocus: false,
        data: {
          parentUid: c.parent_uid,
          parentName: c.parent_name || `${c.first_name} ${c.last_name}`.trim(),
          children,
        },
      });

      ref.afterClosed().subscribe(async (result) => {
        this.additionalChargeDialogOpen = false;

        if (!result?.saved) return;

        try {
          this.loading.set(true);
          this.error.set(null);

          const chargeId = await this.createAdditionalCharge({
            parentUid: c.parent_uid,
            amountAgorot: result.amountAgorot,
            description: result.description,
            childId: result.childId,
          });

          await this.loadCharges();

          if (this.detailsOpenFor() === c.id || this.detailsOpenFor() === chargeId) {
            await this.openChargeDetails(chargeId);
          }
        } catch (e: any) {
          this.error.set(e?.message ?? 'שגיאה ביצירת חיוב נוסף');
        } finally {
          this.loading.set(false);
        }
      });
    } catch (e) {
      this.additionalChargeDialogOpen = false;
      throw e;
    }
  }
  private async createAdditionalCharge(args: {
    parentUid: string;
    amountAgorot: number;
    description: string;
    childId: string;
  }) {
    const now = new Date();
    const isoNow = now.toISOString();
    const itemDate = isoNow.slice(0, 10);
    const billingMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    if (this.loadedSchema !== this.currentSchema()) throw new Error('החווה השתנתה');
    const sb = dbTenant();
    if (this.usesMonthlyPreview()) {
      const { data, error } = await sb.rpc('edit_parent_billing', {
        p_action: 'extra', p_parent_uid: args.parentUid, p_child_id: args.childId,
        p_amount: args.amountAgorot, p_reason: args.description,
      });
      if (error) throw error;
      return data.id as string;
    }

    let chargeId: string;

    const { data: existing, error: fetchErr } = await sb
      .from('charges')
      .select('id, amount_agorot')
      .eq('parent_uid', args.parentUid)
      .eq('billing_month', billingMonth)
      .maybeSingle();

    if (fetchErr) throw fetchErr;

    if (existing) {
      chargeId = existing.id;

      const { error: updateErr } = await sb
        .from('charges')
        .update({
          amount_agorot: Number(existing.amount_agorot || 0) + args.amountAgorot,
          updated_at: isoNow,
        })
        .eq('id', chargeId);

      if (updateErr) throw updateErr;
    } else {
      const { data: insertedCharge, error: insertChargeErr } = await sb
        .from('charges')
        .insert({
          parent_uid: args.parentUid,
          amount_agorot: args.amountAgorot,
          currency: 'ILS',
          status: 'draft',
          description: 'חיוב נוסף',
          billing_month: billingMonth,
          created_at: isoNow,
          updated_at: isoNow,
          office_note: 'חיוב נוסף שהוזן ידנית ע"י המזכירה',
        })
        .select('id')
        .single();

      if (insertChargeErr) throw insertChargeErr;

      chargeId = insertedCharge.id;
    }

    const { error: insertItemErr } = await sb
      .from('charge_items')
      .insert({
        charge_id: chargeId,
        parent_uid: args.parentUid,
        child_id: args.childId,
        item_type: 'extra',
        item_code: 'extra_manual',
        description: args.description,
        amount_agorot: args.amountAgorot,
        quantity: 1,
        unit_price_agorot: args.amountAgorot,
        item_date: itemDate,
        office_note: 'חיוב נוסף שהוזן ידנית ע"י המזכירה',
        metadata: {
          created_by: 'secretary-parent-billing',
          source: 'manual_additional_charge',
          child_id: args.childId,
        },
        created_at: isoNow,
        updated_at: isoNow,
      });

    if (insertItemErr) throw insertItemErr;

    return chargeId;
  }
  private isCardExpired(profile: any): boolean {
    if (!profile?.expiry_month || !profile?.expiry_year) return false;

    const now = new Date();

    // סוף חודש התוקף
    const expiryEnd = new Date(
      Number(profile.expiry_year),
      Number(profile.expiry_month),
      0,
      23,
      59,
      59
    );

    return expiryEnd < now;
  }
  canSelectForPayment(c: ChargeWithPaymentStatus): boolean {
    return (
      this.remainingAgorot(c) > 0 &&
      (!this.usesMonthlyPreview() || (['draft','open','partial'].includes(c.raw_status ?? '') &&
        ['draft','open','partial'].includes(c.status) && c.remaining_agorot === this.remainingAgorot(c))) &&
      c.status !== 'cancelled' && c.status !== 'paid'
    );
  }
  private async previewCollection(selected: ChargeWithPaymentStatus[], changes: Map<string,string>,
      tickets=new Map<string,OverrideTicket>()) {
    const generation = this.generation;
    const {data,error} = await dbTenant().rpc('preview_collection',{p_rows:selected.map(previewRow)});
    if (generation !== this.generation || this.currentSchema() !== monthlyBillingSchema ||
        this.selectedRows() !== selected) return null;
    if (error) throw new Error('בדיקת החיובים בשרת לא הושלמה. לא נשלחה בקשת תשלום. יש לנסות שוב או לפנות לתמיכה.');
    const holds = checkPreview(selected,data,changes,tickets);
    const blocks = new Map<string,CollectionBlock>();
    for (const c of selected) {
      const hold = holds.get(c.id);
      if (hold) {
        if (hold.problem!=='family') tickets.delete(c.id);
        blocks.set(c.id,describeBlock(c,this.chargeParentName(c),hold,this.canRecalculateParentCharge(c)));
      }
    }
    this.blockedReasons.set(blocks);
    this.checkAgain.set(blocks.size > 0);
    return selected.filter(c => !blocks.has(c.id));
  }

  async openChargeSelectedDialog() {
    await this.reviewCollection(new Map());
  }

  async requestOverride(id:string, tickets=new Map<string,OverrideTicket>(), returnToReview=false) {
    const selected=this.selectedRows();
    const row=selected.find(c=>c.id===id);
    const block=this.blockedReasons().get(id);
    if (this.busy() || !row || !block?.overrideFingerprint || !this.usesMonthlyPreview() ||
        (this.importErrors().length && !this.acceptSubset()) ||
        this.currentSchema()!==monthlyBillingSchema || block.amountAgorot!==row.remaining_agorot) return;
    const generation=this.generation;
    const active=()=>generation===this.generation && this.currentSchema()===monthlyBillingSchema &&
      selected===this.selectedRows();
    this.reviewing.set(true);
    this.error.set(null);
    try {
      this.overrideRef=this.dialog.open(CollectionOverrideDialog,{
        data:block,width:'530px',maxWidth:'96vw',maxHeight:'90vh',direction:'rtl',autoFocus:false
      });
      const result=await firstValueFrom(this.overrideRef.afterClosed());
      if (!active()) return;
      if (result?.confirmed===true && typeof result.reason==='string' && result.reason.trim()) {
        const {data,error}=await dbTenant().rpc('authorize_collection_override',{
          p_row:previewRow(row),p_fingerprint:block.overrideFingerprint,p_reason:result.reason.trim(),p_confirmed:true
        });
        if (!active()) return;
        if (error || data?.chargeId!==row.id || data.expectedRemainingAgorot!==row.remaining_agorot ||
            typeof data.overrideId!=='string' || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(data.overrideId) ||
            !(Date.parse(data.expiresAt)>Date.now())) throw new Error();
        tickets.set(id,{overrideId:data.overrideId,expiresAt:data.expiresAt,fingerprint:block.overrideFingerprint});
        returnToReview=true;
      }
    } catch {
      if (active()) this.error.set('לא ניתן לאמת את אישור החריגה של '+block.parentName+'. לא נשלח תשלום. יש לבדוק מחדש את היתרה, השיעורים וההרשאות.');
      return;
    } finally {
      this.overrideRef=undefined;
      this.reviewing.set(false);
    }
    if (returnToReview && active()) await this.reviewCollection(tickets);
  }

  private async reviewCollection(tickets:Map<string,OverrideTicket>):Promise<void> {
    const selected = this.selectedRows();
    if (this.busy() || !selected.length || (this.importErrors().length && !this.acceptSubset())) return;
    const batch = this.imported();
    if (batch) {
      const {selected: valid} = this.matchImport(batch,this.charges());
      if (selected.length !== valid.size || selected.some(c => !valid.has(c.id))) {
        this.error.set('הבחירה אינה תואמת לקובץ. יש לרענן ולבדוק שוב');
        return;
      }
    }
    const generation = this.generation;
    const preview = this.usesMonthlyPreview();
    let resolveId: string | undefined;
    let overrideChargeId: string | undefined;
    let recheck = false;
    this.reviewing.set(true);
    this.error.set(null);
    try {
      // Balances and card availability may have changed while moving through the list.
      const rows = await readBillingRows(this.payments, dbTenant(),
        { chargeIds: selected.map(c => c.id) }, profile => this.isCardExpired(profile), this.usesMonthlyPreview());
      if (generation !== this.generation || this.loadedSchema !== this.currentSchema()) return;
      const latest = new Map(rows.map(c => [c.id, c]));
      if (selected !== this.selectedRows()) return;
      const changes = new Map<string,string>();
      for (const c of selected) {
        const now = latest.get(c.id);
        if (!now || now.parent_uid !== c.parent_uid) changes.set(c.id,'פרטי החיוב או השיוך להורה השתנו');
        else if (now.status === 'paid' || !this.remainingAgorot(now)) changes.set(c.id,'לא נותרה יתרה לתשלום');
        else if (!this.canSelectForPayment(now) || now.raw_status !== c.raw_status || now.status !== c.status)
          changes.set(c.id,'מצב החיוב השתנה או שהיתרה אינה תואמת לפירוט');
        else if (this.remainingAgorot(now) !== this.remainingAgorot(c))
          changes.set(c.id,'היתרה השתנתה מאז הבחירה וכעת היא ' + this.formatShekelsFromAgorot(this.remainingAgorot(now)));
        else if (now.paymentBlockReason !== c.paymentBlockReason || now.office_note !== c.office_note)
          changes.set(c.id,'פרטי אמצעי התשלום או הערת המשרד השתנו מאז הבחירה');
      }
      if (!preview && (latest.size !== selected.length || changes.size)) {
        await this.loadCharges();
        this.error.set('פרטי חיוב השתנו מאז הבחירה. יש לבדוק את הרשימה המעודכנת לפני הגבייה.');
        return;
      }
      const ready = preview ? await this.previewCollection(selected,changes,tickets) : selected;
      if (!ready || generation !== this.generation || this.loadedSchema !== this.currentSchema()) return;
      const charges = ready.map(c => ({
        overrideUntil: tickets.get(c.id)?.expiresAt,
        chargeId: c.id, parentUid: c.parent_uid, parentName: this.chargeParentName(c),
        period: this.formatChargeMainTitle(c), officeNote: this.hasOfficeNote(c),
        amountAgorot: this.remainingAgorot(c), hasPaymentMethod: c.hasPaymentMethod,
        hasExpiredPaymentMethod: c.hasExpiredPaymentMethod,
      }));
      const ref = this.dialog.open(CollectPaymentsDialogComponent, {
        width: '820px', maxWidth: '96vw', maxHeight: '90vh', autoFocus: false,
        panelClass: 'collect-payments-dialog-panel', data: { charges, imported: !!batch, preview, blocked: preview ? this.blockedSelection() : [] },
      });
      this.reviewRef = ref;
      const result = await firstValueFrom(ref.afterClosed());
      if (generation !== this.generation || this.loadedSchema !== this.currentSchema() ||
          this.selectedRows() !== selected) return;
      if (preview && result?.resolveId) resolveId = result.resolveId;
      else if (preview && result?.overrideChargeId) overrideChargeId=result.overrideChargeId;
      else if (preview && result?.undoId && tickets.delete(result.undoId)) recheck=true;
      else if (preview && result?.recheck === true) recheck = true;
      else if (result?.confirmed === true && Array.isArray(result.rows)) {
        checkChoices(ready.map(c => ({...c,remaining_agorot:this.remainingAgorot(c)})),result.rows);
        if (preview) this.reviewedSelection = {selected,ready,tickets};
        await this.collectSelectedPayments(result.rows);
      } else if (tickets.size) {
        // Closing the review abandons every permit and restores all ordinary holds.
        await this.previewCollection(selected,changes);
      }
    } catch (e: any) {
      this.error.set(e?.message ?? 'לא ניתן לאמת את החיובים שנבחרו. נסו לרענן.');
    } finally {
      this.reviewing.set(false);
      this.reviewRef = undefined;
      this.reviewedSelection = undefined;
    }
    if (resolveId) await this.resolveBlock(resolveId);
    else if (overrideChargeId) await this.requestOverride(overrideChargeId,tickets,true);
    else if (recheck) await this.reviewCollection(tickets);
  }
  async collectSelectedPayments(rows: any[]): Promise<void> {
    // The guard is set synchronously, before the first await.
    if (this.paymentProcessing() || this.paymentReportOpen() || !rows?.length) return;
    this.paymentProcessing.set(true);
    this.paymentProgress.set({ completed: 0, total: rows.length });
    this.error.set(null);
    this.successMessage.set(null);
    const reportRows: PaymentRunReportRow[] = [];

    try {
      const schema = this.currentSchema();
      if (schema !== this.loadedSchema) throw new Error('החווה השתנתה. יש לרענן את הרשימה.');

      const generation = this.generation;
      const protectedFarm = schema === monthlyBillingSchema;
      const approved = rows.map(row => ({...row}));
      const exceptions = new Set<string>();
      let attempts: ReturnType<typeof bindAttempts> = [];
      if (protectedFarm) {
        const review = this.reviewedSelection;
        this.reviewedSelection = undefined;
        if (!review || review.selected !== this.selectedRows()) throw new Error('יש לבדוק ולאשר מחדש את הבחירה');
        const selected = review.ready;
        checkChoices(selected,approved);
        for (const c of selected) {
          const ticket=review.tickets.get(c.id);
          if (!ticket) continue;
          if (!(Date.parse(ticket.expiresAt)>Date.now())) {
            this.error.set('אישור חריגה פג. יש לבדוק ולאשר מחדש את הבחירה.');
            await this.previewCollection(review.selected,new Map());
            return;
          }
          exceptions.add(c.id);
        }
        const byId = new Map(selected.map(c => [c.id,c]));
        const requested = approved.map(row => ({
          ...(review.tickets.has(row.chargeId) ? {overrideId:review.tickets.get(row.chargeId)!.overrideId} : {}),
          chargeId: row.chargeId, parentUid: row.parentUid, expectedRemainingAgorot: row.amountAgorot,
          sourceStatus: byId.get(row.chargeId)!.raw_status!, viewStatus: byId.get(row.chargeId)!.status,
          paymentMethod: row.paymentMethod,
        }));
        const {data,error} = await dbTenant().rpc('approve_collection', {p_rows: requested});
        if (generation !== this.generation || this.currentSchema() !== schema) return;
        if (error) {
          // A race invalidates the whole approval. Refresh explanations only, never retry payment.
          this.error.set('האישור נדחה. לא נשלחה בקשת תשלום. יש לבדוק ולאשר מחדש את הבחירה.');
          if (error.code==='P2502' || error.code==='23505') {
            this.error.set('אישור החריגה פג, נוצל או אינו תואם לנתונים. לא נשלח תשלום. יש לאשר מחדש.');
          }
          if (['P2501','P2502','23505'].includes(error.code) || error.message === 'Payment pending reconciliation') {
            await this.previewCollection(review.selected,new Map());
            requestAnimationFrame(() => this.blockPanel()?.nativeElement.focus());
          }
          return;
        }
        attempts = bindAttempts(requested,data);
      }
      for (const [i,row] of approved.entries()) {
        if (generation !== this.generation || this.currentSchema() !== schema) {
          throw new Error('החווה או הרשימה השתנתה. הגבייה הופסקה. יש לבדוק פעולות שכבר נשלחו');
        }
        const proof = attempts[i];
        try {
          if (row.paymentMethod === 'credit_card') {
            const receipt = await this.tranzila.chargeSelectedChargesForParent({
              ...proof,
              tenantSchema: schema,
              parentUid: row.parentUid,
              chargeIds: [row.chargeId],
              secretaryEmail: '',
              invoiceExtraLinesByChild: this.invoiceExtraLinesByChild(),
            });
            const paid = receipt?.results?.[0];
            if (protectedFarm && (!receipt?.ok || receipt.results?.length !== 1 || !paid?.ok ||
                paid.chargeId !== row.chargeId || paid.attemptId !== proof.attemptId ||
                paid.amountAgorot !== row.amountAgorot || !paid.paymentId))
              throw new Error('אין אישור תואם לעסקה. נדרש בירור מול הספק');
          } else {
            const manual = await this.tranzila.createManualPaymentAndInvoice({
              tenantSchema: schema,
              parentUid: row.parentUid,
              ...proof,
              chargeId: row.chargeId,
              paymentMethod: row.paymentMethod,
              reference: row.reference || null,
              checkNumber: row.checkNumber || null,
              shouldCreateInvoice: row.shouldCreateInvoice === true,
              invoiceExtraLinesByChild: this.invoiceExtraLinesByChild(),
            });
            if (protectedFarm && (!manual?.ok || !manual.paymentId || manual.chargeId !== row.chargeId ||
                manual.amountAgorot !== row.amountAgorot))
              throw new Error('אין אישור תשלום תואם. יש לברר לפני ניסיון נוסף');
          }
          reportRows.push({
            chargeId: row.chargeId,
            exception: exceptions.has(row.chargeId),
            parentName: row.parentName || row.parentUid || 'הורה לא ידוע',
            amountAgorot: Number(row.amountAgorot ?? 0),
            status: 'success',
            reason: 'החיוב עבר בהצלחה',
          });
        } catch (rowError: any) {
          if (generation !== this.generation) throw new Error('החווה השתנתה. יש לבדוק תשלומים שכבר נשלחו');
          this.failedChargeIds.update(ids => new Set([...ids, row.chargeId]));
          reportRows.push({
            chargeId: row.chargeId,
            exception: exceptions.has(row.chargeId),
            parentName: row.parentName || row.parentUid || 'הורה לא ידוע',
            amountAgorot: Number(row.amountAgorot ?? 0),
            status: 'failed',
            reason: protectedFarm ? (rowError?.status === 409 && rowError.error?.error ? rowError.error.error :
              'אין אישור תואם. יש לבדוק את התשלום לפני ניסיון נוסף') : paymentFailureReason(rowError),
          });
        } finally {
          this.paymentProgress.update(progress => ({ ...progress, completed: progress.completed + 1 }));
        }
      }

      if (generation !== this.generation || this.currentSchema() !== schema) throw new Error('החווה השתנתה');
      const blocked = protectedFarm ? this.blockedSelection() : [];
      const succeededCount = reportRows.filter(row => row.status === 'success').length;
      const failedCount = reportRows.length - succeededCount;
      for (const block of blocked) {
        reportRows.push({chargeId:block.chargeId,parentName:block.parentName,amountAgorot:block.amountAgorot,
          status:'blocked',reason:blockText(block)});
      }
      // Already submitted rows must not become retry candidates, even on a failed refresh.
      if (protectedFarm) {
        const pending = new Set(blocked.map(b => b.chargeId));
        this.updateSelection(pending);
        if (this.imported() && pending.size) {
          this.imported.update(batch => batch!.filter(r => pending.has(r.chargeId)));
          this.removedFromImport.clear();
          this.importErrors.set([]);
          this.acceptSubset.set(false);
        }
      }
      await this.loadCharges(true);
      if (generation+1 !== this.generation || this.currentSchema() !== schema) return;
      if (protectedFarm && !this.error()) this.reconcileSelection();
      this.paymentReportOpen.set(true);
      const reportRef = this.dialog.open(PaymentRunReportDialogComponent, {
        width: '880px',
        maxWidth: '96vw',
        autoFocus: false,
        disableClose: true,
        data: {
          totalCount: reportRows.length,
          succeededCount,
          failedCount,
          blockedCount: blocked.length,
          protectedFarm,
          rows: reportRows,
        },
      });
      if (protectedFarm) this.reportRef = reportRef;
      const acknowledged = await firstValueFrom(reportRef.afterClosed());
      if (acknowledged === true && generation+1 === this.generation && this.currentSchema() === schema) {
        if (!protectedFarm || (!blocked.length && this.imported())) await this.exitImport();
        this.successMessage.set(
          `הגבייה הסתיימה. ${succeededCount} הצליחו, ${failedCount} נכשלו` +
          (blocked.length ? `, ${blocked.length} נשארו חסומים.` : '.')
        );
      }
    } catch (e: any) {
      console.error('[collectSelectedPayments] error:', e);
      this.error.set(e?.message ?? 'שגיאה בביצוע הגבייה או בהצגת הדוח');
    } finally {
      this.reportRef = undefined;
      this.paymentReportOpen.set(false);
      this.paymentProcessing.set(false);
    }
  }

  private buildPaymentFailedEmail(args: {
    parentName: string;
    parentUid: string;
    chargeIds: string[];
    farmName: string;
    errorMessage?: string | null;
    children?: ParentChildEmailInfo[];

  }) {
    const parentName = args.parentName || args.parentUid;
    const subject = `חיוב אשראי נכשל – ${parentName}`;
    const children = args.children ?? [];

    const childrenHtml = children.length
      ? `
    <p style="margin:14px 0 6px 0;"><b>ילדים משויכים להורה:</b></p>
    <table style="border-collapse:collapse;width:100%;max-width:520px;">
      <thead>
        <tr>
          <th style="text-align:right;border:1px solid #e5e7eb;padding:6px;background:#f9fafb;">שם הילד/ה</th>
          <th style="text-align:right;border:1px solid #e5e7eb;padding:6px;background:#f9fafb;">תעודת זהות</th>
        </tr>
      </thead>
      <tbody>
        ${children.map(child => {
        const name = `${child.first_name || ''} ${child.last_name || ''}`.trim() || '—';
        return `
            <tr>
              <td style="border:1px solid #e5e7eb;padding:6px;">${this.escapeHtml(name)}</td>
              <td style="border:1px solid #e5e7eb;padding:6px;">${this.escapeHtml(child.gov_id || '—')}</td>
            </tr>
          `;
      }).join('')}
      </tbody>
    </table>
  `
      : `<p style="margin:14px 0 6px 0;color:#6b7280;">לא נמצאו ילדים משויכים להורה.</p>`;
    const html = `
  <div style="direction:rtl;font-family:Arial,Helvetica,sans-serif;font-size:16px;color:#111827;">
    <h2 style="margin:0 0 8px 0;">${args.farmName}</h2>

    <p style="margin:0 0 12px 0;">
      חיוב אשראי עבור ההורה <b>${parentName}</b> לא עבר.
    </p>

    <p style="margin:0 0 8px 0;">
    </p>

    <p style="margin:0 0 8px 0;">
      <b>מספר חיובים שניסו לחייב:</b> ${args.chargeIds.length}
    </p>
    ${childrenHtml}

    ${args.errorMessage
        ? `<p style="margin:0 0 8px 0;color:#b42318;"><b>שגיאה:</b> ${args.errorMessage}</p>`
        : ''
      }

    <hr style="margin:18px 0;border:none;border-top:1px solid #e5e7eb;" />
    <p style="margin:0;color:#6b7280;font-size:13px;">הודעה אוטומטית ממערכת Smart Farm.</p>
  </div>
  `.trim();

    const text = `
  ${args.farmName}
  חיוב אשראי נכשל
  הורה: ${parentName}
  מספר חיובים: ${args.chargeIds.length}
  ${args.errorMessage ? `שגיאה: ${args.errorMessage}` : ''}
  `.trim();

    return { subject, html, text };
  }
  private async getSecretaryEmailsForCurrentTenant(): Promise<string[]> {
    const farm = getCurrentFarmMetaSync();
    const tenantId = farm?.id;

    if (!tenantId) return [];

    const { data: tenantUsers, error: tuError } = await dbPublic()
      .from('tenant_users')
      .select('uid')
      .eq('tenant_id', tenantId)
      .eq('role_in_tenant', 'secretary')
      .eq('is_active', true);

    if (tuError) throw tuError;

    const uids = Array.from(
      new Set((tenantUsers ?? []).map((x: any) => x.uid).filter(Boolean))
    );

    if (!uids.length) return [];

    const { data: users, error: usersError } = await dbPublic()
      .from('users')
      .select('email')
      .in('uid', uids)
      .eq('role', 'secretary');

    if (usersError) throw usersError;

    return Array.from(
      new Set(
        (users ?? [])
          .map((u: any) => String(u.email || '').trim().toLowerCase())
          .filter(Boolean)
      )
    );
  }
  private async getParentChildrenForEmail(parentUid: string): Promise<ParentChildEmailInfo[]> {
    const { data, error } = await dbTenant()
      .from('children')
      .select('first_name, last_name, gov_id')
      .eq('parent_uid', parentUid)
      .order('first_name', { ascending: true });

    if (error) throw error;

    return (data ?? []) as ParentChildEmailInfo[];
  }
  private escapeHtml(s: string): string {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
  private async getChildrenForParent(parentUid: string) {
    const { data, error } = await dbTenant()
      .from('children')
      .select('child_uuid, first_name, last_name, gov_id')
      .eq('parent_uid', parentUid)
      .order('first_name', { ascending: true });

    if (error) throw error;

    return data ?? [];
  }
  paidAgorot(c: ParentChargeRow): number {
    return c.paid_agorot ?? 0;
  }

  creditsAgorot(c: ParentChargeRow): number {
    return c.credits_agorot ?? 0;
  }

  chargeTotalAgorot(c: ParentChargeRow): number {
    return c.charge_amount_agorot ?? 0;
  }

  finalAmountAfterCreditsAgorot(c: ParentChargeRow): number {
    return Math.max(
      this.chargeTotalAgorot(c) - this.creditsAgorot(c),
      0
    );
  }

  realRemainingAgorot(c: ParentChargeRow): number {
    return Math.max(
      this.chargeTotalAgorot(c) -
      this.paidAgorot(c) -
      this.creditsAgorot(c),
      0
    );
  }
  private async getChildrenForCharge(chargeId: string) {
    const { data: detailRows, error: detailErr } = await dbTenant()
      .from('charge_details_with_office_note')
      .select('child_id')
      .eq('charge_id', chargeId)
      .not('child_id', 'is', null);

    if (detailErr) throw detailErr;

    const childIds = Array.from(
      new Set((detailRows ?? []).map((x: any) => x.child_id).filter(Boolean))
    );

    if (!childIds.length) return [];

    const { data, error } = await dbTenant()
      .from('children')
      .select('child_uuid, first_name, last_name, gov_id')
      .in('child_uuid', childIds)
      .order('first_name', { ascending: true });

    if (error) throw error;

    return data ?? [];
  }


  private getCurrentMonthStart(): string {
    return billingPeriod(israelBillingDate()).start;
  }

  private getCurrentMonthEnd(): string {
    return billingPeriod(israelBillingDate()).end;
  }

  /** האם מופעל סינון (לשורת מספר התוצאות בפאנל הסינון) */
  get filtersActive(): boolean {
    return !!(this.parentNameFilter() || this.statusFilter() || this.cardFilter() || this.methodFilter()
      || this.childFilter() || this.instructorFilter().trim() || this.creditsOnly() || this.minimumDue() !== null || this.quick());
  }

  get filteredResultCount(): number {
    return this.filteredCharges().length;
  }

  resetFilters() {
    this.parentNameFilter.set('');
    this.statusFilter.set('');
    this.cardFilter.set('');
    this.methodFilter.set('');
    this.childFilter.set('');
    this.instructorFilter.set('');
    this.creditsOnly.set(false);
    this.minimumDue.set(null);
    this.quick.set('');
    this.sortBy.set('period');
    this.pageIndex.set(0);
  }

  monthValue = computed(() => {
    if (!this.dateFrom()) return '';
    const period = billingPeriod(this.dateFrom());
    return this.dateFrom() === period.start && this.dateTo() === period.end ? period.start.slice(0, 7) : '';
  });
  datePanel = signal(false);
  rangeStart = '';
  rangeEnd = '';

  openRange() {
    this.rangeStart = this.dateFrom();
    this.rangeEnd = this.dateTo();
    this.datePanel.update(v => !v);
  }

  setMonth(month: string) {
    if (!/^\d{4}-\d\d$/.test(month)) return;
    const { start, end } = billingPeriod(month + '-01');
    return this.setPeriod(start, end);
  }

  async setPeriod(from: string, to: string, showAll = false) {
    if (this.busy() || (from && to && from > to)) return;
    const changed = from !== this.dateFrom() || to !== this.dateTo();
    if (changed && this.anySelected() &&
        !window.confirm('שינוי התקופה ינקה את הבחירה של ' + this.selectedRows().length + ' חיובים. להמשיך?')) return;
    if (changed || this.imported()) this.clearSelection();
    if (showAll) {
      this.activeTab.set('all');
      this.resetFilters();
    }
    this.datePanel.set(false);
    if (!changed) return;
    this.dateFrom.set(from);
    this.dateTo.set(to);
    this.pageIndex.set(0);
    this.successMessage.set(null);
    this.closeChargeDetails();
    await this.loadCharges();
  }

  currentMonth() { return this.setMonth(israelBillingDate().slice(0, 7)); }

  goToPage(page: number) {
    if (page < 0 || page >= this.totalPages() || this.busy()) return;
    this.pageIndex.set(page);
    const top = this.listTop()?.nativeElement;
    if (top && top.getBoundingClientRect().top < 70) top.scrollIntoView({ block: 'start' });
  }

  onPageSizeChange(size: number) {
    this.pageSize.set(Number(size));
    this.pageIndex.set(0);
  }

  onTabChange(tab: 'open' | 'all' | 'selected') {
    const previous = this.activeTab();
    if (tab === 'selected' && previous !== 'selected') {
      this.returnTab = previous;
      this.returnPage = this.pageIndex();
    }
    this.activeTab.set(tab);
    this.pageIndex.set(0);
    if (tab === 'open' && ['paid', 'closed', 'cancelled'].includes(this.statusFilter())) this.statusFilter.set('');
  }

  returnToList() {
    this.onTabChange(this.returnTab);
    this.pageIndex.set(Math.min(this.returnPage, this.totalPages() - 1));
  }

  // === UX helpers: grouping charges by billing month ===
  private getChargeMonthKey(c: ParentChargeRow): string {
    const raw =
      (c as any).billing_month ||
      c.period_start ||
      c.period_end ||
      c.created_at ||
      new Date().toISOString();

    return String(raw).slice(0, 7);
  }

  formatMonthTitle(monthKey: string): string {
    if (!monthKey) return 'ללא חודש חיוב';

    const [year, month] = monthKey.split('-').map(Number);
    if (!year || !month) return monthKey;

    const d = new Date(year, month - 1, 1);
    return d.toLocaleDateString('he-IL', {
      month: 'long',
      year: 'numeric',
    });
  }

  formatChargeMainTitle(c: ParentChargeRow): string {
    const month = this.formatMonthTitle(this.getChargeMonthKey(c));
    const desc = c.description?.trim();
    return desc ? `${desc} · ${month}` : `חיוב ${month}`;
  }

  shortPeriod(c: ParentChargeRow): string {
    if (!c.period_start && !c.period_end) return 'לא הוגדרה תקופת חיוב';

    const format = (d: string) => new Date(d).toLocaleDateString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    });

    if (c.period_start && c.period_end) return `${format(c.period_start)}–${format(c.period_end)}`;
    if (c.period_start) return `מ־${format(c.period_start)}`;
    return `עד ${format(c.period_end!)}`;
  }

  detailsGroupedByChild = computed(() => {
    const groups = new Map<string, any>();

    const upsert = (key: string, childName: string) => {
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          childName: childName || 'ללא שיוך לילד/ה',
          items: [],
          credits: [],
          itemsTotalAgorot: 0,
          creditsTotalAgorot: 0,
          finalAgorot: 0,
        });
      }

      return groups.get(key);
    };

    for (const item of this.detailsItems() ?? []) {
      const key = item.child_id || 'unknown';
      const group = upsert(key, item.child_name || 'ללא שיוך לילד/ה');

      group.items.push(item);
      if (!item.is_removed) {
      group.itemsTotalAgorot += Number(item.amount_agorot ?? 0);
    }
    }

    for (const cr of this.detailsCredits() ?? []) {
      const childName = cr.children
        ? `${cr.children.first_name || ''} ${cr.children.last_name || ''}`.trim()
        : 'ללא שיוך לילד/ה';

      const key = cr.child_id || 'unknown-credit';
      const group = upsert(key, childName);

      group.credits.push(cr);
      group.creditsTotalAgorot += Number(cr.amount_agorot ?? 0);
    }

    return Array.from(groups.values()).map(group => ({
      ...group,
      finalAgorot: Math.max(group.itemsTotalAgorot - group.creditsTotalAgorot, 0),
    }));
  });
  // chargeActionLabel(c: ChargeWithPaymentStatus): string {
  //   if (!this.canSelectForPayment(c)) return 'לא ניתן לחייב';
  //   return this.isSelected(c.id) ? 'נבחר לחיוב' : 'בחר לחיוב';
  // }


  invoiceExtraTextForChild(childId: string): string {
    return this.invoiceExtraLinesByChild()[childId] ?? '';
  }

  setInvoiceExtraTextForChild(childId: string, value: string) {
    const next = {
      ...this.invoiceExtraLinesByChild(),
      [childId]: value,
    };

    if (!value.trim()) {
      delete next[childId];
    }

    this.invoiceExtraLinesByChild.set(next);
  }
  async confirmDeleteCredit(credit: any, chargeId: string) {
    const ref = this.dialog.open(DeleteCreditConfirmDialogComponent, {
      width: '420px',
      maxWidth: '92vw',
      autoFocus: false,
      panelClass: 'delete-credit-dialog-panel',
      data: { credit },
    });

    ref.afterClosed().subscribe(async (confirmed) => {
      if (!confirmed) return;

      try {
        this.detailsLoading.set(true);
        this.error.set(null);

        if (this.loadedSchema !== this.currentSchema()) throw new Error('החווה השתנתה');
        const { error } = this.usesMonthlyPreview()
          ? await dbTenant().rpc('edit_parent_billing', {
              p_action: 'delete_credit', p_parent_uid: this.activeDetailsCharge()?.parent_uid,
              p_charge_id: chargeId, p_credit_id: credit.id,
            })
          : await dbTenant().from('parent_credits').delete().eq('id', credit.id);

        if (error) throw error;

        await this.loadCharges();
        await this.openChargeDetails(chargeId);
      } catch (e: any) {
        this.error.set(e?.message ?? 'שגיאה במחיקת הזיכוי');
      } finally {
        this.detailsLoading.set(false);
      }
    });
  }
  paymentMethodLabel(method: string | null | undefined): string {
    switch (method) {
      case 'cash':
        return 'מזומן';

      case 'credit_card':
        return 'אשראי';

      case 'bank_transfer':
        return 'העברה בנקאית';

      case 'check':
        return 'שיק';

      default:
        return 'לא ידוע';
    }
  }
}
@Component({
  selector: 'app-delete-credit-confirm-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
      <div class="simple-confirm-dialog" dir="rtl">
        <h3>מחיקת זיכוי</h3>

        <p>
          האם את בטוחה שברצונך למחוק את הזיכוי?
        </p>

        <p class="note">
          פעולה זו תמחק את הזיכוי מהחיוב ותעדכן את היתרה לתשלום.
        </p>

        <div class="dialog-actions">
          <button type="button" (click)="close(false)">לא</button>
          <button type="button" class="danger" (click)="close(true)">כן</button>
        </div>
      </div>
    `,
  styles: [`
      .simple-confirm-dialog {
        width: 100%;
        box-sizing: border-box;
        padding: 34px 42px 14px;
        text-align: center;
        direction: rtl;
        color: #3f3f3f;
        font-family: 'Heebo', system-ui, sans-serif;
      }

      h3 {
        margin: 0 0 22px;
        font-size: 23px;
        font-weight: 900;
        color: #3f3f3f;
      }

      p {
        margin: 0 0 12px;
        font-size: 18px;
        line-height: 1.55;
        font-weight: 500;
      }

      .note {
        font-size: 16px;
        color: #555;
        margin-bottom: 26px;
      }

      .dialog-actions {
        display: flex;
        justify-content: flex-start;
        gap: 10px;
        direction: ltr;
      }

      button {
        min-width: 34px;
        height: 31px;
        padding: 0 10px;
        border-radius: 9px;
        border: 2px solid #3f3f3f;
        background: #fff;
        color: #3f3f3f;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        line-height: 1;
      }

      button:hover {
        background: #f5f7ef;
      }

      button.danger {
        color: #b42318;
        border-color: #b42318;
      }
    `],
})
export class DeleteCreditConfirmDialogComponent {
  constructor(
    private ref: MatDialogRef<DeleteCreditConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) { }

  close(confirm: boolean) {
    this.ref.close(confirm);
  }

}

/** ממיר שגיאות טכניות של חברת האשראי להסבר ברור למשתמשת. */
function paymentFailureReason(error: any): string {
    const raw = String(
      error?.error?.error ||
      error?.error?.message ||
      error?.message ||
      ''
    ).trim();

    const responseCode = raw.match(/processor_response_code\s*[=:]\s*(\d{3})/i)?.[1];
    const tranzilaReasons: Record<string, string> = {
      '001': 'הכרטיס חסום. יש לבקש מההורה אמצעי תשלום אחר או לפנות לחברת האשראי.',
      '004': 'העסקה לא אושרה על ידי חברת האשראי. ניתן לפנות לחברת האשראי לבירור ולקבלת מספר אישור, או לנסות אמצעי תשלום אחר.',
      '005': 'הכרטיס זוהה ככרטיס מזויף ויש להחרימו. אין לנסות לחייב אותו שוב.',
      '006': 'פרטי האימות של הכרטיס שגויים (CVV או מספר זהות). יש לבדוק את הפרטים ולנסות שוב.',
      '007': 'אימות נתוני העסקה המאובטחת נכשל. יש לפנות לחברת האשראי או לנסות אמצעי תשלום אחר.',
      '008': 'בדיקת פרטי הכתובת של הכרטיס נכשלה. יש לבדוק את הפרטים או לפנות לחברת האשראי.',
      '009': 'החיוב נדחה עקב תקלה בתקשורת עם חברת האשראי. ניתן לנסות שוב, ואם התקלה נמשכת לפנות לחברת האשראי.',
      '010': 'התקבל אישור חלקי בלבד לעסקה. יש לפנות לחברת האשראי או לבחור אמצעי תשלום אחר.',
      '011': 'העסקה נדחתה עקב חוסר בתנאי ההטבה או הזכאות הנדרשים בכרטיס.',
      '012': 'אין למסוף אישור לסלוק כרטיס מסוג זה. יש להשתמש בכרטיס אחר או לפנות לחברת האשראי.',
      '013': 'העסקה נדחתה עקב קוד יתרה שגוי.',
      '014': 'הכרטיס אינו משויך לרשת הסליקה המתאימה. יש להשתמש באמצעי תשלום אחר.',
      '015': 'הכרטיס אינו בתוקף או שתאריך התוקף שהוזן שגוי. יש לעדכן את פרטי הכרטיס.',
      '016': 'אין לבית העסק הרשאה לבצע עסקה במטבע שנבחר.',
      '017': 'אין לבית העסק הרשאה לסוג האשראי שנבחר. יש לנסות אמצעי תשלום אחר.',
      '026': 'אימות מספר הזהות נכשל. יש לבדוק את מספר הזהות או לפנות לחברת האשראי.',
      '041': 'העסקה מחייבת בדיקת יתרה מול חברת האשראי לפני ביצוע החיוב.',
      '042': 'העסקה אינה עומדת בתנאי בדיקת היתרה הנדרשים. יש לפנות לחברת האשראי.',
      '051': 'חסרים נתונים נדרשים לביצוע העסקה. יש לבדוק את פרטי הכרטיס.',
      '052': 'חסרים נתונים נדרשים לביצוע העסקה. יש לבדוק את פרטי הכרטיס.',
      '053': 'חסרים נתונים נדרשים לביצוע העסקה. יש לבדוק את פרטי הכרטיס.',
      '055': 'חסרים נתונים נדרשים לביצוע העסקה. יש לבדוק את פרטי הכרטיס.',
      '056': 'חסרים נתונים נדרשים לביצוע העסקה. יש לבדוק את פרטי הכרטיס.',
      '057': 'חסרים נתונים נדרשים לביצוע העסקה. יש לבדוק את פרטי הכרטיס.',
    };

    if (responseCode) {
      return tranzilaReasons[responseCode] ||
        'העסקה נדחתה על ידי חברת האשראי. יש לפנות לחברת האשראי לבירור או לנסות אמצעי תשלום אחר.';
    }

    const normalized = raw.toLowerCase();
    if (normalized.includes('no active payment profiles')) {
      return 'לא נמצא להורה אמצעי תשלום פעיל. יש לעדכן כרטיס אשראי ולנסות שוב.';
    }
    if (normalized.includes('expired')) {
      return 'תוקף כרטיס האשראי פג. יש לעדכן אמצעי תשלום ולנסות שוב.';
    }
    if (normalized.includes('amount_is_zero')) {
      return 'לא קיימת יתרה לחיוב ולכן לא בוצעה עסקה.';
    }

    return 'החיוב לא עבר. יש לבדוק את אמצעי התשלום או לפנות לחברת האשראי לבירור.';
}

@Component({
  selector: 'app-payment-run-report-dialog',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="run-report" dir="rtl">
      <header>
        <div>
          <h2>דוח הרצת גבייה</h2>
          <p>{{ data.protectedFarm ? 'ההרצה הסתיימה. יש לבדוק את התוצאות לפני ניסיון נוסף.' : 'ההרצה הסתיימה. ניתן לעבור על התוצאות לפני איפוס הבחירות.' }}</p>
        </div>
      </header>

      <div class="summary" [class.with-blocks]="data.protectedFarm">
        <div class="summary-card total"><strong>{{ data.totalCount }}</strong><span>סה״כ</span></div>
        <div class="summary-card success"><strong>{{ data.succeededCount }}</strong><span>עברו</span></div>
        <div class="summary-card failed"><strong>{{ data.failedCount }}</strong><span>נכשלו</span></div>
        @if (data.protectedFarm) {
          <div class="summary-card held"><strong>{{ data.blockedCount }}</strong><span>חסומים · לא נשלחו</span></div>
        }
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>הורה</th>
              <th>סכום</th>
              <th>תוצאה</th>
              <th>סיבה / פירוט</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of data.rows">
              <td class="parent-name">{{ row.parentName }}
                @if (row.exception) { <div class="status held">אישור חריגה ידני</div> }
                @if (data.protectedFarm) {
                  <details><summary>מזהה חיוב</summary><bdi>{{ row.chargeId }}</bdi></details>
                }
              </td>
              <td>{{ formatNis(row.amountAgorot) }}</td>
              <td>
                <span class="status" [class.success]="row.status === 'success'" [class.failed]="row.status === 'failed'" [class.held]="row.status === 'blocked'">
                  {{ row.status === 'blocked' ? 'חסום' : row.status === 'success' ? 'עבר' : 'נכשל' }}
                </span>
              </td>
              <td class="reason">{{ row.reason }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <footer>
        <span>{{ !data.protectedFarm ? 'בלחיצה על אישור כל הבחירות יבוטלו.' :
          data.blockedCount ? 'חיובים חסומים שעדיין פתוחים יישארו מסומנים לטיפול.' : 'אפשר לסגור את הדוח ולחזור לרשימה.' }}</span>
        <button type="button" (click)="approve()">אישור וסגירת הדוח</button>
      </footer>
    </section>
  `,
  styles: [`
    .run-report { padding: 28px; color: #25352d; font-family: 'Heebo', system-ui, sans-serif; }
    h2 { margin: 0 0 4px; font-size: 25px; font-weight: 900; }
    header p { margin: 0; color: #66746d; }
    .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 22px 0; }
    .summary.with-blocks { grid-template-columns: repeat(auto-fit, minmax(120px,1fr)); }
    details { font-size:12px; font-weight:400; max-width:180px; overflow-wrap:anywhere; }
    summary { cursor:pointer; color:#425d50; }
    .summary-card.held,.status.held { background:#fff3d9; color:#784810; }
    .summary-card { padding: 14px; border: 1px solid #dfe5e1; border-radius: 14px; background: #f7f9f7; text-align: center; }
    .summary-card strong { display: block; font-size: 25px; }
    .summary-card span { font-size: 14px; font-weight: 700; }
    .summary-card.success { background: #edf8f0; color: #18733a; }
    .summary-card.failed { background: #fff0ef; color: #b42318; }
    .table-wrap { max-height: 48vh; overflow: auto; border: 1px solid #dfe5e1; border-radius: 12px; }
    table { width: 100%; border-collapse: collapse; min-width: 620px; }
    th, td { padding: 11px 12px; border-bottom: 1px solid #e8ece9; text-align: right; vertical-align: top; }
    th { position: sticky; top: 0; z-index: 1; background: #f3f6f4; font-size: 13px; }
    .parent-name { font-weight: 800; }
    .reason { max-width: 310px; overflow-wrap: anywhere; white-space:pre-line; }
    .status { display: inline-block; min-width: 55px; padding: 3px 9px; border-radius: 999px; text-align: center; font-weight: 800; }
    .status.success { color: #18733a; background: #dff3e5; }
    .status.failed { color: #b42318; background: #ffe2df; }
    footer { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 20px; }
    footer span { color: #66746d; font-size: 14px; }
    button { border: 0; border-radius: 10px; padding: 11px 18px; background: var(--color-primary, #284f3b); color: white; font: inherit; font-weight: 800; cursor: pointer; }
    button:hover { background: var(--color-primary-hover, #1d3f2f); }
    @media (max-width: 600px) {
      .run-report { padding: 18px; }
      .summary { gap: 7px; }
      footer { align-items: stretch; flex-direction: column; }
    }
  `],
})
export class PaymentRunReportDialogComponent {
  constructor(
    private ref: MatDialogRef<PaymentRunReportDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: {
      totalCount: number;
      succeededCount: number;
      failedCount: number;
      blockedCount: number;
      protectedFarm: boolean;
      rows: PaymentRunReportRow[];
    }
  ) {}

  formatNis(amountAgorot: number): string {
    return new Intl.NumberFormat('he-IL', {
      style: 'currency',
      currency: 'ILS',
    }).format(Number(amountAgorot ?? 0) / 100);
  }

  approve(): void {
    this.ref.close(true);
  }
}

@Component({
  standalone: true,
  imports: [CommonModule, ClosingLessonsComponent],
  template: `
    <section dir="rtl">
      <h2>בדיקת החיוב של {{ plan.parentName }}</h2>
      <div class="lines">
        <strong>{{ plan.date | date:'MM/yyyy' }} · מ־{{ money(plan.before) }} ל־{{ money(plan.after) }}</strong>
        @for (item of plan.changes; track $index) {
          <p><strong>{{ item.childName }}</strong>
            @if (item.fromDay) { הזזת שיעור מ־{{ item.fromDay | date:'dd.MM' }} ל־{{ item.day | date:'dd.MM' }} }
            @else if (item.status === 'סיום סדרה') { {{ item.day | date:'dd.MM' }} · סיום סדרה · איפוס השיעור }
            @else if (item.kind === 'lesson') { {{ item.day | date:'dd.MM' }} · הוספת שיעור }
            @else if (item.scheduleChanged) { {{ item.day | date:'dd.MM' }} · עדכון פרטי השיעור }
            @else { {{ item.day | date:'dd.MM' }} {{ item.description }} }
            @if (item.kind === 'reprice') { · מ־{{ money(item.oldPrice!) }} ל־{{ money(item.newPrice!) }} }
            @else { · {{ money(item.amount) }} }
            @if (item.slot) { <small>{{ item.slot }}</small> }
          </p>
        }
        <app-closing-lessons [rows]="plan.closing ?? []" [checked]="checked" (toggle)="toggle($event)"
          (documentBank)="ref.close({documentBank:$event})" />
        @for (h of plan.history; track h.month) {
          <h3>{{ h.month | date:'MM/yyyy' }} · {{ h.chargeId ? 'עדכון טיוטה' : 'יצירת טיוטה' }}
            מ־{{ money(h.before) }} ל־{{ money(h.after) }}</h3>
          @for (line of h.lines; track $index) {
            <p>{{ line.day | date:'dd.MM' }} {{ line.childName }} · {{ line.reason }} · מ־{{ money(line.oldPrice) }} ל־{{ money(line.newPrice) }}</p>
          }
        }
        @if (plan.issues.length) { <h3>לבירור בלבד</h3> }
        @for (issue of plan.issues; track $index) {
          <p>{{ issue.source.day | date:'dd.MM.yyyy' }} {{ issue.source.childName }} · {{ issue.reason }}</p>
        }
      </div>
      @if (plan.requiresApproval) {
        <label><input type="checkbox" [checked]="approved" [disabled]="!ready" (change)="approved = $any($event.target).checked">
          בדקתי ואני מאשרת את תיקוני העבר המפורטים כאן</label>
      }
      <footer>
        <button (click)="ref.close(false)">ביטול</button>
        <button [disabled]="!ready || (plan.requiresApproval && !approved)" (click)="ref.close(plan.closingTotal ? checked : true)">שמירה ללא סליקה</button>
      </footer>
    </section>`,
  styles: [`
    section { padding: 1.4rem; color: #203c31 }
    h2 { margin-top: 0 }
    .lines { max-height: 48vh; overflow: auto; margin-bottom: 1rem }
    .lines p { margin: 0; padding: .45rem 0; border-bottom: 1px solid #e2e9e3 }
    .lines small { display: block; color: #425f52; margin-top: .15rem }
    footer { display: flex; justify-content: end; gap: .75rem; margin-top: 1rem }
    button { background: white; border: 1px solid #bdcfc1; border-radius: .6rem; padding: .7rem; font: inherit }
    button:last-child { background: #286047; color: white }
    button:disabled { opacity: .45 }
  `],
})
export class BillingReviewDialog {
  checked = new Set<string>();
  get ready() { return verifiedClosing(this.plan,this.checked); }
  toggle(id:string) { this.checked=toggleSource(this.checked,id); this.approved=false; }
  readonly plan = inject<MonthlyPlan>(MAT_DIALOG_DATA);
  readonly ref = inject(MatDialogRef);
  approved = false;
  private readonly currency = new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' });
  money(amount: number) { return this.currency.format(amount / 100); }
}
