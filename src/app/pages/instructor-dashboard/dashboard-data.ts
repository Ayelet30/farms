import { dbTenant } from '../../services/supabaseClient.service';
import { buildPayroll } from '../../services/instructor-payroll-report.service';
import { dateKey, offsetDate } from '../../custom-widget/schedule/schedule-dates';
import type { farmTime } from '../secretary/secretary-dashboard';

type Db = ReturnType<typeof dbTenant>;
type Now = ReturnType<typeof farmTime>;
interface Key { lesson_id:string; child_id:string; occur_date:string }
interface Past extends Key { start_time:string; attendance_status:string | null; status:string; is_cancellation:boolean }
interface Lesson extends Key {
  child_name:string; start_time:string; end_time:string; status:string;
  is_cancellation:boolean; canceller_role?:string;
}
interface Series { id:string; child_id:string; series_end_date:string | null; is_open_ended:boolean; lesson_type:string; status:string }
export interface OfficeRequest {
  id:string; request_type:string; status:string; from_date:string | null;
  created_at:string; summary:string | null; decision_note:string | null;
}

const key = (row: Key) => [row.lesson_id, row.child_id, row.occur_date].join('|');
const active = (row: Past | Lesson) => !row.is_cancellation && /^(אושר|הושלם|approved|completed)$/i.test(row.status);
const stamp = (row: Past | Lesson) => row.occur_date + row.start_time.slice(0,5);
const chronological = (a: Lesson, b: Lesson) => stamp(a).localeCompare(stamp(b));
const unique = <T extends Key>(rows: T[]) => [...new Map(rows.map(row => [key(row),row])).values()];
const columns = 'lesson_id,child_id,child_name,occur_date:lesson_date,start_time,end_time,status,is_cancellation';
export const shift = (day:string, n:number) => dateKey(offsetDate(new Date(day+'T12:00:00'), n));

// Stable ordering keeps a busy farm's rows across PostgREST page boundaries.
async function pages<T>(query: () => any): Promise<T[]> {
  const rows:T[] = [];
  for (let offset = 0; ; offset += 500) {
    const {data,error} = await query().range(offset, offset + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
}

async function batches<T>(ids:string[], query:(ids:string[]) => any) {
  const list = [...new Set(ids)];
  const rows:T[] = [];
  for (let i = 0; i < list.length; i += 60) {
    rows.push(...await pages<T>(() => query(list.slice(i,i+60))));
  }
  return rows;
}

export function missingTasks(rows:Past[], notes:Key[], now:Now, requireNote = true) {
  const reports = new Set(notes.map(key));
  return unique(rows).filter(r => active(r) && stamp(r) <= now.date + now.time)
    .flatMap(r => {
      const mark = r.attendance_status?.trim().toLowerCase();
      const present = mark === 'present' || mark === 'הגיע';
      if (mark === 'absent' || mark === 'לא הגיע' || (present && (!requireNote || reports.has(key(r))))) return [];
      return [{...r, kind:present ? 'חסר דיווח' : 'חסרה נוכחות', key:key(r)}];
    }).sort((a,b) => stamp(b).localeCompare(stamp(a)));
}

export async function loadTasks(db:Db, instructor:string, now:Now, recent:boolean, requireNote = true) {
  const cutoff = shift(now.date,-30);
  const rows = await pages<Past>(() => {
    const query = db.from('lessons_occurrences_with_attendance')
    .select('lesson_id,child_id,occur_date,start_time,status,is_cancellation,attendance_status')
      .eq('instructor_id', instructor).lte('occur_date', now.date)
      .order('occur_date',{ascending:false}).order('lesson_id').order('child_id');
    return recent ? query.gte('occur_date',cutoff) : query.lt('occur_date',cutoff);
  });
  const present = rows.filter(r => active(r) && /^(present|הגיע)$/i.test(r.attendance_status?.trim() ?? ''));
  const notes = await batches<Key>(requireNote ? present.map(r => r.lesson_id) : [], ids => {
    const query = db.from('lesson_notes_simple')
    .select('lesson_id,child_id,occur_date').in('lesson_id',ids).lte('occur_date',now.date)
      .eq('category','general').neq('note','').order('id');
    return recent ? query.gte('occur_date',cutoff) : query.lt('occur_date',cutoff);
  });
  const missing = missingTasks(rows,notes,now,requireNote);
  const names = await batches<{child_uuid:string;first_name:string;last_name:string}>(missing.map(r => r.child_id),
    ids => db.from('children').select('child_uuid,first_name,last_name').in('child_uuid',ids).order('child_uuid'));
  const byId = new Map(names.map(c => [c.child_uuid, [c.first_name,c.last_name].filter(Boolean).join(' ')]));
  return missing.map(r => ({...r, child_name:byId.get(r.child_id) || 'שם לא זמין'}));
}

export async function loadAgenda(db:Db, instructor:string, now:Now) {
  const rows = unique(await pages<Lesson>(() => db.from('lessons_schedule_view')
    .select(columns + ',canceller_role').eq('instructor_id',instructor)
    .gte('lesson_date',shift(now.date,-7)).lte('lesson_date',shift(now.date,7))
    .order('lesson_date').order('lesson_id').order('child_id'))).sort(chronological);
  const today = rows.filter(r => r.occur_date === now.date && active(r));
  const next = today.find(r => r.end_time.slice(0,5) > now.time);
  return {
    count:new Set(today.map(r => r.start_time)).size,
    next, names:today.filter(r => r.start_time === next?.start_time).map(r => r.child_name).join(' · '),
    cancellations:rows.filter(r => (r.is_cancellation || /cancel|בוטל/i.test(r.status)) && r.canceller_role === 'parent')
      .sort((a,b) => Number(a.occur_date < now.date) - Number(b.occur_date < now.date) ||
        (a.occur_date < now.date ? chronological(b,a) : chronological(a,b))),
  };
}

export function endingChildren(series:Series[], rows:Lesson[], now:Now) {
  const continuing = new Set(series.filter(s => s.is_open_ended || !s.series_end_date).map(s => s.child_id));
  const ends = new Map(series.map(s => [s.id,s.series_end_date]));
  const children = new Map<string,Lesson[]>();
  for (const row of unique(rows).sort(chronological)) {
    const end = ends.get(row.lesson_id);
    if (!end || row.occur_date > end || !active(row) || continuing.has(row.child_id) ||
        row.occur_date + row.end_time.slice(0,5) <= now.date + now.time) continue;
    const lessons = children.get(row.child_id) ?? [];
    lessons.push(row);
    children.set(row.child_id, lessons);
  }
  const soon = shift(now.date,7);
  return [...children.values()].map(lessons => {
    const last = lessons[lessons.length-1];
    return {...last, remaining:lessons.length, farewell:last.occur_date <= soon};
  }).sort(chronological);
}

export async function loadEndings(db:Db, instructor:string, now:Now) {
  const series = (await pages<Series>(() => db.from('lessons')
    .select('id,child_id,lesson_type,status,series_end_date,is_open_ended')
    .eq('instructor_id',instructor).or('series_end_date.is.null,series_end_date.gte.'+now.date).order('id')))
    .filter(s => /^(סידרה|סדרה|series)$/i.test(s.lesson_type) && /^(active|approved|אושר|מאושר)$/i.test(s.status));
  const ids = series.filter(s => s.series_end_date && !s.is_open_ended).map(s => s.id);
  const rows = await batches<Lesson>(ids, batch => db.from('lessons_schedule_view').select(columns)
    .eq('instructor_id',instructor).in('lesson_id',batch).gte('lesson_date',now.date)
    .order('lesson_date').order('lesson_id').order('child_id'));
  return endingChildren(series,rows,now);
}

export function payrollBreakdown(data: any, now:Now) {
  const month = now.date.slice(0,7);
  const {details} = buildPayroll({...data,month});
  const counts = new Map<string,number>();
  for (const row of details) {
    if (!row['מספר ילדים'] || !row['תאריך'].startsWith(month) ||
        row['תאריך'] + row['שעת סיום'] > now.date + now.time) continue;
    const name = row['סוג תשלום'];
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const types = [...counts].map(([name,count]) => ({name,count})).sort((a,b) => b.count-a.count);
  return {types,total:types.reduce((sum,t) => sum + t.count,0)};
}

export async function loadRequests(db:Db, uid:string) {
  const {data,error} = await db.from('secretarial_requests')
    .select('id,request_type,status,from_date,created_at,summary:payload->>summary,decision_note')
    .eq('requested_by_uid',uid).eq('requested_by_role','instructor').order('created_at',{ascending:false}).limit(5);
  if (error) throw error;
  return data as OfficeRequest[];
}
