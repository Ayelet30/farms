import { TabsFrameComponent } from '../../shared/components/tabs-frame/tabs-frame.component';
import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IntakeGoals } from '../instructor-intakes/intake-goals';
import { dbTenant, ensureTenantContextReady } from '../../services/supabaseClient.service';
import { UiTipDirective } from '../../shared/directives/ui-tip.directive';

type Section = 'PARENT' | 'INSTRUCTOR';
interface Question {
  section: Section;
  key: string;
  label: string;
  required: boolean;
  max_length: number;
  answer_type: 'text' | 'yes_no';
}
interface Version {
  version: number;
  state: 'draft' | 'active' | 'archive';
  revision: string;
  publishedAt: string | null;
  questions: Question[];
}

@Component({
  selector: 'app-intake-form-editor',
  standalone: true,
  imports: [UiTipDirective, CommonModule, FormsModule, IntakeGoals, TabsFrameComponent],
  templateUrl: './intake-form-editor.html',
  styleUrls: ['./secretary-intakes.scss', './intake-form-editor.scss']
})
export class IntakeFormEditor {
  readonly states = {draft:'טיוטה', active:'פעילה', archive:'ארכיון'};
  private sections: Record<Section, {versions:Version[]; questions:Question[]}> = {
    PARENT:{versions:[],questions:[]}, INSTRUCTOR:{versions:[],questions:[]}
  };
  get versions() { return this.sections[this.section].versions; }
  get work() { return this.versions[0]; }
  get questions() { return this.sections[this.section].questions; }
  get activeVersion() { return this.versions.find(v=>v.state==='active'); }
  get publishedVersions() { return this.versions.filter(v=>v.state!=='draft'); }
  editing = false;
  history?: Version;
  section: Section = 'PARENT';
  preview = false;
  busy = false;
  error = '';
  notice = '';

  get dirty() {
    return this.hasChanges(this.section);
  }

  hasChanges(section: Section) {
    const {versions,questions} = this.sections[section];
    return !!versions.length && JSON.stringify(questions) !== JSON.stringify(versions[0].questions);
  }

  get scope() {
    return this.section === 'PARENT' ? 'הגרסה תחול על אינטקים חדשים בלבד.'
      : 'הגרסה תחול גם על אינטקים קיימים שטרם נפתחו למילוי על ידי מדריך.';
  }

  switchSection(section:Section) {
    this.section = section;
    this.editing = false;
    this.history = undefined;
    this.preview = false;
    this.error = this.notice = '';
  }

  private setVersions(section:Section, versions:Version[]) {
    this.sections[section] = {versions, questions:structuredClone(versions[0].questions)};
  }

  get sectionTitle() {
    return this.section === 'PARENT' ? 'שאלון הורים' : 'שאלון מדריכים';
  }

  get visible(): Question[] {
    return this.editing ? this.questions : this.activeVersion?.questions ?? [];
  }

  open(dialog: HTMLDialogElement) {
    this.switchSection('PARENT');
    this.sections = {PARENT:{versions:[],questions:[]}, INSTRUCTOR:{versions:[],questions:[]}};
    dialog.showModal();
    void this.sync('load');
  }

  @ViewChild('confirmation') private confirmation!: ElementRef<HTMLDialogElement>;
  prompt = {title: '', message: '', action: '', destructive: false};

  private ask(title: string, message: string, action: string, destructive = false): Promise<boolean> {
    const dialog = this.confirmation.nativeElement;
    this.prompt = {title, message, action, destructive};
    dialog.returnValue = '';
    return new Promise(resolve => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue === 'accept'), {once: true});
      dialog.showModal();
    });
  }

  async close(dialog: HTMLDialogElement) {
    if (this.busy) return;
    if ((!this.hasChanges('PARENT') && !this.hasChanges('INSTRUCTOR')) ||
        await this.ask('לסגור בלי לשמור?', 'שינויים שלא נשמרו בשתי הלשוניות יאבדו.', 'סגירה ללא שמירה', true)) dialog.close();
  }

  async clone(version: Version, dialog: HTMLDialogElement) {
    if ((this.dirty || this.work?.state === 'draft') &&
        !await this.ask('להחליף את תוכן העריכה?', this.sectionTitle + ' יועתק מגרסה ' + version.version + '. הטיוטה השמורה תוחלף רק בשמירה או בפרסום.', 'החלפת התוכן')) return;
    this.sections[this.section].questions = structuredClone(version.questions);
    dialog.close();
    this.editing = true;
    this.history = undefined;
    this.preview = false;
    this.notice = 'גרסה ' + version.version + ' הועתקה לעריכה. השאלון הפעיל יישאר בתוקף עד לפרסום.';
    this.error = '';
  }

  add() {
    this.questions.push({section:this.section, key:'q_' + crypto.randomUUID().replaceAll('-', ''),
      label:'', required:false, max_length:1000, answer_type:'text'});
    this.notice = '';
  }

  move(q: Question, delta: number) {
    const list = this.visible;
    const other = list[list.indexOf(q) + delta];
    if (!other) return;
    const a = this.questions.indexOf(q), b = this.questions.indexOf(other);
    [this.questions[a], this.questions[b]] = [other, q];
    this.notice = '';
  }

  async remove(q: Question) {
    if (q.label && !await this.ask('להסיר את השאלה?', 'השאלה תוסר רק מהגרסה שבעריכה. תשובות שכבר נשלחו יישמרו.', 'הסרת השאלה', true)) return;
    this.questions.splice(this.questions.indexOf(q), 1);
    this.notice = '';
  }

  async sync(action: 'load' | 'save' | 'publish') {
    if (this.busy) return;
    this.error = this.notice = '';
    const publish = action === 'publish';
    if (action !== 'load') {
      const blank = this.questions.find(q => !q.label.trim());
      if (blank) {
        this.section = blank.section;
        this.preview = false;
        this.error = 'יש למלא את נוסח כל השאלות.';
        return;
      }
      if (publish && this.section === 'PARENT' && !this.questions.length) {
        this.error = 'נדרשת לפחות שאלה אחת להורים.';
        return;
      }
      if (publish && !await this.ask('לפרסם את ' + this.sectionTitle + '?', this.scope + ' השאלון השני יישאר ללא שינוי.', 'פרסום גרסה')) return;
    }
    this.busy = true;
    try {
      await ensureTenantContextReady();
      if (action === 'load') {
        const [parent,instructor] = await Promise.all(['PARENT','INSTRUCTOR'].map(p_section =>
          dbTenant().rpc('secretary_section_forms',{p_section})));
        if (!parent.data?.length || !instructor.data?.length) throw parent.error || instructor.error;
        this.setVersions('PARENT',parent.data);
        this.setVersions('INSTRUCTOR',instructor.data);
        return;
      }
      const {data,error} = await dbTenant().rpc('save_intake_section', {
        p_section:this.section, p_revision:this.work.revision, p_questions:this.questions, p_publish:publish
      });
      if (error?.message.includes('STALE_FORM')) {
        this.error = 'הגרסה השתנתה בחלון אחר. השינויים כאן לא נשמרו. יש לפתוח מחדש את העורך.';
        return;
      }
      if (error || !data?.length) throw error;
      this.setVersions(this.section,data);
      this.editing = false;
      this.preview = false;
      this.notice = publish ? this.sectionTitle + ' פורסם. ' + this.scope : 'הטיוטה של ' + this.sectionTitle + ' נשמרה.';
    } catch (cause) {
      const failure = action === 'load' ? 'לא ניתן לטעון את השאלונים.'
        : publish ? 'פרסום הגרסה לא אושר. השינויים נשארו בעורך.'
        : 'שמירת הטיוטה לא אושרה. השינויים נשארו בעורך.';
      const {code, message} = (cause ?? {}) as {code?: string; message?: string};
      const reasons: Record<string, string> = {
        '23514': 'אחת השאלות אינה עומדת בתנאי הטבלה.',
        '23505': 'יש כפילות בערך שחייב להיות ייחודי.',
        '23502': 'חסר ערך בשדה חובה במסד הנתונים.',
        '22001': 'אחד הערכים ארוך מהמותר בטבלה.',
        '42501': 'אין הרשאה לבצע את הפעולה.',
        'PGRST202': 'פונקציית השאלונים אינה זמינה בשרת.'
      };
      const reason = message === 'Invalid questions' ? 'יש לבדוק את נוסח השאלות וסוגי התשובות.'
        : reasons[code ?? ''] ?? '';
      const diagnostic = code ? [code, message].filter(Boolean).join(' · ') : '';
      this.error = [failure, reason, diagnostic].filter(Boolean).join(' ');
    } finally {
      this.busy = false;
    }
  }
}
