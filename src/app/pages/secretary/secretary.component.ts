import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';
import { TabsFrameComponent } from '../../shared/components/tabs-frame/tabs-frame.component';
import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DASHBOARD_SESSION, farmTime, loadDay, loadPending, openBalance } from './secretary-dashboard';
import { loadBacklog } from '../claims-page/claim-backlog';
import { requestTypeLabel } from '../../secretarial-requests-page/request-type-label';

type Filter = 'upcoming' | 'all' | 'missing';
type Balance = Awaited<ReturnType<typeof openBalance>>;
type Backlog = Awaited<ReturnType<typeof loadBacklog>>;

@Component({
  selector: 'app-secretary',
  imports: [PageHeaderComponent, LoadingPanelComponent, TabsFrameComponent, RouterLink],
  templateUrl: './secretary.component.html',
  styleUrl: './secretary.component.scss'
})
export class SecretaryComponent implements OnInit, OnDestroy {
  private readonly tenant = inject(DASHBOARD_SESSION);
  private unsubscribe?: () => void;
  private timer?: ReturnType<typeof setInterval>;
  private version = 0;
  private schema = '';
  private financeVersion = 0;
  private financeUpdated = 0;
  readonly financeLoading = signal(false);
  readonly features = signal(new Set<string>());
  readonly balances = signal<{ parents: Balance | null; riders: Balance | null } | undefined>(undefined);
  readonly backlog = signal<Backlog | null | undefined>(undefined);
  readonly money = new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' });
  readonly now = signal(farmTime(new Date()));
  readonly day = signal<Awaited<ReturnType<typeof loadDay>> | null>(null);
  readonly pending = signal<Awaited<ReturnType<typeof loadPending>> | null>(null);
  readonly loading = signal(false);
  readonly access = signal<'loading' | 'ready' | 'disabled' | 'error'>('loading');
  readonly filter = signal<Filter>('upcoming');
  readonly requestLabel = requestTypeLabel;
  readonly labels: Record<string, string> = {
    live: 'מתקיים עכשיו', upcoming: 'בהמשך', cancelled: 'בוטל', pending: 'ממתין לאישור',
    present: 'הגיע', absent: 'לא הגיע', missing: 'חסר סימון', unknown: 'הסתיים',
  };

  ngOnInit() {
    this.unsubscribe = this.tenant.onTenantChange(ctx => {
      this.version++;
      this.financeVersion++;
      this.financeLoading.set(false);
      this.financeUpdated = 0;
      this.features.set(new Set());
      this.balances.set(undefined);
      this.backlog.set(undefined);
      this.schema = '';
      this.day.set(null);
      this.pending.set(null);
      this.access.set('loading');
      this.filter.set('upcoming');
      this.loading.set(false);
      if (ctx) void this.refresh();
    });
    void this.refresh();
    this.timer = setInterval(() => {
      if (!document.hidden) void this.refresh(false);
    }, 60_000);
  }

  ngOnDestroy() {
    this.version++;
    this.financeVersion++;
    this.unsubscribe?.();
    clearInterval(this.timer);
  }

  private refreshFinance(date: string) {
    const version = ++this.financeVersion;
    const db = this.tenant.dbTenant();
    const features = this.features();
    this.financeUpdated = Date.now();
    const tasks: Promise<void>[] = [];
    if (features.has('billing')) {
      tasks.push(Promise.all([
        openBalance(db, 'v_parent_charges').catch(() => null),
        openBalance(db, 'rider_charges_with_rider').catch(() => null),
      ]).then(([parents, riders]) => {
        if (version === this.financeVersion) this.balances.set({ parents, riders });
      }));
    }
    if (features.has('claims')) {
      tasks.push(loadBacklog(db, date.slice(0, 7) + '-01').catch(() => null).then(result => {
        if (version === this.financeVersion) this.backlog.set(result);
      }));
    }
    this.financeLoading.set(tasks.length > 0);
    void Promise.all(tasks).then(() => {
      if (version === this.financeVersion) this.financeLoading.set(false);
    });
  }

  async refresh(manual = true) {
    if (this.loading()) return;
    const version = ++this.version;
    this.loading.set(true);
    const at = farmTime(new Date());
    if (at.date !== this.now().date) {
      this.day.set(null);
      this.filter.set('upcoming');
    }
    try {
      await this.tenant.ensureTenantContextReady();
      if (version !== this.version) return;
      const schema = this.tenant.requireTenant().schema;
      if (this.schema !== schema) {
        const { data, error } = await this.tenant.dbPublic()
          .rpc('get_enabled_features_for_schema', { p_schema_name: schema });
        if (version !== this.version) return;
        if (error) throw error;
        const enabled = new Set<string>((data ?? []).map((f: { feature_key: string }) => f.feature_key));
        this.features.set(enabled);
        if (!['therapeutic_core', 'claims', 'billing'].some(key => enabled.has(key))) {
          this.access.set('disabled');
          return;
        }
        this.schema = schema;
      }
      const db = this.tenant.dbTenant();
      if (manual || at.date !== this.now().date || Date.now() - this.financeUpdated >= 900_000) {
        this.refreshFinance(at.date);
      }
      const [day, pending] = this.features().has('therapeutic_core') ? await Promise.all([
        loadDay(db, at.date, at.time).catch(() => null),
        loadPending(db, at.date).catch(() => null),
      ]) : [null, null];
      if (version !== this.version) return;
      this.now.set(at);
      this.day.set(day);
      this.pending.set(pending);
      this.access.set('ready');
    } catch {
      if (version === this.version) this.access.set('error');
    } finally {
      if (version === this.version) this.loading.set(false);
    }
  }
}
