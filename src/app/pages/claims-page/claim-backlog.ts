import {
  activeJob, claimKey, ClaimKey, collectJobStates, JobState, reportingStage,
} from '../../../../functions/src/automation/clalit-stage';
import type { dbTenant } from '../../services/supabaseClient.service';

export const claimViews = {
  CLALIT: 'claims_lessons_clalit_v',
  MACCABI: 'claims_lessons_maccabi_v',
  MEUHEDET: 'claims_lessons_meuhedet_v',
};
export type HmoTab = keyof typeof claimViews;
export const providerNames: Record<HmoTab, string> = { CLALIT: 'כללית', MACCABI: 'מכבי', MEUHEDET: 'מאוחדת' };
type Db = ReturnType<typeof dbTenant>;

interface Claim extends ClaimKey {
  chargeable: boolean;
  attendance_status: string | null;
  claim_status: string;
  claim_opened: boolean;
  claim_submitted: boolean;
  claim_id?: string | null;
  manually_submitted_at?: string | null;
  display_status?: string;
}

interface Cancellation extends ClaimKey {
  is_billable: boolean | null;
  canceller_role: string | null;
}

export function attended(value: string | null) {
  return ['present', 'arrived', 'attended', 'yes', 'הגיע', 'נכח', 'בוצע'].includes(value?.trim().toLowerCase() ?? '');
}

// Keep this predicate shared with the claims page so a dashboard link opens the same set.
// Eligibility to send (e.g. a valid ID or existing claim number) is a separate check.
export function isOutstanding(row: {
  chargeable: boolean; claimStatus: string; claimSubmitted: boolean; manuallySubmittedAt?: string | null;
  displayStatus: string; isCancellation: boolean; exceptionStatus?: string | null;
  occurrenceBillable?: boolean | null; cancellerRole?: string | null;
}) {
  if (!row.chargeable || row.claimSubmitted || row.manuallySubmittedAt ||
      ['PENDING', 'APPROVED', 'REJECTED'].includes(row.claimStatus) ||
      ['DONE', 'PENDING', 'RUNNING', 'UNCERTAIN'].includes(row.displayStatus)) return false;
  if (row.isCancellation || row.exceptionStatus === 'בוטל') {
    return row.occurrenceBillable === true && (row.cancellerRole == null || row.cancellerRole === 'parent');
  }
  return true;
}

export async function clalitStates(db: Db, revisions: Map<string, string | null>) {
  const states = new Map<string, JobState>();
  if (!revisions.size) return states;
  for (let offset = 0; ; offset += 250) {
    const { data, error } = await db.from('automation_jobs')
      .select('id,status,lessons:payload->lessons,checkpoints:result->checkpoints')
      .eq('provider', 'CLALIT').order('created_at', { ascending: false })
      .order('id', { ascending: false }).range(offset, offset + 249);
    if (error) throw error;
    collectJobStates(data.map((job: { id: string; status: string; lessons: unknown; checkpoints: unknown }) => ({
      id: job.id, status: job.status, payload: { lessons: job.lessons }, result: { checkpoints: job.checkpoints },
    })), revisions, states);
    if (data.length < 250) return states;
  }
}

async function history<T extends ClaimKey>(query: () => ReturnType<ReturnType<Db['from']>['select']>, cutoff: string): Promise<T[]> {
  const rows: T[] = [];
  for (let start = 0; ; start += 1000) {
    const { data, error } = await query().lt('occur_date', cutoff).order('occur_date')
      .order('lesson_id').order('child_id').range(start, start + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

export function groupOutstanding(provider: HmoTab, claims: Claim[], cancellations: Map<string, Cancellation>,
                                 states: Map<string, JobState>) {
  const totals = new Map<string, number>();
  const seen = new Set<string>();
  for (const row of claims) {
    const key = claimKey(row);
    const job = states.get(key);
    const cancellation = cancellations.get(key);
    if (seen.has(key) || activeJob(job) || job?.phase === 'uncertain') continue;
    if (!isOutstanding({
      chargeable: row.chargeable && (provider !== 'MEUHEDET' || attended(row.attendance_status)),
      claimStatus: row.claim_status,
      claimSubmitted: reportingStage(row, job).submitted,
      displayStatus: row.display_status ?? '',
      isCancellation: !!cancellation,
      occurrenceBillable: cancellation?.is_billable, cancellerRole: cancellation?.canceller_role,
    })) continue;
    seen.add(key);
    const month = row.occur_date.slice(0, 7);
    totals.set(month, (totals.get(month) ?? 0) + 1);
  }
  return [...totals].map(([month, count]) => ({
    month, count, provider, name: providerNames[provider], label: month.slice(5) + '/' + month.slice(0, 4),
  }));
}

export async function loadBacklog(db: Db, cutoff: string) {
  const cancellations = history<Cancellation>(() => db.from('lessons_occurrences')
    .select('lesson_id,child_id,occur_date,canceller_role,is_billable')
    .or('is_cancellation.eq.true,status.eq.בוטל'), cutoff)
    .then(rows => new Map(rows.map(row => [claimKey(row), row]))).catch(() => null);
  const providers = Object.keys(claimViews) as HmoTab[];
  const results = await Promise.allSettled(providers.map(async provider => {
    const extra = provider === 'CLALIT' ? 'claim_id,manually_submitted_at' : 'display_status';
    const claims = await history<Claim>(() => db.from(claimViews[provider])
      .select('lesson_id,child_id,occur_date,attendance_status,chargeable,claim_status,claim_opened,claim_submitted,' + extra)
      .eq('chargeable', true).not('claim_submitted', 'is', true), cutoff);
    let states = new Map<string, JobState>();
    if (provider === 'CLALIT' && claims.length) {
      const revisions = new Map<string, string | null>();
      const ids = [...new Set(claims.flatMap(row => row.claim_id ? [row.claim_id] : []))];
      for (let i = 0; i < ids.length; i += 100) {
        const { data, error } = await db.from('lesson_claims').select('id,reporting_revision').in('id', ids.slice(i, i+100));
        if (error) throw error;
        for (const row of data) revisions.set(row.id, row.reporting_revision);
      }
      if (revisions.size !== ids.length) throw new Error('Claim changed while loading');
      states = await clalitStates(db, new Map(claims.map(row =>
        [claimKey(row), revisions.get(row.claim_id ?? '') ?? null])));
    }
    const cancelled = await cancellations;
    if (!cancelled) throw new Error('Unable to verify cancellations');
    return groupOutstanding(provider, claims, cancelled, states);
  }));
  const rows = results.flatMap(result => result.status === 'fulfilled' ? result.value : [])
    .sort((a,b) => a.month.localeCompare(b.month));
  const errors = providers.filter((_, i) => results[i].status === 'rejected').map(p => providerNames[p]);
  return { rows, errors, total: rows.reduce((sum, row) => sum + row.count, 0) };
}
