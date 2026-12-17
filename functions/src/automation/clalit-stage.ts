// Shared by the claims screen and the job builder. A correction starts a new
// revision. Old receipts remain in the job history but do not drive this revision.
export type ClaimKey = { lesson_id: string; occur_date: string; child_id: string };
export type Correction = 'manual' | 'opened' | 'reset';

export function claimKey(row: ClaimKey): string {
  return `${row.lesson_id}__${row.occur_date}__${row.child_id}`;
}

export type JobState = {
  jobId: string;
  status: string;
  phase: string | null;
  number: string | null;
  note: string | null;
  missingInvoice: boolean;
};

export function activeJob(state?: JobState): boolean {
  return state?.status === 'pending' || state?.status === 'running';
}

// Pages arrive newest first. An active job always blocks changes. A confirmed
// receipt takes precedence over failed attempts within the same revision.
export function collectJobStates(
  jobs: readonly any[], revisions: Map<string, string | null>, states: Map<string, JobState>,
): void {
  for (const job of jobs) {
    if (!Array.isArray(job.payload?.lessons)) continue;
    for (const lesson of job.payload.lessons) {
      const key = claimKey(lesson);
      if (!revisions.has(key)) continue;
      const cp = job.result?.checkpoints?.[key];
      const state: JobState = {
        jobId: job.id, status: job.status, phase: cp?.phase ?? null,
        number: cp?.claimNumber || lesson.claim_number || null,
        note: cp?.error ?? null, missingInvoice: lesson.reporting_status === 'missing_invoice',
      };
      if (!activeJob(state) && (lesson.reporting_revision ?? null) !== revisions.get(key)) continue;
      const previous = states.get(key);
      if (activeJob(previous)) continue;
      if (previous && !activeJob(state)) {
        if (previous.phase === 'payment_sent') continue;
        if (state.phase !== 'payment_sent') {
          // A later failed attempt must not lose an earlier opened number.
          if (!previous.number && state.number) previous.number = state.number;
          continue;
        }
      }
      states.set(key, state);
    }
  }
}

export function validClaimNumber(value: string): boolean {
  return /^\d{1,20}$/.test(value);
}

export function reportingStage(row: {
  claim_status: string; claim_submitted: boolean; claim_opened: boolean;
  clalit_claim_number?: string | null; manually_submitted_at?: string | null;
}, job?: JobState) {
  const number = String(job?.number || row.clalit_claim_number || '').trim();
  const status = row.claim_status;
  const submitted = Boolean(row.claim_submitted || row.manually_submitted_at ||
    status === 'PENDING' || status === 'APPROVED' || job?.phase === 'payment_sent');
  const opened = Boolean(submitted || row.claim_opened || number ||
    status === 'OPENED_NOT_SUBMITTED' || job?.phase === 'claim_opened');
  const blocked = activeJob(job) || submitted || status === 'REJECTED' ||
    job?.phase === 'uncertain' || (opened && !validClaimNumber(number));
  return { number, submitted, opened, blocked };
}

export function correctionFields(action: Correction, number: string, uid: string, revision: string, now: string) {
  if (action === 'opened' && !validClaimNumber(number)) throw new Error('נדרש מספר תביעה תקין');
  return {
    claim_status: action === 'manual' ? 'PENDING' : action === 'opened' ? 'OPENED_NOT_SUBMITTED' : 'NONE',
    claim_opened: action !== 'reset',
    claim_submitted: action === 'manual',
    manually_submitted_at: action === 'manual' ? now : null,
    clalit_claim_number: action === 'reset' ? null : number || null,
    reporting_revision: revision,
    reporting_corrected_by: uid,
    reporting_corrected_at: now,
  };
}

export function resumeFields(number: string | null) {
  return {
    claim_number: number || null,
    claim_phase: number ? 'claim_opened' : 'not_started',
    payment_phase: 'not_started',
  };
}
