import { HttpsError } from 'firebase-functions/v2/https';
import type { SupabaseClient } from '@supabase/supabase-js';
import { resolveRecipientUids, type AudienceChild, type AudienceRule } from './resolve-recipients';

export const FARM = 'bereshit_farm';
type Db = ReturnType<SupabaseClient['schema']>;
type Row = Record<string, unknown>;
type Page = PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;
export type Recipient = { uid: string; name: string; emails: string[] };

export async function pages(query: (from: number, to: number) => Page): Promise<Row[]> {
  const result: Row[] = [];
  for (let offset = 0; ; offset += 200) {
    const { data, error } = await query(offset, offset + 199);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Row[];
    result.push(...rows);
    if (rows.length < 200) return result;
  }
}

function invalid(): never {
  throw new HttpsError('invalid-argument', 'יש לבדוק את תנאי הסינון.');
}

function id(value: unknown): value is string {
  return typeof value === 'string' && /^[\w-]{1,128}$/.test(value);
}

export function parseRules(input: unknown): AudienceRule[] {
  if (!Array.isArray(input) || !input.length || input.length > 20) invalid();
  return input.map((item): AudienceRule => {
    if (!item || (item.join !== 'and' && item.join !== 'or')) invalid();
    const join = item.join as 'and' | 'or';
    switch (item.kind) {
      case 'activeChild':
      case 'missingSignedIntake':
        return { kind: item.kind, join };
      case 'missingReferral':
        if (!id(item.fundId)) invalid();
        return { kind: item.kind, join, fundId: item.fundId };
      case 'lesson': {
        const { date, instructorIds } = item;
        if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) invalid();
        const dt = new Date(date);
        if (!Number.isFinite(dt.getTime()) || dt.toISOString().slice(0, 10) !== date) invalid();
        if (!Array.isArray(instructorIds) || !instructorIds.length ||
            instructorIds.length > 100 || !instructorIds.every(id)) invalid();
        return { kind: item.kind, join, date, instructorIds: [...new Set<string>(instructorIds)] };
      }
      default: return invalid();
    }
  });
}

const weekdays = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const approved = new Set(['active', 'approved', 'אושר', 'מאושר']);
const seriesTypes = new Set(['סידרה', 'סדרה', 'SERIES']);

function todayInIsrael(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: string) => parts.find(value => value.type === type)?.value;
  return [part('year'), part('month'), part('day')].join('-');
}

function activeSeriesMissingReferral(row: Row, today: string): boolean {
  if (!seriesTypes.has(String(row.lesson_type ?? '').trim().toUpperCase()) ||
      !approved.has(String(row.status ?? '').trim().toLowerCase())) return false;

  const anchor = String(row.anchor_week_start ?? '').slice(0, 10);
  const end = String(row.series_end_date ?? '').slice(0, 10);
  const weekday = weekdays.indexOf(String(row.day_of_week ?? ''));
  const start = anchor ? new Date(anchor) : null;
  if (start) start.setUTCDate(start.getUTCDate() + Math.max(0, weekday));
  if (start && start.toISOString().slice(0, 10) > today || end && end < today) return false;

  const history = Array.isArray(row.payment_docs_history) ? row.payment_docs_history : [];
  const url = String(row.payment_docs_url ?? '').trim();
  const savedInHistory = url && history.some(doc => String(doc?.url ?? '').trim() === url);
  if (url && !savedInHistory) return false;
  return !history.some(doc => String(doc?.url ?? '').trim() && (!doc.validUntil || doc.validUntil >= today));
}

function fullName(row: Row): string {
  return [row.first_name, row.last_name].filter(Boolean).join(' ').trim();
}

export async function options(db: Db) {
  const [instructors, funds] = await Promise.all([
    pages((from, to) => db.from('instructors').select('id_number,first_name,last_name')
      .order('id_number').range(from, to)),
    pages((from, to) => db.from('funding_sources').select('id,name').eq('is_active', true)
      .eq('is_system', true).order('id').range(from, to)),
  ]);
  return {
    instructors: instructors.map(row => ({ id: String(row.id_number), name: fullName(row) })),
    funds: funds.map(row => ({ id: String(row.id), name: String(row.name ?? '') })),
  };
}

export async function audience(db: Db, rules: AudienceRule[], signedIntakeColumn: string): Promise<Recipient[]> {
  const signedRequested = rules.some(rule => rule.kind === 'missingSignedIntake');
  if (signedRequested && !/^[a-z][a-z0-9_]*$/.test(signedIntakeColumn)) {
    throw new HttpsError('failed-precondition', 'סינון לפי אינטייק חתום דורש הגדרת שדה חתימה.');
  }

  const dates = [...new Set(rules.flatMap(rule => rule.kind === 'lesson' ? [rule.date] : []))];
  const [children, occurrences, series, signedDocs] = await Promise.all([
    pages((from, to) => db.from('children').select('child_uuid,parent_uid,status,funding_source_id')
      .not('parent_uid', 'is', null).order('child_uuid').range(from, to)),
    dates.length ? pages((from, to) => db.from('lessons_occurrences').select('*')
      .in('occur_date', dates).order('occur_date').order('lesson_id').order('child_id').range(from, to)) : [],
    rules.some(rule => rule.kind === 'missingReferral')
      ? pages((from, to) => db.from('lessons')
        .select('id,child_id,lesson_type,status,day_of_week,anchor_week_start,series_end_date,payment_docs_history,payment_docs_url')
        .in('lesson_type', [...seriesTypes]).order('id').range(from, to)) : [],
    signedRequested ? pages((from, to) => db.from('child_documents').select('id,child_id')
      .eq('document_type', 'INTAKE').not(signedIntakeColumn, 'is', null).order('id').range(from, to)) : [],
  ]);
  const today = todayInIsrael();
  const signedIds = new Set(signedDocs.map(doc => String(doc.child_id)));
  const missingReferral = new Set(series.filter(row => activeSeriesMissingReferral(row, today))
    .map(row => String(row.child_id)));
  const byChild = new Map<string, AudienceChild['occurrences']>();
  for (const row of occurrences) {
    const childId = String(row.child_id);
    const status = String(row.status ?? row.lesson_status ?? '').trim().toLowerCase();
    const entries = byChild.get(childId) ?? [];
    entries.push({
      date: String(row.occur_date).slice(0, 10),
      instructorId: String(row.effective_instructor_id ?? row.instructor_id ?? row.instructor_id_number ?? ''),
      cancelled: Boolean(row.is_cancellation || row.canceled_at ||
        /cancel|בוטל|מבוטל/.test(status)),
    });
    byChild.set(childId, entries);
  }

  const uids = resolveRecipientUids(children.map(row => ({
    parentUid: String(row.parent_uid),
    active: String(row.status ?? '').trim().toLowerCase() === 'active',
    fundId: row.funding_source_id == null ? null : String(row.funding_source_id),
    hasSignedIntake: signedIds.has(String(row.child_uuid)),
    hasActiveSeriesMissingReferral: missingReferral.has(String(row.child_uuid)),
    occurrences: byChild.get(String(row.child_uuid)) ?? [],
  })), rules);
  const parents: Row[] = [];
  for (let i = 0; i < uids.length; i += 100) {
    const batch = uids.slice(i, i + 100);
    parents.push(...await pages((from, to) => db.from('parents')
      .select('uid,first_name,last_name,email,secondary_email')
      .in('uid', batch).order('uid').range(from, to)));
  }
  return parents.map(row => ({
    uid: String(row.uid),
    name: fullName(row) || 'הורה',
    emails: [...new Set([row.email, row.secondary_email].map(email => String(email ?? '').trim())
      .filter(email => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)))],
  })).sort((a, b) => a.name.localeCompare(b.name, 'he') || a.uid.localeCompare(b.uid));
}
