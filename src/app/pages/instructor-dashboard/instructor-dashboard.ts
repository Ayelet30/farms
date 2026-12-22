import { Component, inject, OnDestroy, OnInit, signal, WritableSignal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CurrentUserService } from '../../core/auth/current-user.service';
import { PayrollApiService } from '../../services/payroll-api.service';
import { requestTypeLabel } from '../../secretarial-requests-page/request-type-label';
import { DASHBOARD_SESSION, farmTime } from '../secretary/secretary-dashboard';
import { instructorNoteRequired } from '../../services/farm-settings.service';
import { loadAgenda, loadTasks, loadEndings, loadRequests, payrollBreakdown } from './dashboard-data';

function panel<T extends (...args:any[]) => unknown>() {
  return signal<Awaited<ReturnType<T>> | null | undefined>(undefined);
}

@Component({
  selector:'app-instructor-dashboard',
  imports:[NgTemplateOutlet, RouterLink, DatePipe, FormsModule],
  templateUrl:'./instructor-dashboard.html',
  styleUrl:'./instructor-dashboard.scss',
})
export class InstructorDashboard implements OnInit, OnDestroy {
  private readonly session = inject(DASHBOARD_SESSION);
  private readonly user = inject(CurrentUserService);
  private readonly payroll = inject(PayrollApiService);
  private unsubscribe?: () => void;
  private generation = 0;
  private timer?: ReturnType<typeof setInterval>;
  private owner?: {uid:string; instructor:string; farm:string};
  readonly now = signal(farmTime(new Date()));
  readonly name = signal('');
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly agenda = panel<typeof loadAgenda>();
  readonly tasks = panel<typeof loadTasks>();
  readonly history = signal<'loading'|'ready'|'error'>('loading');
  private olderTasks?: { date:string; requireNote:boolean; rows:Awaited<ReturnType<typeof loadTasks>> };
  readonly endings = panel<typeof loadEndings>();
  readonly requests = panel<typeof loadRequests>();
  readonly pay = panel<typeof payrollBreakdown>();
  readonly requestLabel = requestTypeLabel;
  readonly statuses:Record<string,string> = {
    APPROVED:'אושר', REJECTED:'נדחה', REJECTED_BY_SYSTEM:'נדחה אוטומטית',
    PENDING:'ממתין לטיפול', CANCELLED_BY_REQUESTER:'בוטל', CANCELLED:'בוטל', CANCELED:'בוטל',
  };
  get ready() { return !!this.owner; }
  taskLimit = 5;
  endLimit = 5;
  message = '';
  sending = false;
  feedback = '';

  ngOnInit() {
    this.unsubscribe = this.session.onTenantChange(ctx => {
      if (ctx && this.owner?.farm === String(ctx.id)) return;
      this.generation++;
      this.owner = undefined;
      this.olderTasks = undefined;
      this.name.set('');
      this.loading.set(false);
      this.message = this.feedback = '';
      this.sending = false;
      for (const state of [this.tasks,this.agenda,this.endings,this.pay,this.requests]) state.set(undefined);
      if (ctx) void this.refresh();
    });
    void this.refresh();
    this.timer = setInterval(() => { if (!document.hidden) void this.refresh(false); }, 300000);
  }

  ngOnDestroy() {
    this.generation++;
    this.unsubscribe?.();
    clearInterval(this.timer);
  }

  async refresh(manual = true) {
    if (this.loading() || this.sending) return;
    const version = ++this.generation;
    this.loading.set(true);
    this.error.set(false);
    const at = farmTime(new Date());
    try {
      await this.session.ensureTenantContextReady();
      if (version !== this.generation) return;
      const me = await this.user.loadUserDetails();
      if (version !== this.generation) return;
      const farm = String(this.session.requireTenant().id);
      if (!me?.uid || !me.id_number || me.role_in_tenant !== 'instructor' || String(me.farm_id) !== farm) {
        throw new Error('Instructor session unavailable');
      }
      const instructor = String(me.id_number).trim();
      this.owner = {uid:me.uid, instructor, farm};
      this.name.set(me.first_name ?? '');
      this.now.set(at);
      const db = this.session.dbTenant();
      const update = async <T>(state: WritableSignal<T | null | undefined>, result: Promise<T>) => {
        const value = await result.catch(() => null);
        if (version === this.generation) state.set(value);
      };
      await Promise.all([
        update(this.agenda, loadAgenda(db,instructor,at)),
        this.refreshTasks(version,instructor,at,manual),
        update(this.endings, loadEndings(db,instructor,at)),
        this.refreshRequests(version,me.uid),
        update(this.pay, this.payroll.call('ownMonth',{month:at.date.slice(0,7)+'-01'})
          .then(data => payrollBreakdown(data,at))),
      ]);
    } catch {
      if (version === this.generation) this.error.set(true);
    } finally {
      if (version === this.generation) this.loading.set(false);
    }
  }

  private async refreshTasks(version:number, instructor:string, at:ReturnType<typeof farmTime>, manual:boolean) {
    const db = this.session.dbTenant();
    const requireNote = await instructorNoteRequired(db);
    if (version !== this.generation) return;
    const recent = await loadTasks(db,instructor,at,true,requireNote).catch(() => null);
    if (version !== this.generation) return;
    if (!recent) {
      this.tasks.set(null);
      return;
    }
    if (manual || this.olderTasks?.date !== at.date || this.olderTasks.requireNote !== requireNote) {
      this.tasks.set(recent);
      this.history.set('loading');
      const rows = await loadTasks(db,instructor,at,false,requireNote).catch(() => null);
      if (version !== this.generation) return;
      if (!rows) {
        this.olderTasks = undefined;
        this.history.set('error');
        return;
      }
      this.olderTasks = {date:at.date,requireNote,rows};
    }
    this.tasks.set([...recent,...this.olderTasks.rows]);
    this.history.set('ready');
  }

  private requestVersion = 0;
  private async refreshRequests(version:number, uid:string) {
    const token = ++this.requestVersion;
    const result = await loadRequests(this.session.dbTenant(),uid).catch(() => null);
    if (token === this.requestVersion && version === this.generation) this.requests.set(result);
  }

  async send() {
    const note = this.message.trim();
    const owner = this.owner;
    if (!note || this.sending || !owner) return;
    this.sending = true;
    this.feedback = '';
    try {
      const me = this.user.current;
      if (String(this.session.requireTenant().id) !== owner.farm || me?.uid !== owner.uid || me.role !== 'instructor') {
        throw new Error('Session changed');
      }
      const db = this.session.dbTenant();
      const {error} = await db.from('secretarial_requests').insert({
        request_type:'OTHER_REQUEST', status:'PENDING', requested_by_uid:owner.uid,
        requested_by_role:'instructor', instructor_id:owner.instructor,
        payload:{note,summary:'הודעה למשרד · ' + note.slice(0,80)},
      });
      if (error) throw error;
      if (owner !== this.owner) return;
      this.message = '';
      this.feedback = 'ההודעה נשלחה. אפשר לעקוב אחריה בבקשות ואישורים.';
      await this.refreshRequests(this.generation, owner.uid);
    } catch {
      if (owner === this.owner) this.feedback = 'השליחה לא אושרה. בדקו בבקשות לפני ניסיון נוסף.';
    } finally {
      if (owner === this.owner) this.sending = false;
    }
  }
}
