export const flagColumns = 'id,lesson_id,occur_date,status,is_makeup_allowed,is_billable';
export type Flag = 'is_billable' | 'is_makeup_allowed';
export type CancellationSource = 'parent' | 'farm' | 'unknown';
type CancellationEvidence = { canceller_role?: string | null; note?: string | null };
type CancellationOverride = ExceptionFlags & { source?: CancellationSource };
export interface ExceptionFlags {
  id: string;
  lesson_id: string;
  occur_date: string;
  status: string;
  is_makeup_allowed: boolean | null;
  is_billable: boolean | null;
}

interface Occurrence {
  lesson_id: string;
  occur_date: string;
  original_occur_date?: string | null;
  status: string;
  is_cancellation?: boolean;
  canceller_role?: string | null;
  is_billable?: boolean | null;
  is_makeup_allowed?: boolean | null;
}

function datesOf(row: Occurrence) {
  const date = row.occur_date.slice(0, 10);
  const original = row.original_occur_date?.slice(0, 10);
  return original && original !== date ? [original, date] : [date];
}

function cancellationSource(row: Occurrence, saved: CancellationEvidence): CancellationSource {
  const role = saved.canceller_role;
  if (!role || (row.canceller_role && row.canceller_role !== role)) return 'unknown';

  // Exact markers from register-instructor-absence, availability and the
  // farm-day SQL contract. A staff role or coincident absence alone is ambiguous.
  const note = saved.note?.trim() ?? '';
  const farmMarker = [
    'בוטל עקב היעדרות מדריך', 'בוטל עקב חופש מדריך',
    'בוטל עקב הפיכת מדריך ללא פעיל', 'בוטל בעקבות שינוי זמינות מדריך',
  ].includes(note) || /^בוטל עקב יום (השבתה|מיוחד) בחווה: /.test(note);

  // Both parent approval and secretary-cancel-occurrence-and-notify write
  // 'parent' as the business origin, even when the operator is a secretary.
  if (role === 'parent') return farmMarker ? 'unknown' : 'parent';
  if (role === 'farm' || (farmMarker && (role === 'secretary' || role === 'instructor'))) return 'farm';
  return 'unknown';
}

// Some versions of lessons_occurrences project farm closure defaults even
// after a secretary has saved an exception. Read the persisted flags as well.
export async function loadCancellationOverrides(
  db: any, rows: Occurrence[], { includeSource = false } = {},
): Promise<Map<Occurrence, CancellationOverride>> {
  const cancellations = rows.filter(r => r.is_cancellation || ['בוטל', 'מבוטל'].includes(r.status));
  const ids = [...new Set(cancellations.map(r => r.lesson_id))];
  const records = new Map<string, ExceptionFlags & CancellationEvidence>();
  const columns = includeSource ? flagColumns + ',canceller_role,note' : flagColumns;
  const ambiguous = new Set<string>();
  if (includeSource && ids.length) {
    // A moved date can also be a different occurrence's source in the same series.
    const seen = new Set<string>();
    for (const row of rows) {
      if (!row.lesson_id || !row.occur_date) continue;
      for (const date of datesOf(row)) {
        const key = row.lesson_id + ':' + date;
        if (seen.has(key)) ambiguous.add(key);
        seen.add(key);
      }
    }
  }
  const dates = cancellations.flatMap(datesOf).sort();
  for (let i = 0; i < ids.length; i += 80) {
    let offset = 0;
    for (;;) {
      const { data, error, count } = await db.from('lesson_occurrence_exceptions')
        .select(columns, { count: 'exact' }).in('lesson_id', ids.slice(i, i + 80))
        .gte('occur_date', dates[0]).lte('occur_date', dates[dates.length - 1])
        .order('id').range(offset, offset + 499);
      if (error) {
        // Retain the original projection on farms without access to the optional fields.
        if (includeSource && ['42501', '42703', 'PGRST204'].includes(error.code)) {
          return loadCancellationOverrides(db, rows);
        }
        throw error;
      }
      for (const item of data ?? []) {
        const key = item.lesson_id + ':' + item.occur_date;
        if (includeSource && records.has(key)) ambiguous.add(key);
        records.set(key, item);
      }
      offset += data?.length ?? 0;
      if (!data?.length || (count == null ? data.length < 500 : offset >= count)) break;
    }
  }
  const overrides = new Map<Occurrence, CancellationOverride>();
  for (const row of cancellations) {
    const matches = datesOf(row).map(date => records.get(row.lesson_id + ':' + date)).filter(Boolean);
    const item = matches[0];
    if (matches.length !== 1 || item?.status !== 'בוטל') continue;
    row.is_billable = item.is_billable ?? row.is_billable;
    row.is_makeup_allowed = item.is_makeup_allowed ?? row.is_makeup_allowed;
    if (includeSource) {
      const { note, canceller_role, ...flags } = item;
      const source = ambiguous.has(item.lesson_id + ':' + item.occur_date)
        ? 'unknown' : cancellationSource(row, { note, canceller_role });
      overrides.set(row, { ...flags, source });
    } else {
      overrides.set(row, item);
    }
  }
  return overrides;
}

export async function saveOccurrenceFlag(db: any, row: Occurrence, childId: string,
  previous: ExceptionFlags | null, field: Flag, value: boolean, stillSelected: () => boolean,
): Promise<ExceptionFlags> {
  const stale = () => new Error('פרטי המופע השתנו או שאינם חד־משמעיים. יש לרענן את הרשימה.');
  const dates = datesOf(row);
  if (!row.lesson_id || !childId || typeof value !== 'boolean') throw stale();
  const { data: current, error } = await db.from('lessons_occurrences')
    .select('status,original_occur_date,is_cancellation,is_makeup_allowed,is_billable')
    .eq('lesson_id', row.lesson_id).eq('child_id', childId).eq('occur_date', row.occur_date).maybeSingle();
  if (error) throw error;
  if (!current || (current.original_occur_date?.slice(0, 10) || row.occur_date) !== dates[0]) throw stale();
  const cancelled = row.is_cancellation || ['בוטל', 'מבוטל'].includes(row.status);
  const status = cancelled ? 'בוטל' : row.status;
  if (!['בוטל', 'אושר', 'ממתין לאישור'].includes(status) ||
      (cancelled ? !['בוטל', 'מבוטל'].includes(current.status)
                 : current.status !== status || current.is_cancellation)) throw stale();

  const lookup = await db.from('lesson_occurrence_exceptions').select(flagColumns)
    .eq('lesson_id', row.lesson_id).in('occur_date', dates).maybeSingle();
  if (lookup.error) throw lookup.error;
  if (!stillSelected()) throw stale();
  const existing: ExceptionFlags | null = lookup.data;
  const table = db.from('lesson_occurrence_exceptions');
  let write;
  if (existing) {
    if (existing.status !== status || (previous && (existing.id !== previous.id ||
        existing.occur_date !== previous.occur_date)) || (cancelled && !previous)) throw stale();
    const expected = previous ? previous[field] : row[field];
    if (expected !== existing[field]) throw stale();
    const update = table.update({ [field]: value }).eq('id', existing.id)
      .eq('lesson_id', row.lesson_id).eq('occur_date', existing.occur_date).eq('status', status);
    write = expected == null ? update.is(field, null) : update.eq(field, expected);
  } else {
    if (previous) throw stale();
    const billable = field === 'is_billable' ? value : current.is_billable;
    const allowed = field === 'is_makeup_allowed' ? value : current.is_makeup_allowed;
    if (typeof billable !== 'boolean' || typeof allowed !== 'boolean') throw stale();
    // Plain INSERT: a concurrent creation must conflict rather than overwrite.
    write = table.insert({
      lesson_id: row.lesson_id, occur_date: dates[0], status,
      is_billable: billable, is_makeup_allowed: allowed,
    });
  }
  const saved = await write.select(flagColumns).maybeSingle();
  if (saved.error) throw saved.error;
  const data = saved.data;
  if (!data || data[field] !== value || data.status !== status ||
      data.lesson_id !== row.lesson_id || data.occur_date !== (existing?.occur_date ?? dates[0]) ||
      (existing && data.id !== existing.id)) throw stale();
  return data;
}
