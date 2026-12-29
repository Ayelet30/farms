// src/app/pages/schedule/parent-schedule/parent-schedule.ts

import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { Component, inject, OnInit } from '@angular/core';
import { ScheduleSession, ScheduleRange } from '../../../custom-widget/schedule/schedule-state';
import { checked } from '../../../custom-widget/schedule/schedule-load';
import { dateKey, offsetDate } from '../../../custom-widget/schedule/schedule-dates';
import { CommonModule } from '@angular/common';

import { ScheduleComponent } from '../../../custom-widget/schedule/schedule';
import type { ScheduleItem } from '../../../models/schedule-item.model';
import type { Lesson } from '../../../models/lesson-schedule.model';
import type { EventClickArg } from '@fullcalendar/core';

import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';

import { UiDialogService } from '../../../services/ui-dialog.service';

import {
  dbTenant,
  ensureTenantContextReady,
  getCurrentUserData,
} from '../../../services/legacy-compat';

import {
  CancelLessonDialogComponent,
  CancelLessonDialogData,
} from './cancel-lesson-dialog/cancel-lesson-dialog.component';

@Component({
  selector: 'app-parent-schedule',
  standalone: true,
  templateUrl: './parent-schedule.html',
  styleUrls: ['./parent-schedule.scss'],
  imports: [PageHeaderComponent,
    CommonModule,
    ScheduleComponent,
    MatDialogModule,
    MatTooltipModule,
  ],
})
export class ParentScheduleComponent implements OnInit {
  children: Array<{
    child_uuid: string;
    first_name: string;
    last_name: string;
    status?: string | null;
  }> = [];

  nextCanceledLessonNotes: string[] = [];
  lessons: Lesson[] = [];
  filteredLessons: Lesson[] = [];

  weekView = true;
  readonly session = inject(ScheduleSession, { optional: true }) ?? new ScheduleSession();
  private cancelDialog?: MatDialogRef<CancelLessonDialogComponent>;
  private visible = this.session.range;
  private initialized = false;
  private notesEnd = '';

  items: ScheduleItem[] = [];
  selectedChildId: string = 'all';
  dropdownOpen = false;
  farmWorkingHours: any[] = [];
  toastMessage: string | null = null;

  constructor(
    private dialog: MatDialog,
    private ui: UiDialogService,
  ) { }

  showToast(msg: string, ms = 3000) {
    this.toastMessage = msg;
    setTimeout(() => (this.toastMessage = null), ms);
  }

  async ngOnInit() {
    if (this.session.view === 'timeGridDay') await this.onViewRange(this.visible);
  }

  ngOnDestroy() {
    this.session.close();
    this.cancelDialog?.close();
    this.items = [];
    this.children = [];
    this.lessons = [];
    this.filteredLessons = [];
    this.nextCanceledLessonNotes = [];
  }

  async onViewRange(range: ScheduleRange) {
    if (!this.session.context || this.session.closed) return;
    this.visible = range;
    await this.session.load.run(JSON.stringify([range.viewType, range.start, range.end]), async signal => {
      this.items = [];
      this.nextCanceledLessonNotes = [];
      if (!this.initialized) {
        await checked(ensureTenantContextReady(), signal);
        await checked(this.loadFarmWorkingHours(), signal);
        await checked(this.loadChildren(), signal);
        this.session.selectChildren(this.session.children, this.children.map(c => c.child_uuid));
        this.selectedChildId = this.session.children[0] ?? 'all';
        this.initialized = true;
      }
      await checked(this.loadLessons(), signal);
      this.applyFilters();
      return this.visibleCount();
    });
  }
  private async loadFarmWorkingHours(): Promise<void> {
    const signal = this.session.readSignal;
    signal.throwIfAborted();
    const { data, error } = await checked(dbTenant()
      .from('farm_working_hours')
      .select(`
      day_of_week,
      is_open,
      farm_start,
      farm_end
    `)
      .order('day_of_week', { ascending: true }), signal);

    if (error) throw error;

    this.farmWorkingHours = data ?? [];
  }
  private calcNextCanceledLesson(): void {
    const now = new Date();

    const cancelledLessons = this.filteredLessons
      .filter((lesson: Lesson) => {
        if (!lesson.start_datetime || (lesson.occur_date && lesson.occur_date > this.notesEnd)) {
          return false;
        }

        const lessonDate = new Date(lesson.start_datetime);

        if (Number.isNaN(lessonDate.getTime()) || lessonDate <= now) {
          return false;
        }

        const status = String(lesson.status ?? '').trim();

        return (
          status === 'בוטל' ||
          status === 'מבוטל' ||
          !!(lesson as any).hasPendingCancel
        );
      })
      .sort(
        (a, b) =>
          new Date(a.start_datetime!).getTime() -
          new Date(b.start_datetime!).getTime()
      );

    if (!cancelledLessons.length) {
      this.nextCanceledLessonNotes = [];
      return;
    }

    this.nextCanceledLessonNotes = cancelledLessons.map((lesson: Lesson) => {
      const childName = lesson.child_name?.trim() || 'הילד/ה';
      const lessonDate = new Date(lesson.start_datetime!);

      const formattedDate = lessonDate.toLocaleDateString('he-IL', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });

      if ((lesson as any).hasPendingCancel) {
        return `לתשומת ליבך: נשלחה בקשת ביטול עבור השיעור של ${childName}, שתוכנן ליום ${formattedDate}.`;
      }

      return `לתשומת ליבך: השיעור של ${childName}, שתוכנן ליום ${formattedDate}, בוטל.`;
    });
  }

  /* ===================== Load Children ===================== */

  private async loadChildren() {
    const signal = this.session.readSignal;
    signal.throwIfAborted();
    const user = this.session.context;
    if (!user) throw new Error('Missing schedule context');
    const dbc = dbTenant();

    const { data: parent, error: e1 } = await checked(dbc
      .from('parents')
      .select('uid')
      .eq('uid', user.uid)
      .maybeSingle(), signal);
    if (e1) throw e1;
    if (!parent) throw { status: 403 };

    const { data: kids, error: e2 } = await checked(dbc
      .from('children')
      .select('child_uuid, first_name, last_name, status')
      .eq('parent_uid', parent.uid)
      .in('status', ['Active']), signal);

    if (e2) throw e2;

    this.children = (kids ?? []).map((k: any) => ({
      child_uuid: String(k.child_uuid ?? ''),
      first_name: String(k.first_name ?? ''),
      last_name: String(k.last_name ?? ''),
      status: k.status ?? null,
    }));
  }

  /* ===================== Load Lessons ===================== */

  private async loadLessons() {
    const signal = this.session.readSignal;
    signal.throwIfAborted();
    const dbc = dbTenant();
    const childIds = this.children.map(c => c.child_uuid).filter(Boolean);

    if (!childIds.length) {
      this.lessons = [];
      return;
    }

    const today = new Date();
    const fromDate = dateKey(offsetDate(today, -56));
    const toDate = this.notesEnd = dateKey(offsetDate(today, 56));
    const { start, end } = this.visible;
    // Keep the existing cancellation notice horizon and fetch a distant view without the intervening months.

    const query = dbc
      .from('lessons_occurrences')
      .select(`
        lesson_id,
        occur_date,
        child_id,
        instructor_id,
        lesson_type,
        status,
        day_of_week,
        start_time,
        end_time,
        start_datetime,
        end_datetime,
        lesson_occurrence_exceptions (
          is_makeup_allowed
        )
      `)
      .in('child_id', childIds);
    const bounded = start >= fromDate && end <= toDate
      ? query.gte('occur_date', fromDate).lte('occur_date', toDate)
      : query.or(['and(occur_date.gte.' + fromDate + ',occur_date.lte.' + toDate + ')',
          'and(occur_date.gte.' + start + ',occur_date.lte.' + end + ')'].join(','));
    const { data, error } = await checked(bounded.order('start_datetime', { ascending: true }), signal);
    if (error) throw error;

    const rows = (data ?? []) as Lesson[];

    // instructors names
    const instructorIds = Array.from(
      new Set(rows.map(r => r.instructor_id).filter((x): x is string => !!x)),
    );

    let instructorNameById: Record<string, string> = {};
    if (instructorIds.length) {
      const { data: inst, error: instructorError } = await checked(dbc
        .from('booking_instructors_v1')
        .select('id_number, first_name, last_name')
        .in('id_number', instructorIds), signal);
      if (instructorError) throw instructorError;
      for (const row of (inst ?? []) as any[]) {
        const first = String(row.first_name ?? '').trim();
        const last = String(row.last_name ?? '').trim();
        instructorNameById[String(row.id_number)] = [first, last].filter(Boolean).join(' ');
      }
    }

    // pending cancel requests map
    const { data: pending, error: pendingError } = await checked(dbc
      .from('secretarial_requests')
      .select('lesson_occ_id, from_date')
      .eq('request_type', 'CANCEL_OCCURRENCE')
      .eq('status', 'PENDING'), signal);
    if (pendingError) throw pendingError;
    const pendingMap = new Set(
      (pending ?? []).map((r: any) => `${r.lesson_occ_id}__${r.from_date}`),
    );

    this.lessons = rows.map((r: any) => {
      const exceptions = (r.lesson_occurrence_exceptions as any[] | null) ?? null;
      const isMakeupAllowed =
        exceptions && exceptions.length > 0 ? exceptions[0]?.is_makeup_allowed ?? null : null;

      const startFallback = this.getLessonDateTime(r.day_of_week, r.start_time);
      const endFallback = this.getLessonDateTime(r.day_of_week, r.end_time);

      const start = this.isoWithTFallback(r.start_datetime, startFallback);
      const end = this.isoWithTFallback(r.end_datetime, endFallback);

      const occurrenceKey = `${r.child_id}__${start}`;

      const child = this.children.find(c => c.child_uuid === r.child_id);
      const hasPendingCancel = pendingMap.has(`${r.lesson_id}__${r.occur_date}`);

      return {
        id: occurrenceKey,
        child_id: r.child_id,
        day_of_week: r.day_of_week,
        start_time: r.start_time,
        end_time: r.end_time,
        lesson_type: r.lesson_type,
        status: r.status,
        instructor_id: r.instructor_id ?? '',
        instructor_name: r.instructor_id ? (instructorNameById[r.instructor_id] ?? '') : '',
        child_color: this.getColorForChild(r.child_id),
        child_name: `${child?.first_name || ''} ${child?.last_name || ''}`.trim(),
        start_datetime: start,
        end_datetime: end,
        lesson_id: r.lesson_id,
        occur_date: r.occur_date,
        hasPendingCancel,
        is_makeup_allowed: isMakeupAllowed,
      } as Lesson;
    });
  }

  private getLessonDateTime(dayName: string, timeStr: string): string {
    const dayMap: Record<string, number> = {
      ראשון: 0,
      שני: 1,
      שלישי: 2,
      רביעי: 3,
      חמישי: 4,
      שישי: 5,
      שבת: 6,
    };

    const today = new Date();
    const currentDay = today.getDay();
    const targetDay = dayMap[dayName] ?? currentDay;
    const diff = (targetDay - currentDay + 7) % 7;

    const eventDate = new Date(today);
    eventDate.setDate(today.getDate() + diff);

    const [hours, minutes] = String(timeStr ?? '00:00').split(':').map(Number);
    eventDate.setHours(hours || 0, minutes || 0, 0, 0);

    return this.toLocalIso(eventDate);
  }

  getColorForChild(child_id: string): string {
    const index = this.children.findIndex(c => c.child_uuid === child_id);
    const colors = ['#d8f3dc', '#fbc4ab', '#cdb4db', '#b5ead7', '#ffdac1'];
    return colors[(index >= 0 ? index : 0) % colors.length];
  }

  /* ===================== UI ===================== */

  selectChild(childId: string) {
    this.session.selectChildren(childId === 'all' ? [] : [childId], this.children.map(c => c.child_uuid));
    this.selectedChildId = this.session.children[0] ?? 'all';
    this.dropdownOpen = false;
    if (!this.session.load.busy && !this.session.load.failed) this.applyFilters();
  }

  getChildName(childId: string | null): string | null {
    if (!childId || childId === 'all') return null;
    const child = this.children.find(c => c.child_uuid === childId);
    return child ? `${child.first_name} ${child.last_name}`.trim() || null : null;
  }

  toggleDropdown() {
    this.dropdownOpen = !this.dropdownOpen;
  }

  toggleView() {
    this.weekView = !this.weekView;
  }

  refresh() {
    if (this.session.closed) return;
    this.session.load.invalidate();
    return this.onViewRange(this.visible);
  }

  private visibleCount() {
    const { start, end } = this.visible;
    return this.filteredLessons.filter(l => l.occur_date && l.occur_date >= start && l.occur_date <= end).length;
  }

  private applyFilters() {
    this.filterLessons();
    this.session.load.filtered(this.visibleCount());
    this.setScheduleItems();
    this.calcNextCanceledLesson();
  }

  private filterLessons() {
    if (!this.selectedChildId || this.selectedChildId === 'all') {
      this.filteredLessons = this.lessons;
      return;
    }

    const selected = String(this.selectedChildId).trim();

    this.filteredLessons = this.lessons.filter(
      l => String(l.child_id ?? '').trim() === selected
    );
  }

  private isoWithTFallback(s: string | undefined | null, fallbackIso: string): string {
    if (s && s.trim() !== '') {
      const v = s.trim();
      return v.includes('T') ? v : v.replace(' ', 'T');
    }
    return fallbackIso;
  }

  private toLocalIso(date: Date): string {
    const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
      date.getHours(),
    )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  /* ===================== Schedule Items ===================== */
  private setScheduleItems() {
    const base = this.filteredLessons || [];
    const uniq = new Map<string, ScheduleItem>();

    for (const lesson of base) {

      const startFallback = this.getLessonDateTime(lesson.day_of_week, lesson.start_time);
      const endFallback = this.getLessonDateTime(lesson.day_of_week, lesson.end_time);

      const start = this.isoWithTFallback(lesson.start_datetime, startFallback);
      const end = this.isoWithTFallback(lesson.end_datetime, endFallback);

      if (!start || !end) continue;

      const startMs = Date.parse(start);
      const endMs = Date.parse(end);

      if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) continue;

      const isPast = startMs < Date.now();

      let cancelBlockReason: string | null = null;

      if (isPast) cancelBlockReason = 'לא ניתן לבטל שיעור שכבר עבר';
      else if (lesson.lesson_type === 'השלמה') cancelBlockReason = 'לא ניתן לבטל שיעור השלמה';
      else if (lesson.status === 'הושלם') cancelBlockReason = 'לא ניתן לבטל שיעור שהושלם';
      else if (lesson.status === 'בוטל') cancelBlockReason = 'השיעור כבר בוטל';
      else if ((lesson as any).hasPendingCancel) cancelBlockReason = 'כבר נשלחה בקשת ביטול לשיעור זה';



      const color = (lesson as any).child_color || this.getColorForChild(lesson.child_id);
      const childLabel = lesson.child_name || this.getChildName(lesson.child_id) || 'ילד';

      let displayTitle = childLabel;

      if ((lesson as any).hasPendingCancel || lesson.status === 'ממתין לאישור') {
        displayTitle = `⏳ ${childLabel} (ממתין לאישור מזכירה)`;
      }

      // שיעור השלמה – תצוגה רגילה עם אייקון
      if (String(lesson.lesson_type) === 'השלמה') {
        displayTitle = `🔁 ${childLabel}`;
      }
      // ביטול אמיתי – תצוגה לפי is_makeup_allowed
      else if (lesson.status === 'בוטל') {
        const mk = (lesson as any).is_makeup_allowed;
        if (mk === true) displayTitle = `🔁 ${childLabel} (להשלמה)`;
        else if (mk === false) displayTitle = `❌ ${childLabel} (לא להשלמה)`;
        else displayTitle = `❌ ${childLabel} (בוטל)`;
      }

      const uid = `${(lesson as any).lesson_id || (lesson as any).id || 'occ'}__${lesson.child_id || 'child'
        }__${start}`;

      if (!uniq.has(uid)) {
        uniq.set(uid, {
          id: uid,
          title: displayTitle,
          start,
          end,
          color,
          status: lesson.status,
          meta: {
            lesson_type: lesson.lesson_type,
            status: lesson.status,

            canCancel: !cancelBlockReason,
            cancelBlockReason,

            hasPendingCancel: (lesson as any).hasPendingCancel,
            is_makeup_allowed: (lesson as any).is_makeup_allowed,

            lesson_id: (lesson as any).lesson_id,
            occur_date: (lesson as any).occur_date,

            child_id: lesson.child_id,
            child_name: lesson.child_name,

            instructor_id: lesson.instructor_id,
            instructor_name: (lesson as any).instructor_name,
          },
        } as unknown as ScheduleItem);
      }
    }

    this.items = Array.from(uniq.values()).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  }

  /* ===================== FullCalendar Click ===================== */

  onEventClick(arg: EventClickArg) {
    const ev = arg.event;
    const ext: any = ev.extendedProps;
    if (ev.start && ev.start.getTime() < Date.now()) {
      this.showToast('לא ניתן לבטל שיעור שכבר עבר');
      return;
    }

    if (ext?.hasPendingCancel) {
      this.showToast('כבר נשלחה בקשת ביטול לשיעור זה');
      return;
    }

    if (String(ext?.lesson_type) === 'השלמה') {
      this.showToast('אי אפשר לבטל שיעור השלמה');
      return;
    }

    if (ext?.status === 'בוטל') {
      this.showToast('השיעור כבר בוטל');
      return;
    }

    if (ext?.status === 'הושלם') {
      this.showToast('לא ניתן לבטל שיעור שהושלם');
      return;
    }

    if (ext?.status === 'ממתין לאישור') {
      this.showToast('כבר קיימת בקשה לשיעור זה');
      return;
    }

    const data: CancelLessonDialogData = {
      lessonId: ext?.lesson_id,
      childName: ext?.child_name ?? ev.title ?? '',
      instructorName: ext?.instructor_name ?? '',
      dateStr: ev.start ? ev.start.toLocaleDateString('he-IL') : '',
      timeStr: ev.start
        ? ev.start.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })
        : '',
      lessonType: ext?.lesson_type ?? '',
      status: ext?.status ?? '',
      canCancel: true,
      isMakeupAllowed: !!ext?.is_makeup_allowed,
    };

    const dialogRef = this.cancelDialog = this.dialog.open(CancelLessonDialogComponent, {
      width: '420px',
      data,
      direction: 'rtl',
    });

    dialogRef.afterClosed().subscribe((result) => {
      this.cancelDialog = undefined;
      if (this.session.closed || !result?.cancelRequested) return;

      const occurDate = ext?.occur_date;
      if (!occurDate) {
        this.ui.alert('לא נמצא תאריך מופע (occur_date)');
        return;
      }

      this.handleCancelRequest(String(ext?.lesson_id), String(result.reason ?? ''), String(occurDate));
    });
  }

  private markLessonAsPendingCancel(lessonId: string) {
    // עדכון מהיר במבנה המקומי (ללא DB) כדי לחסום מיד עוד לחיצות
    this.lessons = this.lessons.map((l: any) =>
      String(l.lesson_id) === String(lessonId) ? { ...l, hasPendingCancel: true } : l,
    );
    this.filterLessons();
    this.setScheduleItems();
  }
  private getCancelRequestErrorMessage(err: any): string {
    const msg = String(
      err?.message ||
      err?.error?.message ||
      err?.details ||
      err?.hint ||
      ''
    ).toLowerCase();

    if (
      msg.includes('already') ||
      msg.includes('cancel') ||
      msg.includes('stale') ||
      msg.includes('updated') ||
      msg.includes('not found') ||
      msg.includes('no rows') ||
      msg.includes('0 rows')
    ) {
      return 'הפעולה לא בוצעה. פרטי השיעור השתנו מאז טעינת המסך. אנא רעננו את הנתונים ונסו שוב.';
    }

    return 'לא ניתן היה לשלוח את בקשת הביטול. אנא רעננו את הנתונים ונסו שוב.';
  }
  private async handleCancelRequest(lessonId: string, reason: string, occurDate: string) {
    try {
      const signal = this.session.lifetime.signal;
      await checked(ensureTenantContextReady(), signal);
      const user = await checked(getCurrentUserData(), signal);
      if (user?.uid !== this.session.context?.uid) return;
      if (!user?.uid) throw new Error('Missing user uid');
      if (!occurDate) throw new Error('Missing occur date');

      const dbc = dbTenant();

      const { error } = await dbc.rpc('parent_request_cancel_lesson', {
        p_requested_by_uid: String(user.uid),
        p_lesson_id: String(lessonId),
        p_occur_date: String(occurDate),
        p_reason: String(reason ?? ''),
      });

      if (this.session.closed) return;
      if (error) throw error;

      this.markLessonAsPendingCancel(lessonId);
      // this.ui.alert('בקשת הביטול נשלחה למזכירה.');
      this.showToast('בקשת הביטול נשלחה למזכירה');
      setTimeout(() => this.refresh(), 300);
    } catch (err: any) {
      if (this.session.closed) return;
      console.error('cancel request error', err);

      const message = this.getCancelRequestErrorMessage(err);

      await this.ui.alert(message, 'לא ניתן לבטל שיעור');

      await this.refresh();
    }
  }

  /* ===================== Misc ===================== */

  onDateClick(_dateIso: string) { }

  print() {
    window.print();
  }

  canCancel(lesson: Lesson) {
    if (lesson.lesson_type === 'השלמה') return false;
    if (lesson.status === 'הושלם' || lesson.status === 'בוטל') return false;
    return true;
  }

  canView(_lesson: Lesson) {
    return true;
  }

  cancelLesson(_lesson: Lesson) {
    // השארתי פונקציה תקינה תחבירית (אם את משתמשת בה במקום הדיאלוג)
    this.ui.confirm({
      title: 'ביטול שיעור',
      message: `האם לבטל את השיעור?`,
      okText: 'כן, לבטל',
      cancelText: 'ביטול',
      showCancel: true,
    });
  }

  viewDetails(_lesson: Lesson) {
    return;
  }

  openCompletionDialog() { }

  statusClass(status: string): string {
    switch (status) {
      case 'אושר':
        return 'status-approved';
      case 'בוטל':
        return 'status-cancelled';
      case 'הושלם':
        return 'status-done';
      case 'ממתין לאישור':
        return 'status-pending';
      default:
        return '';
    }
  }
}
