import { TabsFrameComponent } from '../../shared/components/tabs-frame/tabs-frame.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { FilterPanelComponent } from '../../shared/components/filter-panel/filter-panel.component';
import {
  AfterViewInit,
  Component,
  OnDestroy,
  ViewChild, ElementRef, inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { attended, claimViews, clalitStates, HmoTab, isOutstanding } from './claim-backlog';
import { FormsModule } from '@angular/forms';

import { MatIconModule } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';

import { MatButtonModule } from '@angular/material/button';
import {
  MatPaginator,
  MatPaginatorModule,
} from '@angular/material/paginator';

import { dbTenant } from '../../services/supabaseClient.service';
import { getAuth } from 'firebase/auth';
import {
  activeJob, claimKey, Correction, JobState, reportingStage, validClaimNumber,
} from '../../../../functions/src/automation/clalit-stage';
import { SupabaseTenantService } from '../../services/supabase-tenant.service';
import { UiTipDirective } from '../../shared/directives/ui-tip.directive';

type ClaimStatus =
  | 'NONE'
  | 'OPENED_NOT_SUBMITTED'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED';

type ReportFilter =
  | 'OUTSTANDING'
  | 'MANUAL'
  | 'OPENED'
  | 'NEEDS_OPENING'
  | 'ALL'
  | 'REPORTABLE'
  | 'NOT_REPORTED'
  | 'PENDING'
  | 'RUNNING'
  | 'DONE'
  | 'FAILED'
  | 'BLOCKED'
  | `NOTE:${string}`;

interface LessonClaimRow {
  id: string;

  lesson_id: string;
  occur_date: string;

  instructor_id: string | null;
  instructorName: string;

  child_id: string;
  childName: string;

  childIdNumber: string | null;
  childFirstName: string | null;
  childLastName: string | null;

  start_time: string | null;
  end_time: string | null;

  attendance_status: string;

  occurred: boolean;
  chargeable: boolean;
  exceptionStatus: string | null;
  isCancellation: boolean;
  occurrenceBillable: boolean | null;
  cancellerRole: string | null;

  automationJobId?: string | null;
  automationJobStatus?: string | null;
  automationPhase?: string | null;
  automationClaimNumber?: string | null;

  claimOpened: boolean;
  claimSubmitted: boolean;
  claimStatus: ClaimStatus;

  displayStatus: string;
  displayStatusText: string;
  canSelectClaim: boolean;
  automationError: string | null;

  reportMonth: string;
  reportMonthLabel: string;

  decisionNote?: string | null;
rejectionCode?: string | null;
invoiceReattachedAt?: string | null;

  claimId?: string | null;
  revision: string | null;
  manuallySubmittedAt?: string | null;
}

interface FiltersState {
  childText: string;
  instructorText: string;

  attendance: 'ALL' | 'present' | 'absent' | 'unknown';
  occurred: 'ALL' | 'YES' | 'NO';
  chargeable: 'ALL' | 'YES' | 'NO';
  claimStatus: 'ALL' | ClaimStatus;

  dateFrom: string;
  dateTo: string;

  reportState: ReportFilter;
  reportMonth: string;

  missingId: 'ALL' | 'YES' | 'NO';
}

@Component({
  selector: 'app-claims-page',
  standalone: true,
  imports: [UiTipDirective, TabsFrameComponent, PageHeaderComponent, FilterPanelComponent,
    CommonModule,
    FormsModule,
    MatIconModule,
    MatTableModule,
    MatCheckboxModule,
    MatSelectModule,

    MatButtonModule,
    MatPaginatorModule,
  ],
  templateUrl: './claims-page.component.html',
  styleUrls: ['./claims-page.component.scss'],
})
export class ClaimsPageComponent implements AfterViewInit, OnDestroy {
  constructor(private tenantSvc: SupabaseTenantService) {
    const target = inject(Router).getCurrentNavigation()?.extras.state?.['dashboardClaims'];
    if (target && Object.hasOwn(claimViews, target.provider) && /^\d{4}-(0[1-9]|1[0-2])$/.test(target.month)) {
      this.activeTab = target.provider;
      this.filters.reportMonth = target.month;
      this.filters.reportState = 'OUTSTANDING';
    }
  }
  

  agentDownloading = false;
agentDownloadError: string | null = null;

private readonly maccabiAgentManifestUrl =
  'https://aztgdhcvucvpvsmusfpz.supabase.co/storage/v1/object/public/agent-releases/maccabi/latest.json';

latestAgentVersion: string | null = null;
latestAgentDownloadUrl: string | null = null;
agentUpdateAvailable = false;


  activeTab: HmoTab = 'CLALIT';

  agentInstalled = false;
  sendConnectionError = '';
  private providerReady = { CLALIT: false, MACCABI: false };

  get activeAgentReady(): boolean {
    return this.activeTab === 'MEUHEDET' ? this.agentInstalled : this.providerReady[this.activeTab];
  }
  agentChecked = false;
  agentChecking = false;
  agentVersion: string | null = null;

  loading = false;
  loadError: string | null = null;
  sending = false;

  private agentCheckTimer: ReturnType<typeof setInterval> | null = null;

  lessons: LessonClaimRow[] = [];
  dataSource = new MatTableDataSource<LessonClaimRow>([]);

  selectedIds = new Set<string>();

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  filters: FiltersState = this.createDefaultFilters();

  filtersExpanded = false;
  stagesAvailable = true;
  readonly providers = ['כללית', 'מכבי', 'מאוחדת'];
  readonly columns = ['select', 'child', 'lesson', 'attendance', 'claimStatus', 'actions'];
  get busy(): boolean {
    return this.loading || this.sending || this.saving || this.clalitMaintenanceSending;
  }
  get providerName(): string {
    return this.providers[this.activeTab === 'CLALIT' ? 0 : this.activeTab === 'MACCABI' ? 1 : 2];
  }
  groupByChildId = false;

  clalitMaintenanceSending = false;

clalitMaintenanceInfo = '';
clalitMaintenanceSummary = '';

clalitMaintenanceReview: string[] = [];

private clalitRequestIds:
  Partial<
    Record<
      'scan' | 'repair_invoice',
      string
    >
  > = {};

async startClalitMaintenance(
  mode: 'scan' | 'repair_invoice',
): Promise<void> {
  if (
    this.busy ||
    this.activeTab !== 'CLALIT'
  ) {
    return;
  }

  this.clalitMaintenanceSending = true;
  this.clalitMaintenanceInfo = '';

  try {
    const user = getAuth().currentUser;

    if (!user) {
      throw new Error('יש להתחבר מחדש.');
    }

    const routingTicket = await this.localRoutingTicket('CLALIT');
    const requestId =
      this.clalitRequestIds[mode] ??=
        crypto.randomUUID();

    const response = await fetch(
      '/api/createClalitAutomationJob',
      {
        method: 'POST',

        headers: {
          'Content-Type': 'application/json',

          Authorization:
            `Bearer ${await user.getIdToken()}`,
        },

        body: JSON.stringify({
          schema:
            this.tenantSvc.requireTenant().schema,

          kind: 'clalit_rejections_v1',
          routingTicket,
          mode,
          requestId,
        }),
      },
    );

    const result = await response.json();

    if (!response.ok || !result?.ok) {
      throw new Error(
        result?.message ||
        'יצירת המשימה נכשלה',
      );
    }

    delete this.clalitRequestIds[mode];

    this.clalitMaintenanceInfo =
      mode === 'scan'
        ? 'סריקת כל דפי הדחויים נוספה לתור. הסריקה תתבצע במחשב זה בלבד. בסיום לחצי על רענון.'
        : 'סריקה ותיקון חשבוניות נוספו לתור במחשב זה בלבד. יטופלו רק דחויים שחסרה להם חשבונית מתאימה. בסיום לחצי על רענון.';
  } catch (error) {
    this.clalitMaintenanceInfo =
      error instanceof Error
        ? error.message
        : 'יצירת המשימה נכשלה';
  } finally {
    this.clalitMaintenanceSending = false;
  }
}

private async loadClalitMaintenanceSummary():
  Promise<void> {
  const { data, error } = await dbTenant()
    .from('automation_jobs')
    .select('status,result,error')
    .eq('provider', 'CLALIT')
    .contains('payload', {
      kind: 'clalit_rejections_v1',
    })
    .order('created_at', {
      ascending: false,
    })
    .order('id', {
      ascending: false,
    })
    .limit(1);

  if (error) {
    throw error;
  }

  const job = data?.[0];

  this.clalitMaintenanceReview = [];
  this.clalitMaintenanceSummary = '';

  if (!job) {
    return;
  }

  const entries = Object.values(
    (job.result as any)?.rejections ?? {},
  ) as any[];

  const confirmed = entries.filter(
    (entry) =>
      entry.repair === 'confirmed',
  ).length;

  const review = entries.filter(
    (entry) =>
      !entry.matched ||
      ['failed', 'unknown', 'sending'].includes(
        entry.repair,
      ),
  );

  this.clalitMaintenanceSummary =
    `מצב משימה: ${job.status}` +
    ` · נסרקו ${entries.length}` +
    ` · צורפו חשבוניות ואומתו ${confirmed}` +
    ` · לבדיקה ${review.length}`;

  this.clalitMaintenanceReview =
    review.map(
      (entry) =>
        `תביעה ${entry.claimNumber}: ` +
        (
          entry.repairNote ||
          entry.error ||
          'שליחה החלה ללא אישור סופי'
        ),
    );

  if (job.error) {
    this.clalitMaintenanceReview.unshift(
      job.error,
    );
  }

  const byKey = new Map(
    entries
      .filter((entry) => entry.lesson)
      .map((entry) => [
        `${entry.lesson.lesson_id}__` +
        `${entry.lesson.occur_date}__` +
        `${entry.lesson.child_id}`,

        entry,
      ]),
  );

  for (const row of this.lessons) {
    const key =
      `${row.lesson_id}__` +
      `${row.occur_date}__` +
      `${row.child_id}`;

    const item = byKey.get(key);

    if (!item || row.revision) {
      continue;
    }

    if (item.repair === 'confirmed') {
      row.invoiceReattachedAt =
        item.repairAt;
    }

    if (
      ['sending', 'unknown'].includes(
        item.repair,
      )
    ) {
      row.automationError =
        'שליחת החשבונית דורשת בדיקה בכללית לפני ניסיון נוסף';
    }
  }
}


  async ngAfterViewInit(): Promise<void> {
    await this.tenantSvc.ensureTenantContextReady?.();

    this.dataSource.paginator = this.paginator;

    void this.loadLatestAgentRelease();
    await this.reloadCurrentTab();

    this.agentCheckTimer = setInterval(() => {
      if (this.agentInstalled) void this.checkHealthAgent();
    }, 15_000);
  }

  ngOnDestroy(): void {
    if (this.agentCheckTimer) {
      clearInterval(this.agentCheckTimer);
      this.agentCheckTimer = null;
    }
  }

  private createDefaultFilters(): FiltersState {
    return {
      childText: '',
      instructorText: '',
      attendance: 'ALL',
      occurred: 'ALL',
      chargeable: 'ALL',
      claimStatus: 'ALL',
      dateFrom: '',
      dateTo: '',
      reportState: 'ALL',
      reportMonth: this.currentMonth(),
      missingId: 'ALL',
    };
  }

  async onTabChange(index: number): Promise<void> {
    if (this.busy) return;
    this.notice = '';
    this.sendConnectionError = '';
    this.failures = [];
    this.lessons = [];
    this.dataSource.data = [];
    this.paginator?.firstPage();
    const month = this.filters.reportMonth;
    this.activeTab =
      index === 0
        ? 'CLALIT'
        : index === 1
          ? 'MACCABI'
          : 'MEUHEDET';

    this.selectedIds.clear();
    this.filters = this.createDefaultFilters();
    this.filters.reportMonth = month;
    this.clalitMaintenanceInfo = '';
    this.groupByChildId = false;

    await this.reloadCurrentTab();
  }

  private healthCheck?: Promise<Partial<Record<'CLALIT' | 'MACCABI', string>> | null>;

  checkHealthAgent() {
    return this.healthCheck ??= this.readLocalAgent().finally(() => {
      this.healthCheck = undefined;
    });
  }

  private async localRoutingTicket(provider: 'CLALIT' | 'MACCABI'): Promise<string> {
    const tickets = await this.checkHealthAgent();
    if (!this.agentInstalled) {
      throw new Error('המשימה לא נשלחה. יש להפעיל את תוכנת הדיווח במחשב זה ולאפשר לאתר להתחבר אליה.');
    }
    if (!tickets) {
      throw new Error('המשימה לא נשלחה. יש לעדכן את תוכנת הדיווח במחשב זה ולנסות שוב.');
    }
    const ticket = tickets[provider];
    if (!ticket || typeof ticket !== 'string') {
      const name = provider === 'CLALIT' ? 'כללית' : 'מכבי';
      throw new Error(`המשימה לא נוספה לתור. תוכנת הדיווח פועלת, אך אין אישור לדיווח ל${name} במחשב זה. יש לבדוק את הגדרות ${name} ואת החיבור ולנסות שוב.`);
    }
    return ticket;
  }

  private async readLocalAgent(): Promise<Partial<Record<'CLALIT' | 'MACCABI', string>> | null> {
  this.agentChecking = true;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    3_000
  );

  try {
    const response = await fetch(
      'http://127.0.0.1:38473/health',
      {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      throw new Error(
        `Agent health check returned ${response.status}`
      );
    }

    const health = await response.json();

    this.agentInstalled =
      health?.ok === true &&
      health?.app === 'moach-maccabi-agent';

    this.agentVersion = this.agentInstalled
      ? health?.version ?? null
      : null;
    const tickets = this.agentInstalled ? health.routingTickets ?? null : null;
    this.providerReady = {
      CLALIT: typeof tickets?.CLALIT === 'string' && !!tickets.CLALIT,
      MACCABI: typeof tickets?.MACCABI === 'string' && !!tickets.MACCABI,
    };
    if (this.activeAgentReady) this.sendConnectionError = '';
    return tickets;

  } catch (error) {

    this.agentInstalled = false;
    this.providerReady = { CLALIT: false, MACCABI: false };
    this.agentVersion = null;
    return null;
  } finally {
    window.clearTimeout(timeoutId);
    this.agentChecked = true;
    this.agentChecking = false;
    this.updateAgentVersionState();
  }
}

  private async loadClalitAutomationStates(): Promise<void> {
    this.stagesAvailable = true;
    if (!this.lessons.length) return;
    const db = dbTenant();
    const ids = [...new Set(this.lessons.flatMap(row => row.claimId ? [row.claimId] : []))];
    const revisions = new Map<string, string | null>();
    for (let i = 0; i < Math.max(ids.length, 1); i += 100) {
      const query = db.from('lesson_claims').select('id,reporting_revision');
      const { data, error } = await (ids.length ? query.in('id', ids.slice(i, i + 100)) : query.limit(0));
      if (error?.message?.includes('reporting_revision')) {
        this.stagesAvailable = false;
        break;
      }
      if (error) throw error;
      for (const item of data ?? []) revisions.set(item.id, item.reporting_revision);
    }
    const byKey = new Map<string, string | null>();
    for (const row of this.lessons) {
      if (this.stagesAvailable && row.claimId && !revisions.has(row.claimId)) throw new Error('Missing claim');
      row.revision = revisions.get(row.claimId ?? '') ?? null;
      byKey.set(row.id, row.revision);
    }
    const states = await clalitStates(db, byKey);
    for (const row of this.lessons) this.applyStage(row, states.get(row.id));
  }

  private applyStage(row: LessonClaimRow, job?: JobState): void {
    const stage = reportingStage({
      claim_status: row.claimStatus, claim_opened: row.claimOpened, claim_submitted: row.claimSubmitted,
      clalit_claim_number: row.automationClaimNumber, manually_submitted_at: row.manuallySubmittedAt,
    }, job);
    row.automationJobId = job?.jobId;
    row.automationJobStatus = job?.status;
    row.automationPhase = job?.phase;
    row.automationClaimNumber = stage.number || null;
    row.claimOpened = stage.opened;
    row.claimSubmitted = stage.submitted;
    row.automationError = job?.note ?? null;
    const show = (status: string, label: string) => {
      row.displayStatus = status;
      row.displayStatusText = label;
    };
    if (activeJob(job)) {
      show(job?.status === 'pending' ? 'PENDING' : 'RUNNING',
        job?.status === 'pending' ? 'בתור לדיווח' : stage.opened ? 'בהגשה' : 'בפתיחה');
    } else if (row.claimStatus === 'REJECTED') {
      show('FAILED', 'נדחתה בכללית');
    } else if (stage.submitted) {
      row.automationError = null;
      show('DONE', row.claimStatus === 'APPROVED' ? 'אושרה בכללית' :
        row.manuallySubmittedAt ? 'דווחה ידנית' : 'הוגשה לכללית');
    } else if (job?.phase === 'uncertain') {
      show('UNCERTAIN', 'נדרש בירור מול כללית');
    } else if (stage.opened) {
      show('OPENED', stage.number ? 'נפתחה · נותר להגיש' : 'נפתחה · חסר מספר');
    } else if (job) {
      show('FAILED', 'הדיווח נעצר');
    } else {
      show('NOT_REPORTED', 'טרם נפתחה');
    }
    if (job?.missingInvoice && !stage.submitted && !row.automationError) {
      row.automationError = 'במשימה האחרונה לא נמצאה חשבונית מתאימה';
    }
  }

async downloadHealthAgent(): Promise<void> {
  if (this.agentDownloading) {
    return;
  }

  this.agentDownloading = true;
  this.agentDownloadError = null;

  try {
    await this.loadLatestAgentRelease();

    if (!this.latestAgentDownloadUrl) {
      throw new Error(
        'לא נמצאה גרסה זמינה להורדה.'
      );
    }

    const link = document.createElement('a');

    link.href = this.latestAgentDownloadUrl;
    link.target = '_blank';
    link.rel = 'noopener';

    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    console.error(
      'Agent download failed:',
      error
    );

    this.agentDownloadError =
      error instanceof Error
        ? error.message
        : 'לא הצלחנו להוריד את תוכנת הדיווח.';
  } finally {
    this.agentDownloading = false;
  }
}

  async reloadCurrentTab(): Promise<void> {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.loadError = null;
    const previousSelected = new Set(this.selectedIds);

    try {
      await this.loadClaimsLessons();
      this.applyFilters(false);

      const visibleIds = new Set(
        this.dataSource.data.filter(row => this.canSelect(row)).map(row => row.id)
      );

      this.selectedIds = new Set(
        Array.from(previousSelected).filter((id) => visibleIds.has(id))
      );
    } catch (error) {
      console.error('reloadCurrentTab failed:', error);

      this.loadError = String((error as any)?.message ?? '').includes('reporting_revision')
        ? 'נדרש עדכון מסד הנתונים לניהול תביעות כללית.'
        : 'לא הצלחנו לטעון את נתוני השיעורים.';
      this.lessons = [];
      this.dataSource.data = [];
      this.selectedIds.clear();
    } finally {
      this.loading = false;
    }
  }

  private async loadClaimsLessons(): Promise<void> {
  const dbc = dbTenant();

 const selectedMonth = this.filters.reportMonth;

if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(selectedMonth)) {
  throw new Error('יש לבחור חודש דיווח תקין');
}

const [year, month] = selectedMonth.split('-').map(Number);

const fromDate = `${selectedMonth}-01`;

const nextYear = month === 12 ? year + 1 : year;
const nextMonth = month === 12 ? 1 : month + 1;

const toDate =
  `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;

  const commonColumns = `
    lesson_id,
    occur_date,
    child_id,
    child_name,
    instructor_id,
    instructor_name,
    start_time,
    end_time,
    attendance_status,
    chargeable,
    claim_opened,
    claim_submitted,
    claim_status
  `;

  const maccabiColumns = `,
    child_id_number,
    child_first_name,
    child_last_name,
    display_status,
    display_status_text,
    can_select_claim,
    automation_error
  `;

  const selectedColumns =
  commonColumns +
  (
    this.activeTab === 'MACCABI'
      ? maccabiColumns
      : this.activeTab === 'CLALIT'
        ? `
          ,clalit_claim_number
          ,decision_note
          ,rejection_code
          ,invoice_reattached_at
          ,claim_id
          ,manually_submitted_at
        `
        : ',display_status,display_status_text'
  );

  const pageSize = 1000;
  const allRows: any[] = [];

  let page = 0;
  let hasMore = true;

  while (hasMore) {
    const rangeFrom = page * pageSize;
    const rangeTo = rangeFrom + pageSize - 1;

    const { data, error } = await dbc
      .from(claimViews[this.activeTab])
      .select(selectedColumns)
      .gte('occur_date', fromDate)
      .lt('occur_date', toDate)
      .order('occur_date', { ascending: false })
      .order('start_time', { ascending: true })
      .order('lesson_id', { ascending: true })
      .order('child_id', { ascending: true })
      .range(rangeFrom, rangeTo);

    if (error) {
      throw error;
    }

    const currentRows = data ?? [];

    allRows.push(...currentRows);

    hasMore = currentRows.length === pageSize;
    page++;

    if (page >= 20 && hasMore) throw new Error('Too many claims for this month');
  }

  const occurrences = new Map<string, any>();

  {
    let occurrencePage = 0;
    let moreOccurrences = true;

    while (moreOccurrences) {
      const { data, error } = await dbc
        .from('lessons_occurrences')
        .select('lesson_id, occur_date, child_id, status, is_cancellation, canceller_role, is_billable')
        .gte('occur_date', fromDate)
        .lt('occur_date', toDate)
        .order('occur_date', { ascending: true })
        .order('lesson_id', { ascending: true })
        .order('child_id', { ascending: true })
        .range(occurrencePage * pageSize, (occurrencePage + 1) * pageSize - 1);

      if (error) throw error;

      for (const item of data ?? []) {
        occurrences.set(
          `${item.lesson_id}__${item.occur_date}__${item.child_id}`,
          item
        );
      }

      moreOccurrences = (data?.length ?? 0) === pageSize;
      occurrencePage++;
      if (occurrencePage >= 20 && moreOccurrences) {
        throw new Error('Too many lesson occurrences to classify Maccabi claims safely');
      }
    }
  }

  // The Clalit view currently has no child_id_number column.
  if (this.activeTab === 'CLALIT') {
    const ids = [...new Set(allRows.map((row: any) => String(row.child_id)))];
    const idNumbers = new Map<string, string>();
    for (let offset = 0; offset < ids.length; offset += 200) {
      const { data, error } = await dbc.from('children')
        .select('child_uuid,gov_id')
        .in('child_uuid', ids.slice(offset, offset + 200));
      if (error) throw error;
      for (const child of data ?? []) {
        if (child.gov_id) {
          idNumbers.set(String(child.child_uuid), String(child.gov_id));
        }
      }
    }
    for (const row of allRows) {
      row.child_id_number = idNumbers.get(String(row.child_id)) ?? null;
    }
  }

  this.lessons = allRows.map((row: any) =>
    this.mapLessonRow(
      row,
      occurrences.get(
        `${row.lesson_id}__${row.occur_date}__${row.child_id}`
      ) ?? null
    )
  );

  if (this.activeTab === 'CLALIT') {
  await this.loadClalitAutomationStates();
  await this.loadClalitMaintenanceSummary();
}


}

async onReportMonthChange(month: string): Promise<void> {
  if (
    this.loading ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
  ) {
    return;
  }

  this.paginator?.firstPage();
  this.sendConnectionError = '';
  this.notice = '';
  this.failures = [];
  this.lessons = [];
  this.dataSource.data = [];
  this.filters.reportMonth = month;
  this.filters.dateFrom = '';
  this.filters.dateTo = '';

  this.selectedIds.clear();

  await this.reloadCurrentTab();
}

  private mapLessonRow(row: any, occurrence: any = null): LessonClaimRow {
    const lessonId = String(row.lesson_id);
    const occurDate = String(row.occur_date);

    const attendanceStatus = String(
      row.attendance_status ?? 'unknown'
    )
      .trim()
      .toLowerCase() || 'unknown';

    const occurred = attended(attendanceStatus);

    const rawChargeable = Boolean(row.chargeable);
    // Maccabi plan subsidy is independent of the farm's attendance billing flag.
    // A no-show is still reportable to Maccabi.
    const chargeable = rawChargeable &&
      (this.activeTab === 'MACCABI' || this.activeTab === 'CLALIT' || occurred);

    const reportMonth = occurDate.slice(0, 7);
    const [year, month] = reportMonth.split('-');

    const childIdNumber = row.child_id_number
      ? String(row.child_id_number)
      : null;

    const displayStatus = String(
      row.display_status ??
        (this.activeTab === 'CLALIT'
          ? row.claim_status === 'APPROVED' ? 'DONE'
            : row.claim_status === 'PENDING' ? 'PENDING'
            : row.claim_status === 'REJECTED' ? 'FAILED'
            : row.claim_submitted ? 'PENDING' : 'NOT_REPORTED'
          : row.claim_submitted ? 'DONE' : 'NOT_REPORTED')
    );

    const displayStatusText = String(
      row.display_status_text ??
        (displayStatus === 'DONE' ? 'דווח'
          : displayStatus === 'PENDING' ? 'ממתין'
          : displayStatus === 'FAILED' ? 'נכשל'
          : 'טרם דווח')
    );

    return {
      id: claimKey(row),
      revision: null,

      lesson_id: lessonId,
      occur_date: occurDate,

      instructor_id: row.instructor_id
        ? String(row.instructor_id)
        : null,

      instructorName: String(row.instructor_name ?? ''),

      child_id: String(row.child_id),
      childName: String(row.child_name ?? ''),

      childIdNumber,

      childFirstName: row.child_first_name
        ? String(row.child_first_name)
        : null,

      childLastName: row.child_last_name
        ? String(row.child_last_name)
        : null,

      start_time: row.start_time ?? null,
      end_time: row.end_time ?? null,

      attendance_status: attendanceStatus,

      occurred,
      chargeable,
      exceptionStatus: occurrence?.status ?? null,
      isCancellation: Boolean(occurrence?.is_cancellation),
      occurrenceBillable: occurrence?.is_billable ?? null,
      cancellerRole: occurrence?.canceller_role ?? null,

      decisionNote:
  row.decision_note ?? null,

rejectionCode:
  row.rejection_code ?? null,

invoiceReattachedAt:
  row.invoice_reattached_at ?? null,

automationClaimNumber:
  row.clalit_claim_number ?? null,

      claimOpened: Boolean(row.claim_opened),
      claimSubmitted: Boolean(row.claim_submitted),

      claimStatus: (row.claim_status ?? 'NONE') as ClaimStatus,

      displayStatus,
      displayStatusText,

      canSelectClaim:
        this.activeTab === 'MACCABI'
          ? Boolean(row.can_select_claim) && Boolean(childIdNumber)
          : chargeable,

      automationError: row.automation_error
        ? String(row.automation_error)
        : null,

      reportMonth,
      reportMonthLabel: `${month}/${year}`,
      claimId: row.claim_id ?? null,
      manuallySubmittedAt: row.manually_submitted_at ?? null,
    };
  }

  @ViewChild('feedback') feedback!: ElementRef<HTMLElement>;
  @ViewChild('editor') editor!: ElementRef<HTMLDialogElement>;
  saving = false;
  notice = '';
  failures: string[] = [];
  editError = '';
  action: Correction | null = null;
  drafts: { row: LessonClaimRow; number: string }[] = [];
  readonly actions: { id: Correction; title: string; hint: string }[] = [
    { id: 'manual', title: 'דווחה ידנית', hint: 'הדיווח הושלם מחוץ למערכת. התביעה תוסר מרשימת המוכנות לדיווח.' },
    { id: 'opened', title: 'כבר נפתחה · נותר להגיש', hint: 'בדיווח הבא נשתמש במספר התביעה הקיים כדי להגיש את דרישת התשלום.' },
    { id: 'reset', title: 'נדרשת פתיחה והגשה', hint: 'מספר התביעה יוסר מהרישום הפעיל. הדיווח הבא יתחיל בפתיחת תביעה חדשה.' },
  ];

  canEdit(row: LessonClaimRow): boolean {
    return this.activeTab === 'CLALIT' && this.stagesAvailable && row.claimStatus !== 'APPROVED' &&
      !['pending', 'running'].includes(row.automationJobStatus ?? '') &&
      (row.chargeable || !!row.claimId || !!row.automationJobId);
  }

  canSelect(row: LessonClaimRow): boolean {
    return this.canEdit(row) || this.isRowSelectable(row);
  }

  openEditor(rows: LessonClaimRow[]): void {
    if (this.busy || !rows.length || rows.some(row => !this.canEdit(row))) return;
    this.editError = '';
    this.action = null;
    this.drafts = rows.map(row => ({ row, number: row.automationClaimNumber ?? '' }));
    this.editor.nativeElement.showModal();
  }

  get correctionError(): string {
    if (!this.action) return '';
    if (this.action === 'opened') {
      const numbers = this.drafts.map(draft => draft.number.trim());
      if (!numbers.every(validClaimNumber)) return 'יש להזין לכל תביעה מספר בן 1 עד 20 ספרות.';
      if (new Set(numbers).size !== numbers.length) return 'לא ניתן להשתמש באותו מספר לשתי תביעות.';
    }
    return '';
  }

  async saveCorrections(): Promise<void> {
    if (this.busy || !this.action || this.correctionError || !this.drafts.length ||
        this.drafts.some(draft => !this.canEdit(draft.row))) return;
    this.saving = true;
    this.editError = '';
    this.failures = [];
    this.notice = '';
    const changes = this.drafts.map(({ row, number }) => ({
      lesson_id: row.lesson_id, occur_date: row.occur_date, child_id: row.child_id,
      claimId: row.claimId ?? null, status: row.claimStatus, revision: row.revision,
      jobId: row.automationJobId ?? null, phase: row.automationPhase ?? null,
      number: this.action === 'opened' ? number.trim() : undefined,
    }));
    try {
      const user = getAuth().currentUser;
      if (!user) throw new Error('יש להתחבר מחדש');
      const token = await user.getIdToken();
      const schema = this.tenantSvc.requireTenant().schema;
      const action = this.action;
      const saved = new Set<string>();
      for (let i = 0; i < changes.length; i += 100) {
        const batch = changes.slice(i, i + 100);
        try {
          const response = await fetch('/api/createClalitAutomationJob', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
            // No "lessons" field: older servers must reject this, never enqueue it.
            body: JSON.stringify({ schema, kind: 'correct_claims', action, changes: batch }),
          });
          const result = await response.json();
          if (!response.ok || !result.ok || !Array.isArray(result.results)) throw new Error();
          for (const entry of batch) {
            const key = claimKey(entry);
            const outcome = result.results.find((item: {key: string}) => item.key === key);
            if (outcome?.ok) saved.add(key);
            else this.addFailure(key, outcome?.message || 'לא התקבל אישור לשמירה');
          }
        } catch {
          for (const entry of batch) this.addFailure(claimKey(entry), 'לא התקבל אישור לשמירה. יש לבדוק אחרי רענון');
        }
      }
      for (const id of saved) this.selectedIds.delete(id);
      this.editor.nativeElement.close();
      this.notice = `עודכנו ${saved.size} מתוך ${changes.length} תביעות. לא נשלח דיווח לכללית.`;
      await this.reloadCurrentTab();
      this.feedback.nativeElement.focus();
    } catch {
      this.editError = 'לא ניתן לעדכן כרגע. יש לבדוק את החיבור למערכת.';
    } finally {
      this.saving = false;
    }
  }

  private addFailure(key: string, message: string): void {
    const row = this.drafts.find(draft => draft.row.id === key)?.row;
    if (row) this.failures.push(`${row.childName} · ${row.occur_date} — ${message}`);
  }

  applyFilters(resetPage = true): void {
    const notes = [...new Set(this.lessons.flatMap((row) => this.reportNotes(row)))];
    this.reportNoteOptions = notes.sort((a, b) => a.localeCompare(b, 'he'))
      .map((label) => ({ value: `NOTE:${label}`, label }));
    const filter = this.filters;
    if (filter.reportState.startsWith('NOTE:') &&
        !this.reportNoteOptions.some((option) => option.value === filter.reportState)) {
      filter.reportState = 'ALL';
    }

    const normalize = (value: string | null | undefined): string =>
      String(value ?? '')
        .trim()
        .toLowerCase();

    const childSearch = normalize(filter.childText);
    const instructorSearch = normalize(filter.instructorText);

    const filtered = this.lessons.filter((row) => {
      if (
        childSearch &&
        !normalize(row.childName).includes(childSearch) &&
        !normalize(row.childIdNumber).includes(childSearch) &&
        !normalize(row.automationClaimNumber).includes(childSearch)
      ) {
        return false;
      }

      if (
        instructorSearch &&
        !normalize(row.instructorName).includes(instructorSearch)
      ) {
        return false;
      }

      if (
        filter.attendance !== 'ALL' &&
        normalize(row.attendance_status) !== filter.attendance
      ) {
        return false;
      }

      if (filter.occurred !== 'ALL') {
        const expected = filter.occurred === 'YES';

        if (row.occurred !== expected) {
          return false;
        }
      }

      if (filter.chargeable !== 'ALL') {
        const expected = filter.chargeable === 'YES';

        if (row.chargeable !== expected) {
          return false;
        }
      }

      if (
        filter.claimStatus !== 'ALL' &&
        row.claimStatus !== filter.claimStatus
      ) {
        return false;
      }

      if (
        filter.reportMonth &&
        row.reportMonth !== filter.reportMonth
      ) {
        return false;
      }

      if (filter.missingId !== 'ALL') {
        const isMissing = !row.childIdNumber;
        const expectedMissing = filter.missingId === 'YES';

        if (isMissing !== expectedMissing) {
          return false;
        }
      }

      if (!this.matchesReportState(row, filter.reportState)) {
        return false;
      }

      if (
        filter.dateFrom &&
        row.occur_date < filter.dateFrom
      ) {
        return false;
      }

      if (
        filter.dateTo &&
        row.occur_date > filter.dateTo
      ) {
        return false;
      }

      return true;
    });

    this.dataSource.data = this.sortFilteredRows(filtered);

    const filteredIds = new Set(filtered.map((row) => row.id));

    for (const id of Array.from(this.selectedIds)) {
      if (!filteredIds.has(id)) {
        this.selectedIds.delete(id);
      }
    }

    if (resetPage) this.paginator?.firstPage();
  }

  toggleFilters(): void {
    this.filtersExpanded = !this.filtersExpanded;
  }

  toggleGroupByChildId(): void {
    if (this.activeTab !== 'MACCABI' && this.activeTab !== 'CLALIT') {
      return;
    }

    this.groupByChildId = !this.groupByChildId;
    this.applyFilters();
  }

  private sortFilteredRows(rows: LessonClaimRow[]): LessonClaimRow[] {
    if (!this.groupByChildId || (this.activeTab !== 'MACCABI' && this.activeTab !== 'CLALIT')) {
      return rows;
    }

    return [...rows].sort((a, b) => {
      // תעודת הזהות היא מפתח הקיבוץ. במקרה שהיא חסרה משתמשים
      // במזהה הילד, כדי שגם הרשומות החסרות יישארו יחד.
      const aChildKey = a.childIdNumber || a.child_id;
      const bChildKey = b.childIdNumber || b.child_id;

      const childComparison = aChildKey.localeCompare(
        bChildKey,
        'he',
        { numeric: true, sensitivity: 'base' }
      );

      if (childComparison !== 0) {
        return childComparison;
      }

      const dateComparison = b.occur_date.localeCompare(a.occur_date);

      if (dateComparison !== 0) {
        return dateComparison;
      }

      return String(a.start_time ?? '').localeCompare(
        String(b.start_time ?? '')
      );
    });
  }

  private matchesReportState(
    row: LessonClaimRow,
    reportState: ReportFilter
  ): boolean {
    switch (reportState) {
      case 'ALL':
        return true;

      case 'OUTSTANDING':
        return (this.activeTab !== 'CLALIT' || this.stagesAvailable) && isOutstanding(row);
      case 'REPORTABLE':
        return this.isRowSelectable(row);
      case 'MANUAL':
        return !!row.manuallySubmittedAt && row.displayStatus === 'DONE';
      case 'NEEDS_OPENING':
        return !row.claimOpened && this.isRowSelectable(row);
      case 'FAILED':
        return ['FAILED', 'UNCERTAIN'].includes(row.displayStatus);
      case 'BLOCKED':
        return this.isReportingBlocked(row);

      case 'PENDING':
        return ['PENDING', 'RUNNING'].includes(row.displayStatus);

      default:
        return reportState.startsWith('NOTE:')
          ? this.reportNotes(row).includes(reportState.slice(5))
          : row.displayStatus === reportState;
    }
  }

  /** האם מופעל סינון (שונה מברירת המחדל, חוץ מחודש הדיווח) — לשורת מספר התוצאות */
  get filtersActive(): boolean {
    const d = this.createDefaultFilters();
    const f = this.filters;
    return (Object.keys(d) as (keyof FiltersState)[])
      .some(k => k !== 'reportMonth' && (f[k] ?? '') !== (d[k] ?? ''));
  }

  resetFilters(): void {
  const selectedMonth = this.filters.reportMonth;

  this.filters = this.createDefaultFilters();
  this.filters.reportMonth = selectedMonth;

  this.applyFilters();
}

  setReportFilter(value: ReportFilter): void {
    this.filters.reportState =
      this.filters.reportState === value ? 'ALL' : value;

    this.applyFilters();
  }

  isRowSelectable(row: LessonClaimRow): boolean {
    if (this.activeTab === 'MEUHEDET' || (this.activeTab === 'CLALIT' && !this.stagesAvailable) ||
        ['PENDING', 'RUNNING', 'DONE', 'UNCERTAIN'].includes(row.displayStatus)) return false;
    if (this.activeTab === 'CLALIT' && (row.claimStatus === 'REJECTED' ||
        (row.claimOpened && !validClaimNumber(row.automationClaimNumber ?? '')))) return false;
    if (this.activeTab === 'MACCABI' || this.activeTab === 'CLALIT') {
      const cancelled = row.isCancellation || row.exceptionStatus === 'בוטל';
      const billableCancellation = cancelled &&
        row.occurrenceBillable === true &&
        (row.cancellerRole === 'parent' || row.cancellerRole === null);
      const absentWithoutCancellation = row.attendance_status === 'absent' && !cancelled;

      return row.chargeable &&
        (this.activeTab !== 'MACCABI' || row.canSelectClaim) &&
        Boolean(row.childIdNumber) &&
        (!cancelled || billableCancellation) &&
        (row.occurred || absentWithoutCancellation || billableCancellation) &&
        (this.activeTab !== 'CLALIT' ||
          !row.claimSubmitted &&
          row.claimStatus !== 'APPROVED' &&
          row.claimStatus !== 'PENDING');
    }
    return false;
  }

  isReportingBlocked(row: LessonClaimRow): boolean {
    return !this.isRowSelectable(row) &&
      !['DONE', 'RUNNING', 'PENDING', 'FAILED', 'UNCERTAIN'].includes(row.displayStatus);
  }

  get blockedCount(): number {
    return this.lessons.filter((row) => this.isReportingBlocked(row)).length;
  }

  private reportNotes(row: LessonClaimRow): string[] {
    const label = this.activeTab === 'MEUHEDET'
      ? this.statusLabel(row.claimStatus)
      : row.displayStatusText;
    const notes = [label, row.decisionNote, this.isReportingBlocked(row) ? this.rowBlockReason(row) : ''];
    return notes.map((note) => note?.trim() ?? '').filter(Boolean);
  }

  reportNoteOptions: { value: ReportFilter; label: string }[] = [];

  rowBlockReason(row: LessonClaimRow): string {
    if (this.activeTab === 'CLALIT' && !this.stagesAvailable) return 'צפייה בלבד';
    if (row.displayStatus === 'DONE') return 'הדיווח הושלם';
    if (['RUNNING', 'PENDING'].includes(row.displayStatus)) return 'ממתינים לסיום המשימה';
    if (row.displayStatus === 'UNCERTAIN') return 'יש לבדוק אם הדיווח נקלט לפני ניסיון נוסף';
    if (this.activeTab === 'MEUHEDET') return 'הדיווח למאוחדת אינו מחובר עדיין';
    if (row.claimStatus === 'REJECTED') return row.decisionNote || 'יש לבדוק את סיבת הדחייה';
    if (this.activeTab === 'CLALIT' && row.claimOpened && !validClaimNumber(row.automationClaimNumber ?? '')) {
      return 'יש להשלים מספר תביעה בעדכון השלב';
    }
    if (!row.chargeable) return 'השיעור אינו מחויב לקופה';
    if (!row.childIdNumber) return 'חסרה תעודת זהות לילד';
    if (row.isCancellation || row.exceptionStatus === 'בוטל') {
      if (row.cancellerRole === 'instructor') return 'השיעור בוטל על ידי המדריך';
      if (!this.isRowSelectable(row)) return 'ביטול שאינו מחויב להורה';
    }
    if (!row.occurred && row.attendance_status !== 'absent' && !this.isRowSelectable(row)) return 'חסר דיווח נוכחות';
    return this.isRowSelectable(row) ? '' : 'לא ניתן לדווח כעת';
  }

  get reportableCount(): number {
    return this.lessons.filter((row) =>
      this.isRowSelectable(row)
    ).length;
  }

  get pendingCount(): number {
    return this.lessons.filter((row) =>
      ['PENDING', 'RUNNING'].includes(row.displayStatus)
    ).length;
  }

  get doneCount(): number {
    return this.lessons.filter(
      (row) => row.displayStatus === 'DONE'
    ).length;
  }

  get failedCount(): number {
    return this.lessons.filter(row => this.matchesReportState(row, 'FAILED')).length;
  }

  get summaries(): { value: ReportFilter; title: string; count: number; icon: string }[] {
    return [
      { value: 'ALL', title: 'כל השיעורים', count: this.lessons.length, icon: 'list_alt' },
      { value: 'REPORTABLE', title: 'מוכנים לדיווח', count: this.reportableCount, icon: 'send' },
      { value: 'PENDING', title: 'בתהליך', count: this.pendingCount, icon: 'schedule' },
      { value: 'DONE', title: 'דווחו', count: this.doneCount, icon: 'check_circle_outline' },
      { value: 'FAILED', title: 'דורשים בדיקה', count: this.failedCount, icon: 'error_outline' },
      { value: 'BLOCKED', title: 'חסומים', count: this.blockedCount, icon: 'block' },
    ];
  }

  get selectedCount(): number {
    return this.selectedIds.size;
  }

  get selectedRows(): LessonClaimRow[] {
    return this.lessons.filter(row => this.selectedIds.has(row.id));
  }

  isSelected(row: LessonClaimRow): boolean {
    return this.selectedIds.has(row.id);
  }

  toggleRow(row: LessonClaimRow, checked: boolean): void {
    if (this.busy || !this.canSelect(row)) {
      return;
    }

    if (checked) {
      this.selectedIds.add(row.id);
    } else {
      this.selectedIds.delete(row.id);
    }
  }

  private currentMonth(): string {
  const now = new Date();

  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, '0')}`;
}

  getCurrentPageRows(): LessonClaimRow[] {
    const rows = this.dataSource.data ?? [];

    if (!this.paginator) {
      return rows;
    }

    const start =
      this.paginator.pageIndex * this.paginator.pageSize;

    return rows.slice(
      start,
      start + this.paginator.pageSize
    );
  }

  getSelectableRowsInPage(): LessonClaimRow[] {
    return this.getCurrentPageRows().filter((row) =>
      this.canSelect(row)
    );
  }

  isAllSelectedOnPage(): boolean {
    const rows = this.getSelectableRowsInPage();

    return (
      rows.length > 0 &&
      rows.every((row) => this.selectedIds.has(row.id))
    );
  }

  isSomeSelectedOnPage(): boolean {
    const rows = this.getSelectableRowsInPage();

    if (!rows.length) {
      return false;
    }

    const someSelected = rows.some((row) =>
      this.selectedIds.has(row.id)
    );

    return someSelected && !this.isAllSelectedOnPage();
  }

  masterToggle(checked: boolean): void {
    const rows = this.getSelectableRowsInPage();

    for (const row of rows) {
      if (checked) {
        this.selectedIds.add(row.id);
      } else {
        this.selectedIds.delete(row.id);
      }
    }
  }

  selectAllFiltered(readyOnly = false): void {
    this.selectedIds = new Set(this.dataSource.data
      .filter(row => readyOnly ? this.isRowSelectable(row) : this.canSelect(row))
      .map(row => row.id));
  }

  clearSelection(): void {
    this.selectedIds.clear();
  }

  get selectedReadyCount(): number {
    return this.selectedRows.filter(row => this.isRowSelectable(row)).length;
  }

  // Always check localhost at send time, even if a previous check succeeded.
  get canSendSelection(): boolean {
    return this.selectedCount > 0 && !this.busy &&
      (this.activeTab !== 'CLALIT' || this.selectedCount <= 100) &&
      this.selectedReadyCount === this.selectedCount;
  }

  async reportSelectedToFundingSource(): Promise<void> {
    if (!this.canSendSelection ||
      !window.confirm(`להוסיף את השיעורים שנבחרו (${this.selectedCount}) לתור הדיווח של ${this.providerName}?\nהדיווח יתבצע רק במחשב זה. יש להשאיר את תוכנת הדיווח פעילה עד לסיום.`)) return;

    this.sending = true;
    this.sendConnectionError = '';
    this.notice = '';

    try {
      const provider = this.activeTab;
      if (provider !== 'CLALIT' && provider !== 'MACCABI') return;
      let routingTicket: string;
      try {
        routingTicket = await this.localRoutingTicket(provider);
      } catch (error) {
        this.sendConnectionError = error instanceof Error ? error.message : 'בדיקת החיבור המקומי נכשלה.';
        return;
      }
      if (this.activeTab !== provider) return;
      if (provider === 'CLALIT') {
        await this.reportToClalitAutomation(routingTicket);
        return;
      }

      if (this.activeTab === 'MACCABI') {
        await this.reportToMaccabiAutomation(routingTicket);
        return;
      }

    } catch {
      this.notice = 'לא התקבל אישור לשליחה. יש לרענן ולבדוק את מצב המשימה.';

    } finally {
      this.sending = false;
    }
  }

  private async onReportQueued(jobId: string): Promise<void> {
    this.selectedIds.clear();
    this.failures = [];
    this.notice = `הדרישות נוספו לתור הדיווח של ${this.providerName} במחשב זה בלבד. אפשר לעקוב אחר הביצוע בטבלה. מספר משימה: ${jobId}`;
    await this.reloadCurrentTab();
    this.feedback.nativeElement.focus();
  }

  private async reportToClalitAutomation(routingTicket: string): Promise<void> {
    const selected = this.selectedRows.filter((row) => this.isRowSelectable(row));
    if (!selected.length) {
      alert('לא נבחרו שיעורים שניתן לדווח לכללית.');
      return;
    }

    const user = getAuth().currentUser;
    if (!user) {
      alert('יש להתחבר מחדש לפני יצירת משימת הדיווח.');
      return;
    }

    try {
      const response = await fetch('/api/createClalitAutomationJob', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${await user.getIdToken()}`,
        },
        body: JSON.stringify({
          schema: this.tenantSvc.requireTenant().schema,
          routingTicket,
          lessons: selected.map((row) => ({
            lesson_id: row.lesson_id,
            occur_date: row.occur_date,
            child_id: row.child_id,
            expectedRevision: row.revision,
            expectedNumber: row.automationClaimNumber ?? null,
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok || !result?.ok) {
        throw new Error(result?.message || `שגיאת שרת ${response.status}`);
      }
      await this.onReportQueued(result.jobId);
    } catch (error) {
      console.error('createClalitAutomationJob failed:', error);
      alert(error instanceof Error ? error.message : 'לא הצלחנו ליצור משימת כללית.');
    }
  }

  private async maccabiToken() {
    const user = getAuth().currentUser;
    if (!user) throw new Error('יש להתחבר מחדש');
    return user.getIdToken();
  }

  private async reportToMaccabiAutomation(routingTicket: string): Promise<void> {
    const tenant = this.tenantSvc.requireTenant();

    const selectedRows = this.selectedRows.filter((row) =>
      this.isRowSelectable(row)
    );

    if (!selectedRows.length) {
      alert('לא נבחרו שיעורים שניתן לדווח.');
      return;
    }

    const grouped = new Map<string, any>();

    for (const row of selectedRows) {
      const reportMonth = row.occur_date.slice(0, 7);
      const key = `${reportMonth}__${row.childIdNumber}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          reportMonth,
          child_id: row.child_id,
          child_name: row.childName,
          child_id_number: row.childIdNumber,
          child_first_name: row.childFirstName,
          child_last_name: row.childLastName,
          lessons: [],
        });
      }

      grouped.get(key).lessons.push({
        lesson_id: row.lesson_id,
        occur_date: row.occur_date,
        start_time: row.start_time,
        end_time: row.end_time,
        instructor_id: row.instructor_id,
        instructor_name: row.instructorName,
        attendance_status: row.attendance_status,
        chargeable: row.chargeable,
      });
    }

    const response = await fetch(
      '/api/createMaccabiAutomationJob',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + await this.maccabiToken(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          schema: tenant.schema,
          routingTicket,
          groups: Array.from(grouped.values()),
        }),
      }
    );

    const result = await response.json();

    if (!response.ok || !result?.ok) {
      console.error(
        'createMaccabiAutomationJob failed:',
        result
      );

      alert(
        result?.message ??
          'שגיאה ביצירת משימת הדיווח למכבי.'
      );

      return;
    }

    await this.onReportQueued(result.jobId);
  }


  canDeleteClaimRow(row: LessonClaimRow): boolean {
    return (
      this.activeTab === 'CLALIT' &&
      !!row.claimId && !row.revision && this.canEdit(row) && row.claimOpened &&
      (
        row.claimStatus === 'OPENED_NOT_SUBMITTED' ||
        row.claimStatus === 'REJECTED'
      )
    );
  }

  async deleteClaimRow(
    row: LessonClaimRow
  ): Promise<void> {
    if (this.busy || !this.canDeleteClaimRow(row)) {
      return;
    }

    const confirmed = window.confirm(
      `למחוק את התביעה של ${row.childName} מתאריך ${row.occur_date}?`
    );

    if (!confirmed) {
      return;
    }

    this.saving = true;
    try {
    const dbc = dbTenant();

    const { error } = await dbc.rpc(
      'delete_lesson_claim_clalit',
      {
        p_lesson_id: row.lesson_id,
        p_occur_date: row.occur_date,
      }
    );

    if (error) {
      console.error(
        'delete_lesson_claim_clalit failed:',
        row,
        error
      );

      alert('מחיקת התביעה נכשלה.');
      return;
    }

    this.selectedIds.delete(row.id);
    await this.reloadCurrentTab();
    } finally { this.saving = false; }
  }

  statusLabel(status: ClaimStatus): string {
    switch (status) {
      case 'NONE':
        return 'ללא תביעה';

      case 'OPENED_NOT_SUBMITTED':
        return 'נפתחה ולא הוגשה';

      case 'PENDING':
        return 'הוגשה וממתינה';

      case 'APPROVED':
        return 'אושרה';

      case 'REJECTED':
        return 'נדחתה';
    }
  }

  private compareVersions(
  installed: string,
  latest: string
): number {
  const installedParts = installed
    .split('.')
    .map((value) => Number(value) || 0);

  const latestParts = latest
    .split('.')
    .map((value) => Number(value) || 0);

  const length = Math.max(
    installedParts.length,
    latestParts.length
  );

  for (let index = 0; index < length; index += 1) {
    const installedValue =
      installedParts[index] ?? 0;

    const latestValue =
      latestParts[index] ?? 0;

    if (installedValue < latestValue) {
      return -1;
    }

    if (installedValue > latestValue) {
      return 1;
    }
  }

  return 0;
}

private updateAgentVersionState(): void {
  this.agentUpdateAvailable =
    Boolean(
      this.agentInstalled &&
      this.agentVersion &&
      this.latestAgentVersion &&
      this.compareVersions(
        this.agentVersion,
        this.latestAgentVersion
      ) < 0
    );
}

async loadLatestAgentRelease(): Promise<void> {
  try {
    const response = await fetch(
      `${this.maccabiAgentManifestUrl}?t=${Date.now()}`,
      {
        cache: 'no-store',
      }
    );

    if (!response.ok) {
      throw new Error(
        `Manifest request failed: ${response.status}`
      );
    }

    const manifest = await response.json();

    this.latestAgentVersion =
      String(manifest?.version ?? '').trim() || null;

    this.latestAgentDownloadUrl =
      String(
        manifest?.downloadUrl ?? ''
      ).trim() || null;

    this.updateAgentVersionState();
  } catch (error) {
    console.error(
      'Could not load latest Agent release:',
      error
    );

    this.latestAgentVersion = null;
    this.latestAgentDownloadUrl = null;
    this.agentUpdateAvailable = false;
  }
}

}
