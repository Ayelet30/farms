import { dateKey, localDay, staffPeriod } from './schedule-dates';
import { ScheduleLoad } from './schedule-load';

export type ScheduleView = 'timeGridDay' | 'timeGridWeek' | 'dayGridMonth';
export type ScheduleRole = 'parent' | 'instructor' | 'secretary';
export interface ScheduleContext {
  uid: string;
  farm: string;
  schema: string;
  role: ScheduleRole;
}
export interface ScheduleRange { start: string; end: string; viewType: string }
export interface DashboardDay { date: string; lessonId?: string; childId?: string }

// A read projection, deliberately independent of action-specific mutation keys.
export interface ScheduleOccurrence {
  lesson_id: string;
  original_occur_date?: string | null;
  occur_date: string;
  child_id: string;
  instructor_id: string | null;
}
export type AttendanceRead = Pick<ScheduleOccurrence, 'lesson_id' | 'child_id' | 'occur_date'>;

export function contextKey(c: ScheduleContext) {
  return JSON.stringify([2, c.uid, c.farm, c.schema, c.role]);
}

export async function preferenceKey(c: ScheduleContext): Promise<string | undefined> {
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(contextKey(c)));
    return 'schedule.v2.' + Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
  } catch { return undefined; } // memory only without Web Crypto
}

export class ScheduleSession {
  readonly load = new ScheduleLoad();
  readonly lifetime = new AbortController();
  readonly scroll = new Map<string, { top: number; left: number }>();
  anchor = dateKey(new Date());
  view: ScheduleView = 'timeGridDay';
  agenda?: boolean;
  // null means automatic. An intentionally empty selection remains empty.
  instructors: string[] | null = null;
  children: string[] = [];
  get weekMode(): 'detail' | 'summary' { return this.instructors?.length ? 'detail' : 'summary'; }
  get readSignal() { return this.load.signal ?? this.lifetime.signal; }
  get closed() { return this.lifetime.signal.aborted; }
  get range(): ScheduleRange {
    const { start, end } = this.view === 'timeGridDay'
      ? { start: this.anchor, end: this.anchor }
      : staffPeriod(localDay(this.anchor)!, this.view === 'dayGridMonth');
    return { start, end, viewType: this.view };
  }

  constructor(readonly context?: ScheduleContext, private readonly key?: string,
              readonly dashboard?: DashboardDay) {
    try {
      const saved = key && JSON.parse(sessionStorage.getItem(key) ?? 'null');
      if (saved && localDay(saved.anchor) &&
          ['timeGridDay', 'timeGridWeek', 'dayGridMonth'].includes(saved.view)) {
        this.anchor = saved.anchor;
        this.view = saved.view;
        if (typeof saved.agenda === 'boolean') this.agenda = saved.agenda;
      }
    } catch { /* malformed or unavailable storage */ }
    if (dashboard && localDay(dashboard.date)) {
      this.anchor = dashboard.date;
      this.view = 'timeGridDay';
    }
  }

  matches(user: { uid?: string | null; farm_id?: string | number | null; role_in_tenant?: string | null } | null) {
    const c = this.context;
    return !!c && !this.closed && user?.uid === c.uid && String(user.farm_id) === c.farm &&
      user.role_in_tenant === c.role;
  }

  navigate(day: string, view: ScheduleView, agenda = this.agenda) {
    if (this.closed || !localDay(day)) return;
    this.anchor = day;
    this.view = view;
    this.agenda = agenda;
    if (!this.key) return;
    try {
      sessionStorage.setItem(this.key, JSON.stringify({ anchor: day, view, agenda }));
    } catch { /* preferences are optional */ }
  }

  selectInstructors(ids: string[] | null, allowed: string[]) {
    const valid = new Set(allowed);
    this.instructors = ids && [...new Set(ids.filter(id => valid.has(id)))];
  }

  selectChildren(ids: string[], allowed: string[]) {
    const valid = new Set(allowed);
    this.children = [...new Set(ids.filter(id => valid.has(id)))];
  }

  close() {
    if (this.closed) return;
    this.lifetime.abort();
    this.load.close();
    this.scroll.clear();
    this.children = [];
    this.instructors = null;
  }
}
