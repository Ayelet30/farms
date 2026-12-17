import { sameBatch, SavedJob } from './clalit-job-data';
import { randomUUID } from 'node:crypto';
import {
  activeJob, claimKey, ClaimKey, collectJobStates, correctionFields,
  Correction, JobState, reportingStage, validClaimNumber,
} from './clalit-stage';

export type ClaimChange = ClaimKey & {
  claimId: string | null;
  revision: string | null;
  status: string;
  jobId: string | null;
  phase: string | null;
  number?: string;
};

export async function loadStages(db: any, rows: any[]) {
  const revisions = new Map<string, string | null>();
  const ids = rows.map(row => row.claim_id).filter(Boolean);
  if (ids.length) {
    const { data, error } = await db.from('lesson_claims').select('id,reporting_revision').in('id', ids);
    if (error) throw error;
    for (const claim of data) revisions.set(claim.id, claim.reporting_revision);
  }
  const byKey = new Map<string, string | null>();
  for (const row of rows) {
    if (row.claim_id && !revisions.has(row.claim_id)) throw new Error('Claim no longer exists');
    byKey.set(claimKey(row), revisions.get(row.claim_id) ?? null);
  }

  const states = new Map<string, JobState>();
  let batchKey: string | undefined;
  const latestJobs = new Map<string, SavedJob>();
  for (let offset = 0; ; offset += 250) {
    const { data, error } = await db.from('automation_jobs').select('id,status,request_key,payload,result')
      .eq('provider', 'CLALIT').order('created_at', { ascending: false })
      .order('id', { ascending: false }).range(offset, offset + 249);
    if (error) throw error;
    collectJobStates(data, byKey, states);
    // Reuse this newest-first scan for keys generated before a claim was opened.
    for (const job of data as SavedJob[]) {
      if (!Array.isArray(job.payload?.lessons)) continue;
      if (!batchKey && sameBatch(job, byKey)) batchKey = job.request_key;
      for (const lesson of job.payload.lessons) {
        const key = claimKey(lesson);
        if (states.get(key)?.jobId === job.id) latestJobs.set(key, job);
      }
    }
    if (data.length < 250) break;
  }
  return { revisions: byKey, states, batchKey, latestJobs };
}

function writeFailure(error: { code?: string; message?: string } | null, action: Correction, updating: boolean) {
  if (error?.message?.includes('claim_job_active')) return 'יש משימה פעילה בכללית';
  if (error?.message?.includes('claim_approved')) return 'התביעה כבר אושרה';
  if (!error || error.code === '23505' || error.message?.includes('claim_stage_changed')) {
    return 'הרשומה השתנתה. יש לרענן ולבדוק';
  }

  // PostgreSQL details can contain the whole claim. Only report diagnostic identifiers.
  const code = /^(?:[A-Z0-9]{5}|PGRST\d{3})$/.test(error.code ?? '') ? error.code : undefined;
  const constraint = error.message?.match(/constraint "([a-z_][a-z_0-9]*)"/i)?.[1];
  console.error('Clalit correction failed', { action, operation: updating ? 'update' : 'insert', code, constraint });
  const message = code === '23514' ? 'נתוני התביעה אינם תואמים לשלב שנבחר' :
    code === '42501' ? 'אין הרשאה לעדכן את התביעה' :
    code === '23502' ? 'חסר שדה חובה בתביעה' : 'שמירת השינוי נכשלה';
  return code ? `${message} (${code})` : message;
}

// Only local writes. This code path never creates a job or calls the portal.
export async function correctClaims(db: any, changes: ClaimChange[], action: Correction, uid: string) {
  const rows = new Map<string, any>();
  const ambiguous = new Set<string>();
  const { data, error } = await db.from('claims_lessons_clalit_v').select('*')
    .in('lesson_id', [...new Set(changes.map(x => x.lesson_id))])
    .in('occur_date', [...new Set(changes.map(x => x.occur_date))]);
  if (error) throw error;
  const wanted = new Set(changes.map(claimKey));
  // lesson_claims is keyed by lesson/date/funder, without a child field.
  // A shared claim must not be changed on behalf of a different child.
  const owners = new Map<string, string>();
  for (const row of data) {
    const key = claimKey(row);
    const target = row.claim_id || [row.lesson_id, row.occur_date, row.funding_source_id].join('/');
    const other = owners.get(target);
    if (other && other !== key) {
      ambiguous.add(other);
      ambiguous.add(key);
    }
    owners.set(target, key);
    if (!wanted.has(key)) continue;
    if (rows.has(key)) ambiguous.add(key);
    rows.set(key, row);
  }
  const { revisions, states } = await loadStages(db, [...rows.values()]);
  const results = [];
  for (const change of changes) {
    const key = claimKey(change);
    const row = rows.get(key);
    const job = states.get(key);
    const reject = (message: string) => results.push({ key, ok: false, message });
    if (!row?.funding_source_id || ambiguous.has(key)) {
      reject('לא נמצא שיעור יחיד עם גורם מימון מתאים');
      continue;
    }
    if (activeJob(job) || row.claim_status === 'APPROVED') {
      reject('התביעה אושרה או נמצאת בתהליך דיווח');
      continue;
    }
    if ((row.claim_id ?? null) !== change.claimId || revisions.get(key) !== change.revision ||
        (row.claim_status ?? 'NONE') !== change.status || (job?.jobId ?? null) !== change.jobId ||
        (job?.phase ?? null) !== change.phase) {
      reject('מצב התביעה השתנה. יש לבדוק שוב לפני העדכון');
      continue;
    }
    const stage = reportingStage(row, job);
    const number = action === 'opened' ? String(change.number ?? '').trim() : stage.number;
    if (action === 'opened' && !validClaimNumber(number)) {
      reject('חסר מספר תביעה תקין');
      continue;
    }
    if (action === 'manual' && row.manually_submitted_at && row.claim_status !== 'REJECTED') {
      reject('התביעה כבר סומנה כדיווח ידני');
      continue;
    }
    try {
      const fields = correctionFields(action, number, uid, randomUUID(), new Date().toISOString());
      let write;
      if (row.claim_id) {
        let query = db.from('lesson_claims').update({ ...fields, status: 'PENDING' })
          .eq('id', row.claim_id).eq('lesson_id', row.lesson_id)
          .eq('occur_date', row.occur_date).eq('funding_source_id', row.funding_source_id);
        query = change.revision ? query.eq('reporting_revision', change.revision) : query.is('reporting_revision', null);
        // PostgREST rejects the OR filter on this PATCH (42703). Match the
        // exact value read above, before null was normalized to NONE for the UI.
        query = row.claim_status == null
          ? query.is('claim_status', null)
          : query.eq('claim_status', row.claim_status);
        write = await query.select('id').maybeSingle();
      } else {
        write = await db.from('lesson_claims').insert({
          ...fields, id: randomUUID(), status: 'PENDING', lesson_id: row.lesson_id,
          occur_date: row.occur_date, funding_source_id: row.funding_source_id,
        }).select('id').single();
      }
      if (write.error || !write.data) {
        reject(writeFailure(write.error, action, Boolean(row.claim_id)));
      } else {
        results.push({ key, ok: true });
      }
    } catch {
      reject('לא התקבל אישור לשמירה. יש לרענן ולבדוק');
    }
  }
  return results;
}
