import { claimKey, ClaimKey, JobState, reportingStage } from './clalit-stage';

type Series = { id: string; child_id: string; payment_docs_url: string | null };

// The child card marks a document current by equality with lessons.payment_docs_url.
// History, upload time and the filename are not selection criteria.
export function seriesReferral(
  selection: ClaimKey, series: Series[], storageOrigin: string, makeupFor?: string | null,
): string | null {
  const find = (id: string) => series.filter(row => row.child_id === selection.child_id && row.id === id);
  let matches = find(selection.lesson_id);
  if (!matches.length && makeupFor) matches = find(makeupFor);
  if (matches.length !== 1) return null;

  const row = matches[0];
  const value = row.payment_docs_url?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.origin !== storageOrigin || url.username || url.password || url.hash) return null;
    const match = /^\/storage\/v1\/object\/(?:public|sign)\/referrals\/(.+)$/.exec(url.pathname);
    if (!match) return null;
    const parts = match[1].split('/').map(decodeURIComponent);
    if (parts.some(part => !part || /[\\/%?#\x00-\x1f]/.test(part) || part === '.' || part === '..')) return null;
    const filename = parts[parts.length - 1];
    if (!/^.+\.(?:pdf|png|jpe?g|webp)$/i.test(filename)) return null;

    // Current and legacy series uploads, plus referrals attached at booking.
    const [folder, owner] = parts;
    const belongs = folder === 'series-referrals' && (
      (parts.length === 3 && owner === row.id) ||
      (parts.length === 2 && filename.startsWith(row.id + '-'))
    ) || (folder === 'referrals' && parts.length === 3 && owner === selection.child_id);
    return belongs ? value : null;
  } catch {
    return null;
  }
}

type SavedLesson = ClaimKey & {
  child_id_number?: string;
  reporting_revision?: string | null;
  claim_number?: string | null;
  claim_opened?: boolean;
  claim_submitted?: boolean;
  claim_phase?: string;
  payment_phase?: string;
};
type Checkpoint = {
  phase?: string;
  claimNumber?: string | null;
  claim_number?: string | null;
  claimOpened?: boolean;
  claim_opened?: boolean;
  error?: string;
  stage?: string;
  code?: string;
};
type LessonResult = Partial<ClaimKey> & Checkpoint & {
  lessonKey?: string;
  status?: string;
  lessonId?: string;
  occurDate?: string;
  childId?: string;
};

export type SavedJob = {
  id: string;
  status: string;
  request_key: string;
  payload: { lessons: SavedLesson[] };
  result: {
    checkpoints?: Record<string, Checkpoint>;
    lessonResults?: LessonResult[];
    retryHistory?: unknown[];
    summary?: { unknownCount?: number };
  } | null;
};

// Request keys in older jobs may include the original claim number. Match the
// exact occurrence set in the same reporting revision, including every child.
export function sameBatch(job: SavedJob, revisions: Map<string, string | null>): boolean {
  const lessons = job.payload?.lessons;
  return Array.isArray(lessons) && lessons.length === revisions.size &&
    new Set(lessons.map(claimKey)).size === revisions.size &&
    lessons.every(lesson => revisions.get(claimKey(lesson)) === (lesson.reporting_revision ?? null));
}

function resultKey(row: LessonResult): string | undefined {
  if (row.lessonKey) return row.lessonKey;
  const lesson_id = row.lesson_id ?? row.lessonId;
  const child_id = row.child_id ?? row.childId;
  const occur_date = row.occur_date ?? row.occurDate;
  return lesson_id && child_id && occur_date ? claimKey({ lesson_id, child_id, occur_date }) : undefined;
}

function hasClaimEvidence(row: LessonResult): boolean {
  return !!(row.claimNumber || row.claim_number || row.claimOpened || row.claim_opened ||
    ['unknown', 'uncertain', 'success', 'claim_opened', 'payment_sent'].includes(row.status ?? '') ||
    ['unknown', 'uncertain', 'claim_opened', 'payment_sent'].includes(row.phase ?? ''));
}

function openingValidationFailed(cp: Checkpoint, details: LessonResult[]): boolean {
  if (cp.phase !== 'failed') return false;
  const text = [cp.stage, cp.code, cp.error, ...details.flatMap(row => [row.stage, row.code, row.error])]
    .join(' ').toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (/payment|submit|invoice|timeout|unknown|uncertain|הגשה|תשלום|חשבונית|לא ודאי/.test(text)) return false;
  const opening = /\b(?:open(?:ing)?(?: the)? claim|claim open(?:ing)?|openclaim)\b|פתיחת (?:ה)?תביעה/.test(text) ||
    [cp, ...details].some(row => row.stage === 'open');
  const validation = /\b(?:validation (?:failed|failure|error)|failed (?:to validate|validation)|invalid (?:id|identity|gov id))\b/.test(text) ||
    /(?:כשל|שגיא[הת]|נכשל)(?: ב| )(?:אימות|ולידציה)|(?:אימות|ולידציה).{0,30}נכשל|(?:תעודת (?:ה)?זהות|ת["״]?ז).{0,15}(?:לא תקי|שגוי)/.test(text);
  return opening && validation;
}

export function checkIdentity(
  job: SavedJob,
  key: string,
  currentId: string,
  stage: ReturnType<typeof reportingStage>,
  state?: JobState,
): boolean {
  const old = job.payload.lessons.find(lesson => claimKey(lesson) === key);
  if (!old) throw Object.assign(new Error('לא נמצאה התאמה לשיעור במשימה הקיימת.'), { status: 409 });
  const normalize = (value: unknown) => String(value ?? '').trim().replace(/[\s-]/g, '');
  const previousId = normalize(old.child_id_number);
  if (previousId && previousId === normalize(currentId)) return false;

  const cp = job.result?.checkpoints?.[key];
  const results = Array.isArray(job.result?.lessonResults) ? job.result.lessonResults : [];
  const details = results.filter(row => resultKey(row) === key);
  // Do not use array order to assign a receipt or an unknown outcome to a child.
  const unassignedEvidence = results.some(row => hasClaimEvidence(row) &&
    !job.payload.lessons.some(lesson => claimKey(lesson) === resultKey(row)));
  const uncertain = state?.phase === 'uncertain' || unassignedEvidence ||
    Number(job.result?.summary?.unknownCount ?? 0) > results.filter(row => row.status === 'unknown').length;
  const risk = stage.opened || uncertain || old.claim_number || old.claim_opened || old.claim_submitted ||
    (old.claim_phase && !['failed', 'not_started'].includes(old.claim_phase)) ||
    (old.payment_phase && old.payment_phase !== 'not_started') ||
    (cp && (cp.phase !== 'failed' || hasClaimEvidence(cp))) || details.some(hasClaimEvidence);
  if (risk) {
    throw Object.assign(new Error('תעודת הזהות השתנתה או אינה ניתנת לאימות. יש לבדוק את התביעה הקיימת ואת מצב ההגשה בכללית לפני דיווח חוזר.'), { status: 409 });
  }
  return !!previousId && !!cp && openingValidationFailed(cp, details);
}

export function refreshedResult(
  existing: SavedJob | undefined, opened: Record<string, Checkpoint>, reset: Set<string>,
) {
  const result = existing?.result ?? {};
  const checkpoints = { ...opened, ...result.checkpoints };
  const archived: Record<string, Checkpoint> = {};
  for (const key of reset) {
    if (!checkpoints[key]) continue;
    archived[key] = checkpoints[key];
    delete checkpoints[key];
  }
  if (!Object.keys(archived).length) return { ...result, checkpoints };
  return {
    ...result, checkpoints,
    retryHistory: [...(result.retryHistory ?? []), {
      reason: 'corrected_id_after_open_validation', at: new Date().toISOString(), checkpoints: archived,
    }],
  };
}
