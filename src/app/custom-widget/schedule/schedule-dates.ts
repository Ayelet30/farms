export function dateKey(d: Date): string {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-');
}

export function localDay(value: unknown): Date | undefined {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return;
  const day = new Date(value + 'T00:00:00');
  return dateKey(day) === value ? day : undefined;
}

export function shiftMonth(day: Date, by: number): Date {
  const last = new Date(day.getFullYear(), day.getMonth() + by + 1, 0);
  last.setDate(Math.min(day.getDate(), last.getDate()));
  return last;
}

export function offsetDate(day: Date, days: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
}

export function staffPeriod(anchor: Date, month: boolean) {
  const first = month ? new Date(anchor.getFullYear(), anchor.getMonth(), 1)
                      : offsetDate(anchor, -anchor.getDay());
  const last = month ? new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0)
                     : offsetDate(first, 6);
  const title = month
    ? first.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })
    : new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'short', year: 'numeric' })
        .formatRange(first, last);
  return { start: dateKey(first), end: dateKey(last), title };
}

// Split approved intervals at local midnight. An end at midnight belongs to the preceding day.
export function absenceDays(fromTs: string, toTs: string, allDay: boolean, start: string, end: string) {
  const from = new Date(fromTs);
  const to = new Date(toTs);
  const rows = [];
  if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || to < from) return [];
  const first = dateKey(from);
  const last = dateKey(to > from ? new Date(to.getTime() - 1) : to);
  for (let d = new Date((first < start ? start : first) + 'T00:00:00'); ; d = offsetDate(d, 1)) {
    const day = dateKey(d);
    if (day > last || day > end || !Number.isFinite(d.getTime())) break;
    const startTime = day === first ? from.toTimeString().slice(0, 5) : '00:00';
    const endTime = day === dateKey(to) ? to.toTimeString().slice(0, 5) : '23:59';
    rows.push({
      request_date: day, all_day: allDay,
      start_time: allDay ? null : startTime, end_time: allDay ? null : endTime,
    });
  }
  return rows;
}
