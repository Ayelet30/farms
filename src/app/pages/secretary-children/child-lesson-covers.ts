export interface Cover {
  lesson_id: string;
  occur_date: string;
  original_instructor_id: string;
  start_time: string;
  end_time: string;
  external_substitutes: { full_name: string } | null;
}

// Use the effective date and hours, including a MOVE within the same day.
// Never apply a series-wide substitute or a stale assignment.
export function matchLessonCovers(covers: Cover[], rows: readonly {
  lesson_id: string; occur_date: string; instructor_id: string;
  start_time: string; end_time: string; is_cancellation?: boolean;
}[]): Map<string, string> {
  const byKey = new Map<string, typeof rows[number] | null>();
  for (const row of rows) {
    if (!row.lesson_id || row.is_cancellation) continue;
    const key = row.lesson_id + '_' + row.occur_date;
    byKey.set(key, byKey.has(key) ? null : row);
  }
  const names = new Map<string, string>();
  for (const cover of covers) {
    const key = cover.lesson_id + '_' + cover.occur_date;
    const lesson = byKey.get(key);
    if (!lesson || lesson.instructor_id !== cover.original_instructor_id ||
        lesson.start_time !== cover.start_time || lesson.end_time !== cover.end_time) continue;
    const name = cover.external_substitutes?.full_name?.trim();
    if (!name || names.has(key)) throw new Error('Missing or ambiguous substitute');
    names.set(key, name);
  }
  return names;
}
