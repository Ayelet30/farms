import { Component, DestroyRef, inject, Injector, signal, ViewChild, ViewContainerRef } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { ActivatedRoute, Router } from '@angular/router';
import { CurrentUserService } from '../../core/auth/current-user.service';
import { getCurrentRoleInTenantSync, onTenantChange, requireTenant } from '../../services/supabaseClient.service';
import { UiDialogService } from '../../services/ui-dialog.service';
import { contextKey, DashboardDay, preferenceKey, ScheduleContext, ScheduleRole, ScheduleSession } from '../../custom-widget/schedule/schedule-state';

const pages = {
  secretary: () => import('./secretary-schedule/secretary-schedule').then(m => m.SecretaryScheduleComponent),
  instructor: () => import('./instructor-schedule/instructor-schedule').then(m => m.InstructorScheduleComponent),
  parent: () => import('./parent-schedule/parent-schedule').then(m => m.ParentScheduleComponent),
};

export function resolveContext(role: ScheduleRole, user: CurrentUserService['current'],
    uid: string | undefined, tenant: { id: string; schema: string } | undefined, activeRole: string | null) {
  if (!user || !uid || user.uid !== uid || !tenant?.schema || !tenant.id || !activeRole ||
      (user.selectedTenantId && String(user.selectedTenantId) !== String(tenant.id))) return 'unready';
  if (activeRole !== role || user.role !== role || !Object.hasOwn(pages, role)) return 'forbidden';
  return { uid, farm: String(tenant.id), schema: tenant.schema, role };
}

@Component({
  selector: 'app-schedule-host',
  styles: ':host { display: contents }',
  template: `
    @if (message()) { <p dir="rtl" role="status">{{ message() }}</p> }
    <ng-template #outlet />
  `,
})
export class ScheduleHostComponent {
  @ViewChild('outlet', { read: ViewContainerRef, static: true }) outlet!: ViewContainerRef;
  readonly message = signal('');
  private readonly auth = inject(Auth);
  private readonly users = inject(CurrentUserService);
  private readonly route = inject(ActivatedRoute);
  private readonly role: ScheduleRole = this.route.snapshot.data['scheduleRole'];
  private readonly destroy = inject(DestroyRef);
  private readonly navigation = inject(Router).getCurrentNavigation();
  private active?: string;
  private generation = 0;
  private session?: ScheduleSession;
  get assistantRange(){return this.session?.closed?undefined:this.session?.range;}
  private entry = true;

  ngOnInit() {
    this.destroy.onDestroy(onTenantChange(() => this.sync()));
    this.destroy.onDestroy(this.auth.onAuthStateChanged(() => this.sync()));
    const subscription = this.users.user$.subscribe(() => this.sync());
    this.destroy.onDestroy(() => {
      subscription.unsubscribe();
      this.generation++;
      this.session?.close();
    });
  }

  private sync() {
    let tenant;
    try { tenant = requireTenant(); } catch { /* switch in progress */ }
    const context = resolveContext(this.role, this.users.current, this.auth.currentUser?.uid,
      tenant, getCurrentRoleInTenantSync());
    void this.switchTo(context);
  }

  private async switchTo(context: ScheduleContext | 'unready' | 'forbidden') {
    const key = typeof context === 'string' ? context : contextKey(context);
    if (key === this.active) return;
    this.active = key;
    const version = ++this.generation;
    this.session?.close();
    this.session = undefined;
    this.outlet.clear();
    if (typeof context === 'string') {
      this.message.set(context === 'forbidden' ? 'אין הרשאה ללוח בתפקיד זה.' : 'ממתינים לבחירת חווה ותפקיד…');
      return;
    }

    const dashboard = this.entry ? this.dashboardDay() : undefined;
    this.entry = false;
    this.message.set('טוענים את הלוח…');
    try {
      const [page, storageKey] = await Promise.all([pages[context.role](), preferenceKey(context)]);
      if (version !== this.generation) return;
      this.session = new ScheduleSession(context, storageKey, dashboard);
      const injector = Injector.create({
        parent: this.outlet.injector,
        providers: [UiDialogService, { provide: ScheduleSession, useValue: this.session }],
      });
      const component = this.outlet.createComponent<unknown>(page, { injector });
      component.onDestroy(() => injector.destroy());
      this.message.set('');
      component.changeDetectorRef.detectChanges();
    } catch (error) {
      if (version !== this.generation) return;
      console.error('Schedule component initialization failed', error);
      this.session?.close();
      this.outlet.clear();
      this.message.set('לא ניתן לפתוח את הלוח. נסו להיכנס מחדש.');
    }
  }

  private dashboardDay(): DashboardDay | undefined {
    if (this.role === 'secretary') return this.navigation?.extras.state?.['dashboardDay'];
    const params = this.route.snapshot.queryParamMap;
    const date = params.get('day');
    return date ? { date, lessonId: params.get('lesson') ?? undefined, childId: params.get('child') ?? undefined } : undefined;
  }
}
