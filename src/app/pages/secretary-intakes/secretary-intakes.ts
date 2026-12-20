import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { FilterPanelComponent } from '../../shared/components/filter-panel/filter-panel.component';
import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { dbTenant, ensureTenantContextReady, getSupabaseClient, requireTenant } from '../../services/supabaseClient.service';
import { MailService } from '../../services/mail.service';
import { IntakeFormEditor } from './intake-form-editor';
import { SecretaryResponseEditor } from './secretary-response-editor';

interface MailTarget {id: string; uid: string; schema: string; child: string; previous?: boolean; name: string}

interface Intake {
  scan?: {created_at: string; file_url: string | null; bucket: string | null; file_path: string | null};
  openingScan?: boolean;
  scanError?: string;
  childId: string;
  canRequest: boolean;
  name: string;
  active: boolean;
  childStatus: string;
  id: string | null;
  date: string | null;
  status: string | null;
  parent: string | null;
  instructor: string | null;
  assigned: string | null;
  teacher: string;
}

@Component({
  standalone: true,
  imports: [PageHeaderComponent, FilterPanelComponent, LoadingPanelComponent, CommonModule, FormsModule, IntakeFormEditor, SecretaryResponseEditor],
  templateUrl: './secretary-intakes.html',
  styleUrls: ['./secretary-intakes.scss']
})
export class SecretaryIntakesComponent implements OnInit {
  private mail = inject(MailService);
  focusChild = inject(ActivatedRoute).snapshot.queryParamMap.get('childId');
  failedMails = new Map<string, MailTarget>();
  mailing = false;
  rows: Intake[] = [];
  teachers: {uid: string; name: string}[] = [];
  answers: {section: string; label: string; answer: string | null}[] = [];
  selected?: Intake;
  query = '';
  filter = '';
  childFilter = '';
  readonly childStatuses: Record<string, {group: string; label: string} | undefined> = {
    Active: {group: 'active', label: 'פעיל'},
    Deleted: {group: 'inactive', label: 'לא פעיל'},
    'Pending Addition Approval': {group: 'pending', label: 'ממתין לאישור הוספה'},
    'Pending Deletion Approval': {group: 'pending', label: 'ממתין לאישור הסרה'}
  };
  uid = '';
  loading = false;
  failed = false;
  saving = false;
  fetching = false;
  error = '';
  notice = '';
  private request = 0;

  ngOnInit() { void this.load(); }

  needsAssignment(r: Intake) {
    return r.status === 'WAITING_INSTRUCTOR' && r.parent === 'SUBMITTED' &&
      r.instructor !== 'SUBMITTED' && !r.assigned;
  }

  get pending() { return this.rows.filter(r => this.needsAssignment(r)).length; }

  reopenSection(r: Intake) {
    if (!r.id || r.scan) return null;
    if (this.needsAssignment(r) && !r.instructor) return 'PARENT';
    if (r.status === 'COMPLETED' && r.assigned && r.instructor === 'SUBMITTED') return 'INSTRUCTOR';
    return null;
  }

  async reopen(dialog: HTMLDialogElement) {
    const row = this.selected;
    if (!row || this.saving || this.mailing) return;
    const section = this.reopenSection(row);
    if (!section) return;
    this.error = '';
    this.saving = true;
    try {
      const {error} = await dbTenant().rpc('reopen_intake',{p_intake:row.id,p_section:section});
      if (error) {
        if (error.message === 'INSTRUCTOR_INACTIVE') {
          this.error = 'המדריך שהגיש את האינטק אינו פעיל.';
        } else if (error.message === 'GOALS_CHANGED') {
          this.error = 'מטרות הטיפול השתנו מאז ההגשה. יש לבדוק אותן לפני פתיחת האינטק.';
        } else if (error.message === 'INTAKE_UNAVAILABLE') {
          this.error = 'לא ניתן לפתוח את השאלון במצבו הנוכחי. יש לרענן ולבדוק את השיוך.';
        } else throw error;
        return;
      }
      dialog.close();
      this.notice = 'האינטק של ' + row.name + ' נפתח מחדש לעריכה ' +
        (section === 'PARENT' ? 'להורה.' : 'למדריך ' + row.teacher + '.');
      if (this.filter) this.filter = section === 'PARENT' ? 'WAITING_PARENT' : 'IN_PROGRESS';
      await this.load();
    } catch {
      this.error = 'לא התקבל אישור לפתיחה מחדש. יש לרענן את הרשימה.';
    } finally {
      this.saving = false;
    }
  }

  get visible() {
    const query = this.query.trim();
    return this.rows.filter(r => {
      if (this.focusChild && r.childId !== this.focusChild) return false;
      if (this.childFilter && this.childStatuses[r.childStatus]?.group !== this.childFilter) return false;
      if (!r.name.includes(query) && !r.teacher.includes(query)) return false;
      switch (this.filter) {
        case 'missing': return !r.id && !r.scan;
        case 'scan': return !!r.scan;
        case 'assign': return this.needsAssignment(r);
        case 'assigned': return !!r.assigned && r.status === 'WAITING_INSTRUCTOR';
        default: return !this.filter || r.status === this.filter;
      }
    });
  }

  stage(r: Intake, parent: boolean) {
    if (r.scan) return 'הושלם בסריקה';
    const response = parent ? r.parent : r.instructor;
    if (response === 'SUBMITTED') return 'הושלם';
    if (!r.id) return '—';
    if (r.status === 'CANCELLED') return 'בוטל';
    if (!parent && r.status==='IN_PROGRESS' && response==='DRAFT') return 'נפתח לעריכה';
    if (response === 'DRAFT') return 'טיוטה';
    if (parent && r.status === 'WAITING_PARENT') return 'ממתין למילוי';
    if (!parent && this.needsAssignment(r)) return 'ממתין לשיוך';
    if (!parent && r.status === 'WAITING_INSTRUCTOR' && r.assigned) return 'ממתין למילוי';
    if (!parent && r.status === 'IN_PROGRESS') return 'בתהליך';
    return 'טרם מולא';
  }

  async openScan(row: Intake) {
    if (row.openingScan || !row.scan) return;
    const {bucket, file_path} = row.scan;
    if (!bucket || !file_path) {
      row.scanError = 'לא צורף קובץ סריקה.';
      return;
    }
    const tab = window.open('about:blank', '_blank');
    if (!tab) {
      row.scanError = 'יש לאפשר פתיחת חלונות קופצים כדי לצפות בסריקה.';
      return;
    }
    tab.opener = null;
    row.openingScan = true;
    row.scanError = '';
    try {
      const {data, error} = await getSupabaseClient().storage.from(bucket).createSignedUrl(file_path, 300);
      if (error || !data?.signedUrl) throw error;
      if (!tab.closed) tab.location.replace(data.signedUrl);
    } catch {
      tab.close();
      row.scanError = 'קובץ הסריקה לא נמצא או שאין הרשאה לצפות בו.';
    } finally {
      row.openingScan = false;
    }
  }

  async load() {
    this.loading = true;
    this.failed = false;
    this.rows = [];
    try {
      await ensureTenantContextReady();
      const {data, error} = await dbTenant().rpc('secretary_intake_overview');
      if (error || !data) throw error;
      this.teachers = data.teachers ?? [];
      const scans = new Map<string, NonNullable<Intake['scan']>[]>();
      for (let offset = 0; ; offset += 100) {
        const page = await dbTenant().from('child_documents')
          .select('child_id,created_at,file_url,bucket,file_path').eq('document_type','INTAKE')
          .order('created_at',{ascending:false}).order('id').range(offset,offset+99);
        if (page.error) throw page.error;
        for (const doc of page.data ?? []) {
          const list = scans.get(doc.child_id) ?? [];
          list.push(doc);
          scans.set(doc.child_id,list);
        }
        if ((page.data?.length ?? 0) < 100) break;
      }
      const rows: Intake[] = [];
      // Apply this before deriving scan actions so a linked scan cannot offer a second request.
      const originals: Intake[] = (data.rows ?? []).map((r: Intake) =>
        r.status === 'COMPLETED' || r.instructor === 'SUBMITTED' ? {...r, canRequest:false} : r
      );
      const eligible = new Set(originals.filter(r => r.canRequest).map(r => r.childId));
      for (const r of originals) {
        if (r.id || !scans.has(r.childId)) rows.push(r);
        const docs = scans.get(r.childId);
        if (!docs) continue;
        docs.forEach((scan,index) => rows.push({
          ...r, scan, id:null, date:scan.created_at, status:'COMPLETED',
          parent:null, instructor:null, assigned:null, teacher:'',
          canRequest:index === 0 && eligible.has(r.childId)
        }));
        scans.delete(r.childId);
      }
      this.rows = rows.sort((a,b) =>
        Number(this.needsAssignment(b)) - Number(this.needsAssignment(a)));
    } catch {
      this.failed = true;
    } finally {
      this.loading = false;
    }
  }

  async open(dialog: HTMLDialogElement, row: Intake, view = false) {
    const request = ++this.request;
    this.selected = row;
    this.error = this.uid = this.notice = '';
    this.answers = [];
    this.fetching = view;
    dialog.showModal();
    if (!view) return;
    try {
      const {data,error} = await dbTenant().rpc('secretary_intake_answers', {p_id: row.id});
      if (error || !data?.length) throw error;
      if (request === this.request && dialog.open) this.answers = data;
    } catch {
      if (request === this.request) this.error = 'לא ניתן להציג את התשובות כרגע.';
    } finally {
      if (request === this.request) this.fetching = false;
    }
  }

  async requestParent(dialog: HTMLDialogElement) {
    if (!this.selected?.canRequest || this.saving) return;
    this.saving = true;
    this.error = '';
    try {
      const {error} = await dbTenant().rpc('request_parent_intake', {p_child: this.selected.childId});
      if (error) throw error;
      dialog.close();
      this.notice = 'בקשה למילוי אינטק עבור ' + this.selected.name + ' נוספה לאזור האישי של ההורה.';
      if (['missing','scan','COMPLETED','CANCELLED'].includes(this.filter)) this.filter = 'WAITING_PARENT';
      await this.load();
    } catch {
      this.error = 'לא ניתן לפתוח את הבקשה. יש לרענן ולבדוק אם כבר קיים אינטק פתוח.';
    } finally {
      this.saving = false;
    }
  }

  async sendEmails(...targets: MailTarget[]) {
    if (this.mailing) return;
    this.mailing = true;
    try {
      await Promise.all(targets.map(target => this.sendAssignmentEmail(target)));
      if (!this.failedMails.has(targets[0].id + ':true') && !this.failedMails.has(targets[0].id + ':false')) {
        this.notice = targets.length === 2 ? 'האינטק הועבר ונשלחו הודעות לשני המדריכים.' : 'המייל נשלח בהצלחה.';
      }
    } finally {
      this.mailing = false;
    }
  }

  private async sendAssignmentEmail(target: MailTarget) {
    const key = target.id + ':' + !!target.previous;
    try {
      if (target.schema !== requireTenant().schema) throw new Error('Tenant changed');
      const rpc = target.previous ? 'previous_intake_email' : 'intake_instructor_email';
      const {data,error} = await dbTenant().rpc(rpc, {p_id:target.id, p_uid:target.uid});
      if (error || !data?.trim()) throw new Error('Missing instructor email');
      const child = target.child.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      const result = await this.mail.sendEmailGmail({
        tenantSchema: target.schema, to: data.trim(),
        subject: target.previous ? 'עדכון על העברת אינטק למדריך אחר' : 'אינטק חדש שויך אליך בחווה',
        html: `
          <div lang="he" dir="rtl" style="direction:rtl;text-align:right;background:#f4f7f3;padding:24px 12px;font-family:Arial,sans-serif">
            <table role="presentation" dir="rtl" width="100%" align="center" cellspacing="0" cellpadding="0"
              style="max-width:560px;margin:auto;background:#fff;border:1px solid #dfe7df;border-radius:16px;border-top:5px solid #246049">
              <tr><td dir="rtl" align="right" style="direction:rtl;text-align:right;padding:26px;color:#263c32;font-size:16px;line-height:1.7">
                <h1 style="font-size:22px;line-height:1.4;color:#20543e;margin:0 0 18px">${target.previous ? 'האינטק הועבר למדריך אחר' : 'אינטק חדש ממתין לטיפולך'}</h1>
                <p style="margin:0 0 12px">שלום,</p>
                <p style="margin:0 0 18px">${target.previous ? 'השיוך שלך לאינטק של <strong>' + child + '</strong> בוטל והאינטק הועבר למדריך אחר.' : 'ההורים השלימו את השאלון והאינטק שויך אליך.'}</p>
                <p style="margin:0;background:#edf5ef;border-radius:10px;padding:14px">${target.previous ? 'אין צורך בפעולה נוספת מצדך.' : 'לצפייה בפרטי השיוך, יש להיכנס למערכת החווה ולפתוח את <strong>לוח המדריך</strong>.'}</p>
              </td></tr>
            </table>
          </div>`
      });
      if (!result?.ok) throw new Error('Mail not confirmed');
      this.failedMails.delete(key);
    } catch {
      this.failedMails.set(key, target);
    }
  }

  get availableTeachers() {
    return this.teachers.filter(t => t.uid !== this.selected?.assigned);
  }

  get chosenTeacher() {
    return this.availableTeachers.find(t => t.uid === this.uid);
  }

  async assign(dialog: HTMLDialogElement, confirmation: HTMLDialogElement) {
    if (!confirmation.open || !this.selected || !this.chosenTeacher || this.saving) return;
    confirmation.close();
    this.saving = true;
    this.error = '';
    try {
      if (!this.selected.id) return;
      const previous = this.selected.assigned;
      const target = {id:this.selected.id, uid:this.uid, schema:requireTenant().schema, child:this.selected.name, name:this.chosenTeacher.name};
      const args = {p_id:target.id, p_uid:target.uid};
      const {error} = previous
        ? await dbTenant().rpc('transfer_intake', {...args, p_previous:previous})
        : await dbTenant().rpc('assign_intake_instructor', args);
      if (error) throw error;
      dialog.close();
      this.notice = 'האינטק של ' + this.selected.name + ' שויך בהצלחה.';
      const recipients: MailTarget[] = [target];
      if (previous) {
        this.failedMails.delete(target.id + ':true');
        this.failedMails.delete(target.id + ':false');
        recipients.push({...target, previous:true, uid:previous, name:this.selected.teacher});
      }
      await Promise.all([this.load(), this.sendEmails(...recipients)]);
    } catch {
      this.error = 'לא ניתן לבצע שיוך. ייתכן שהאינטק כבר שויך. יש לסגור ולרענן את הרשימה.';
    } finally {
      this.saving = false;
    }
  }
}
