import { DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { dbTenant } from '../../../../services/supabaseClient.service';

export type MakeupCandidate = {
  lesson_occ_exception_id: string;
  lesson_id: string;
  occur_date: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  instructor_id: string | null;
  status: string;
  instructor_name: string;
};

type Child = {
  child_uuid: string;
  first_name: string | null;
  last_name: string | null;
  birth_date?: string | null;
  scheduled_deletion_at?: string | null;
};

export type MakeupChoice = {
  child: Child;
  name: string;
  lessons: MakeupCandidate[];
  sameInstructor: boolean;
};

type Tenant = ReturnType<typeof dbTenant>;
const unavailable = new Set(['הושלם', 'נשלחה בקשה להשלמה', 'נשלחה בקשה למילוי מקום']);

export async function childMakeups(db: Tenant, childId: string): Promise<MakeupCandidate[]> {
  const { data, error } = await db.rpc('get_quick_makeup_candidates', { p_child_id: childId });
  if (error) throw error;
  const unique = new Map<string, MakeupCandidate>();
  for (const item of (data ?? []) as MakeupCandidate[]) {
    if (!item.lesson_occ_exception_id || !item.occur_date || !item.lesson_id ||
        unavailable.has(item.status)) continue;
    unique.set(item.lesson_occ_exception_id, item);
  }
  return [...unique.values()].sort((a, b) =>
    a.occur_date.localeCompare(b.occur_date) || (a.start_time ?? '').localeCompare(b.start_time ?? ''));
}

// Only look up children with an outstanding exception. The quick-booking RPC
// remains the authority for which specific occurrences can still be used.
async function outstandingChildren(db: Tenant, stopped: () => boolean) {
  const lessonIds = new Set<string>();
  const page = 500;
  for (let offset = 0; !stopped(); offset += page) {
    const { data, error } = await db.from('lesson_occurrence_exceptions')
      .select('id,lesson_id,status').eq('is_makeup_allowed', true)
      .order('id').range(offset, offset + page - 1);
    if (error) throw error;
    for (const row of data ?? []) {
      if (row.lesson_id && !unavailable.has(row.status)) {
        lessonIds.add(row.lesson_id);
      }
    }
    if (!data || data.length < page) break;
  }

  const ids = [...lessonIds];
  const children = new Set<string>();
  for (let i = 0; i < ids.length && !stopped(); i += 80) {
    const { data, error } = await db.from('lessons')
      .select('child_id').in('id', ids.slice(i, i + 80));
    if (error) throw error;
    for (const row of data ?? []) children.add(row.child_id);
  }
  return children;
}

@Component({
  selector: 'app-makeup-roster',
  standalone: true,
  imports: [DatePipe, FormsModule],
  templateUrl: './makeup-roster.html',
  styleUrl: './makeup-roster.scss',
})
export class MakeupRosterComponent implements OnInit, OnDestroy {
  @Input({ required: true }) children: Child[] = [];
  @Input({ required: true }) instructorId = '';
  @Input() participants: { child_uuid: string }[] = [];
  @Output() choose = new EventEmitter<MakeupChoice>();

  query = '';
  onlyMine = false;
  loading = false;
  error = '';
  rows: MakeupChoice[] = [];
  private stopped = false;

  ngOnInit() { void this.load(); }
  ngOnDestroy() { this.stopped = true; }

  get visible() {
    const words = this.query.trim().toLowerCase().split(/\s+/);
    return this.rows.filter(r => (!this.onlyMine || r.sameInstructor) &&
      words.every(word => r.name.toLowerCase().includes(word)));
  }

  async load() {
    if (this.loading) return;
    this.rows = [];
    this.loading = true;
    this.error = '';
    try {
      const db = dbTenant();
      const ids = await outstandingChildren(db, () => this.stopped);
      const booked = new Set(this.participants.map(p => p.child_uuid));
      const queue = this.children.filter(c => ids.has(c.child_uuid) && !booked.has(c.child_uuid) &&
        !(c.scheduled_deletion_at && Date.parse(c.scheduled_deletion_at) <= Date.now()));

      // Bound parallel requests, show results progressively and stop on close.
      let cursor = 0;
      const worker = async () => {
        while (!this.stopped && cursor < queue.length) {
          const child = queue[cursor++];
          try {
            const lessons = await childMakeups(db, child.child_uuid);
            if (this.stopped || !lessons.length) continue;
            this.rows.push({
              child, lessons,
              name: [child.first_name, child.last_name].filter(Boolean).join(' '),
              sameInstructor: lessons.some(l => String(l.instructor_id) === this.instructorId),
            });
            this.rows.sort((a, b) => a.lessons[0].occur_date.localeCompare(b.lessons[0].occur_date) ||
              a.name.localeCompare(b.name, 'he'));
          } catch {
            this.error = 'לא הצלחנו לבדוק את כל הילדים. הרשימה חלקית.';
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(5, queue.length) }, worker));
    } catch {
      this.error = 'לא ניתן לטעון את רשימת ההשלמות כרגע.';
    } finally {
      this.loading = false;
    }
  }
}
