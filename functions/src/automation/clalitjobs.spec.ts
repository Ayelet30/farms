import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { claimKey, ClaimKey } from './clalit-stage';
import { seriesReferral } from './clalit-job-data';
import { enqueueClalitBatch } from './clalitjobs';

const origin = 'https://example.invalid';
const bucket = origin + '/storage/v1/object/public/referrals/';
const a = { lesson_id: 'series-a', child_id: 'a', occur_date: '2026-05-10' };
const b = { lesson_id: 'series-b', child_id: 'b', occur_date: '2026-05-11' };
const ka = claimKey(a);
const kb = claimKey(b);
const referral = (id: string, file: string) => bucket + 'series-referrals/' + id + '/' + file;
const current = referral(a.lesson_id, 'document.pdf');

// In-memory PostgREST double. Reads are snapshots, so mutating a fetched
// result cannot change a stored job without going through the guarded update.
function fixture(lessons: ClaimKey[] = [a]) {
  type Row = Record<string, any>;
  const jobs: Row[] = [];
  const writes: { fields: Row; filters: Row }[] = [];
  const tables: Record<string, Row[]> = {
    automation_jobs: jobs,
    claims_lessons_clalit_v: lessons.map(x => ({
      ...x, chargeable: true, instructor_id: 'instructor', attendance_status: 'present',
    })),
    children: [...new Set(lessons.map(x => x.child_id))].map(child_uuid => ({
      child_uuid, gov_id: '123', first_name: 'first', last_name: 'last',
    })),
    lessons_occurrences: lessons,
    hmo_instructor_name_map: [{ instructor_id: 'instructor', provider: 'CLALIT', is_active: true }],
    lesson_billing_items: [],
    lessons: lessons.map(x => ({
      id: x.lesson_id, child_id: x.child_id, lesson_type: 'סידרה',
      payment_docs_url: referral(x.lesson_id, 'document.pdf'),
    })),
  };
  let beforeUpdate = () => {};
  const db = {
    from(table: string) {
      assert.ok(tables[table], table);
      const filters: Row = {};
      const criteria: ((row: Row) => boolean)[] = [];
      let patch: Row | undefined;
      const query = {
        get data() { return structuredClone(tables[table].filter(r => criteria.every(fn => fn(r)))); },
        eq(field: string, value: unknown) {
          filters[field] = value;
          criteria.push(row => row[field] === value);
          return query;
        },
        in(field: string, values: string[]) {
          criteria.push(row => values.includes(row[field]));
          return query;
        },
        gte: () => query, lte: () => query, select: () => query, order: () => query, range: () => query,
        insert(fields: Row) {
          assert.equal(table, 'automation_jobs');
          const record = { id: 'job-' + jobs.length, ...structuredClone(fields) };
          jobs.unshift(record);
          return { select: () => ({ single: () => ({ data: record }) }) };
        },
        update(fields: Row) {
          assert.equal(table, 'automation_jobs');
          beforeUpdate();
          patch = fields;
          return query;
        },
        maybeSingle() {
          const rows = tables[table].filter(r => criteria.every(fn => fn(r)));
          assert.ok(rows.length <= 1);
          if (patch && rows.length) {
            writes.push({ fields: patch, filters });
            Object.assign(rows[0], structuredClone(patch));
          }
          return { data: structuredClone(rows[0] ?? null) };
        },
      };
      return query;
    },
  };
  const send = (selected = lessons, device = 'device-a') =>
    enqueueClalitBatch(db, { schema: 'farm', lessons: selected }, selected, 'operator', origin, device);
  return { send, jobs, writes, tables, race: (fn: () => void) => { beforeUpdate = fn; } };
}

test('matches the current URL by both series and child, never by upload time', async () => {
  const f = fixture([a, { ...b, child_id: a.child_id }]);
  const old = bucket + 'series-referrals/series-b-1234567890123.png';
  f.tables.lessons[1].payment_docs_url = old;
  f.tables.lessons[0].payment_docs_history = [{ url: old }, { url: current }];
  await f.send();
  assert.deepEqual(f.jobs[0].payload.lessons.map((x: any) => x.referral_url), [current, old]);
});

test('validates the Storage origin, path, file type and unambiguous series relationship', () => {
  const series = { id: a.lesson_id, child_id: a.child_id, payment_docs_url: current };
  for (const url of [
    current.replace(origin, 'https://wrong.invalid'), current + '.exe',
    current.replace('series-a/', 'series-b/'), current.replace('/public/referrals/', '/public/other/'),
    referral('series-a', 'test%2Ffile.pdf'), bucket + 'referrals/b/document.pdf',
  ]) {
    assert.equal(seriesReferral(a, [{ ...series, payment_docs_url: url }], origin), null);
  }
  const other = { id: 'other', child_id: a.child_id, payment_docs_url: referral('other', 'doc.jpg') };
  assert.equal(seriesReferral({ ...a, lesson_id: 'new' }, [series, other], origin), null);
  assert.equal(seriesReferral({ ...a, lesson_id: 'new' }, [series, other], origin, a.lesson_id), current);
  assert.equal(seriesReferral(a, [{ ...series, child_id: 'b' }], origin), null);
  assert.equal(seriesReferral(a, [series, { ...series, payment_docs_url: null }], origin), null);
  const atBooking = bucket + 'referrals/a/doc.JPEG';
  assert.equal(seriesReferral(a, [{ ...series, payment_docs_url: atBooking }], origin), atBooking);
});

test('retry refreshes the same job in one update, retaining the opened receipt, result and key', async () => {
  const f = fixture();
  await f.send();
  const job = f.jobs[0];
  const opened = { phase: 'claim_opened', claimNumber: '0012', updatedAt: 'original' };
  const result = { checkpoints: { [ka]: opened }, lessonResults: [{ lessonKey: ka }], summary: { failedCount: 1 } };
  Object.assign(job, { status: 'failed', result, request_key: 'legacy-key' });
  const replacement = referral(a.lesson_id, 'replacement.webp');
  f.tables.lessons[0].payment_docs_url = replacement;
  f.tables.children[0].last_name = 'updated';
  assert.equal(job.payload.targetDeviceId, 'device-a');
  const retry = await f.send([a], 'device-b');
  assert.equal(job.payload.targetDeviceId, 'device-b');
  assert.equal(retry.jobId, job.id);
  assert.equal(f.jobs.length, 1);
  assert.equal(f.writes.length, 1);
  assert.deepEqual(f.writes[0].filters, {
    id: job.id, provider: 'CLALIT', schema_name: 'farm', request_key: 'legacy-key', status: 'failed',
  });
  assert.equal(f.writes[0].fields.status, 'pending');
  assert.equal(f.writes[0].fields.payload.lessons[0].referral_url, replacement);
  assert.equal(job.payload.lessons[0].child_last_name, 'updated');
  assert.equal(job.payload.lessons[0].claim_number, '0012');
  assert.deepEqual(job.payload.workflow, ['submit_all_payment_requests']);
  assert.deepEqual(job.result, result);
  assert.equal(job.request_key, 'legacy-key');
});

test('corrected ID archives just the explicit opening validation failure, even when reordered', async () => {
  const f = fixture([a, b]);
  await f.send();
  const job = f.jobs[0];
  const failed = { phase: 'failed', error: 'פתיחת תביעה - כשל אימות תעודת זהות', claimNumber: null };
  const opened = { phase: 'claim_opened', claimNumber: '772' };
  job.status = 'failed';
  job.result = { checkpoints: { [ka]: failed, [kb]: opened }, summary: { failedCount: 2 }, retryHistory: [{ at: 'before' }] };
  f.tables.children[0].gov_id = '00456';
  await f.send([b, a]);
  assert.equal(job.payload.lessons[1].child_id_number, '00456');
  assert.equal(job.payload.lessons[1].claim_phase, 'not_started');
  assert.deepEqual(job.result.checkpoints, { [kb]: opened });
  assert.deepEqual(job.result.retryHistory[1].checkpoints, { [ka]: failed });
  assert.equal(job.result.retryHistory[0].at, 'before');
  assert.equal(job.result.summary.failedCount, 2);
});

test('unrelated failures, unchanged IDs and non-opening validation are not cleared', async () => {
  for (const [id, error] of [
    ['123', 'open_claim: validation failed'], ['456', 'opening claim failed'],
    ['456', 'payment validation failed'], ['456', 'validation failed'],
  ]) {
    const f = fixture();
    await f.send();
    f.jobs[0].status = 'failed';
    const cp = { phase: 'failed', error };
    f.jobs[0].result.checkpoints[ka] = cp;
    f.tables.children[0].gov_id = id;
    await f.send();
    assert.deepEqual(f.jobs[0].result.checkpoints[ka], cp);
  }
});

test('a changed identity stops the entire batch when a claim or uncertain outcome exists', async () => {
  for (const evidence of [
    { phase: 'claim_opened' }, { phase: 'failed', claimNumber: '11' },
    { phase: 'uncertain' }, { phase: 'payment_sent', claimNumber: '12' },
    { phase: 'failed', error: 'open claim validation failed' },
  ]) {
    const f = fixture([a, b]);
    await f.send();
    const job = f.jobs[0];
    job.status = 'failed';
    job.result.checkpoints[kb] = evidence;
    if (evidence.error) job.result.lessonResults = [{ lessonKey: kb, status: 'unknown' }];
    f.tables.children[1].gov_id = '456';
    await assert.rejects(f.send(), { status: 409, message: /לבדוק את התביעה הקיימת/ });
    assert.equal(f.writes.length, 0);
    assert.equal(job.status, 'failed');
    assert.equal(f.jobs.length, 1);
  }
});

test('only failed jobs can be requeued, and a competing writer is respected', async () => {
  for (const status of ['pending', 'running', 'done', 'failed']) {
    const f = fixture();
    await f.send();
    f.jobs[0].status = status;
    if (status === 'failed') f.race(() => { f.jobs[0].status = 'running'; });
    await assert.rejects(f.send(), { status: 409 });
    assert.equal(f.jobs.length, 1);
    assert.equal(f.writes.length, 0);
  }
});

test('rechecks eligibility before retry', async () => {
  const f = fixture();
  await f.send();
  f.jobs[0].status = 'failed';
  f.tables.claims_lessons_clalit_v[0].chargeable = false;
  await assert.rejects(f.send(), { status: 400 });
  assert.equal(f.writes.length, 0);
});

test('changed ID stops when only the lesson result or saved payload records the opening', async () => {
  for (const evidence of ['result', 'payload', 'unassigned'] as const) {
    const f = fixture();
    await f.send();
    const job = f.jobs[0];
    job.status = 'failed';
    job.result.checkpoints[ka] = { phase: 'failed', error: 'open_claim: validation failed' };
    if (evidence === 'result') {
      job.result.lessonResults = [{ ...a, claimOpened: true, status: 'failed' }];
    } else if (evidence === 'payload') {
      job.payload.lessons[0].claim_opened = true;
    } else {
      job.result.lessonResults = [{ status: 'unknown' }];
    }
    f.tables.children[0].gov_id = '456';
    await assert.rejects(f.send(), { status: 409, message: /לבדוק את התביעה הקיימת/ });
    assert.equal(f.writes.length, 0);
  }
});

test('explicit English opening validation clears only the changed child, not all failures', async () => {
  const f = fixture([a, b]);
  await f.send();
  const job = f.jobs[0];
  job.status = 'failed';
  const failed = { phase: 'failed', error: 'open_claim: validation failed' };
  job.result.checkpoints = { [ka]: failed, [kb]: failed };
  f.tables.children[0].gov_id = '456';
  await f.send();
  assert.deepEqual(job.result.checkpoints, { [kb]: failed });
  assert.deepEqual(job.result.retryHistory[0].checkpoints, { [ka]: failed });
});
