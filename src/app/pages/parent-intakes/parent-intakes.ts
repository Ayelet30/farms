import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { LoadingPanelComponent } from '../../shared/components/loading-panel/loading-panel.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Component, OnInit } from '@angular/core';
import { dbTenant, getMyChildren } from '../../services/supabaseClient.service';

const labels: Record<string, string> = {
  WAITING_PARENT: 'ממתין למילוי',
  WAITING_INSTRUCTOR: 'ממתין למדריך',
  IN_PROGRESS: 'בתהליך עם המדריך',
  COMPLETED: 'הושלם',
  CANCELLED: 'בוטל'
};

@Component({
  standalone: true,
  imports: [PageHeaderComponent, LoadingPanelComponent, CommonModule, FormsModule],
  templateUrl: './parent-intakes.html',
  styleUrls: ['./parent-intakes.scss']
})
export class ParentIntakesComponent implements OnInit {
  loading = true;
  failed = false;
  filter: 'all' | 'pending' | 'sent' = 'all';
  cards: {name: string; id: string; date: string; label: string; pending: boolean}[] = [];
  get pending() { return this.cards.filter(c => c.pending).length; }
  get visibleCards() {
    return this.cards.filter(c => this.filter === 'all' ||
      (this.filter === 'pending' ? c.pending : this.submittedIds.has(c.id)));
  }
  questions: { key: string; label: string; required: boolean; max_length: number; answer_type?: string; answer?: string }[] = [];
  viewOnly = false;
  submittedIds = new Set<string>();
  historyFailed = false;
  draftIds = new Set<string>();
  private draftToken: string | null = null;
  private savedAnswers = '{}';
  savingDraft = false;
  get dirty() { return !this.viewOnly && this.savedAnswers !== JSON.stringify(this.answers); }
  fetching = false;
  private request = 0;
  answers: Record<string, string> = {};
  childName = '';
  intakeId = '';
  error = '';
  saving = false;
  submitted = false;

  open(dialog: HTMLDialogElement, id: string, name: string, viewOnly = false) {
    this.viewOnly = viewOnly;
    this.intakeId = id;
    this.childName = name;
    this.answers = {};
    this.savedAnswers = '{}';
    this.draftToken = null;
    this.error = '';
    this.submitted = false;
    dialog.showModal();
    void this.loadQuestions();
  }

  async loadQuestions() {
    const request = ++this.request;
    this.fetching = true;
    this.questions = [];
    this.error = '';
    try {
      const rpc = this.viewOnly ? 'get_submitted_parent_intake' : 'open_parent_intake';
      const { data, error } = await dbTenant().rpc(rpc, {
        p_intake: this.intakeId
      });
      if (request !== this.request) return;
      const questions = this.viewOnly ? data : data?.questions;
      if (error || !questions?.length) throw new Error();
      this.questions = questions;
      if (!this.viewOnly) {
        this.answers = data.answers;
        this.draftToken = data.token;
        this.savedAnswers = JSON.stringify(this.answers);
        if (data.token) this.draftIds.add(this.intakeId);
      }
    } catch {
      if (request === this.request) this.error = 'לא ניתן לטעון את השאלון. אפשר לנסות שוב.';
    } finally {
      if (request === this.request) this.fetching = false;
    }
  }

  cancel(event: Event, dialog: HTMLDialogElement, unsaved: HTMLDialogElement) {
    event.preventDefault();
    if (this.saving) return;
    if (this.dirty) unsaved.showModal();
    else this.close(dialog);
  }

  close(dialog: HTMLDialogElement) {
    dialog.close();
    this.request++;
    this.questions = [];
    this.answers = {};
  }

  confirmSubmission(confirmation: HTMLDialogElement) {
    if (this.viewOnly || this.saving || !this.questions.length || confirmation.open) return;
    if (this.questions.some(q => q.required && !this.answers[q.key]?.trim())) {
      this.error = 'יש למלא את שאלות החובה.';
      return;
    }
    confirmation.showModal();
  }

  async submit(dialog: HTMLDialogElement, confirmation: HTMLDialogElement) {
    if (!confirmation.open || this.viewOnly || this.saving) return;
    confirmation.close();
    if (!await this.persist(true)) return;
    this.close(dialog);
    this.submitted = true;
    window.dispatchEvent(new Event('parent-intakes-changed'));
    this.filter = 'all';
    await this.load();
  }

  async saveDraft(closeAfter?: HTMLDialogElement) {
    if (this.saving || !this.dirty || !this.questions.length) return;
    if (await this.persist(false) && closeAfter) this.close(closeAfter);
  }

  private async persist(submit: boolean) {
    this.saving = true;
    this.savingDraft = !submit;
    this.error = '';
    try {
      const {data,error} = await dbTenant().rpc('save_parent_intake', {
        p_intake:this.intakeId, p_answers:this.answers, p_token:this.draftToken, p_submit:submit
      });
      if (error?.message === 'STALE_DRAFT') {
        this.error = 'הטיוטה עודכנה בחלון אחר. העתיקו את השינויים לפני סגירה ופתיחה מחדש.';
        return false;
      }
      if (error || data?.submitted !== submit || (!submit && !data.token)) throw error;
      this.draftToken = data.token;
      this.savedAnswers = JSON.stringify(this.answers);
      if (!submit) this.draftIds.add(this.intakeId);
      return true;
    } catch {
      this.error = submit ? 'שליחת השאלון לא אושרה. התשובות עדיין כאן, אפשר לנסות שוב.'
        : 'שמירת הטיוטה לא אושרה. התשובות עדיין כאן, אפשר לנסות שוב.';
      return false;
    } finally {
      this.saving = this.savingDraft = false;
    }
  }

  ngOnInit() { void this.load(); }

  async load() {
    this.loading = true;
    this.cards = [];
    this.historyFailed = false;
    this.submittedIds.clear();
    this.draftIds.clear();
    this.failed = false;
    try {
      const children = await getMyChildren('child_uuid, first_name, last_name');
      if (!children.length) return;
      const { data, error } = await dbTenant().from('child_intakes')
        .select('id, child_id, created_at, status')
        .in('child_id', children.map(c => c.child_uuid))
        .neq('status', 'DRAFT')
        .order('created_at', { ascending: false });
      if (error) throw error;
      const intakes: { id: string; child_id: string; status: string; created_at: string }[] = data;
      if (intakes.some(i => i.status === 'WAITING_PARENT')) {
        const drafts = await dbTenant().rpc('my_parent_draft_ids');
        if (drafts.error) throw drafts.error;
        this.draftIds = new Set<string>(drafts.data ?? []);
      }
      if (intakes.some(i => i.status !== 'WAITING_PARENT')) {
        const history = await dbTenant().rpc('get_submitted_parent_intake_ids');
        this.historyFailed = !!history.error;
        this.submittedIds = new Set<string>(history.data ?? []);
      }
      const names = new Map(children.map(c => [c.child_uuid, [c.first_name, c.last_name].filter(Boolean).join(' ')]));
      this.cards = intakes.map(r => ({
        id: r.id, name: names.get(r.child_id) || 'שאלון הורים',
        date: r.created_at, label: labels[r.status] ?? r.status, pending: r.status === 'WAITING_PARENT'
      })).sort((a,b) => Number(b.pending) - Number(a.pending));
    } catch {
      this.failed = true;
    } finally {
      this.loading = false;
    }
  }
}
