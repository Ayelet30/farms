import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ClaimChange, correctClaims } from './clalit-corrections';
import { claimKey, reportingStage } from './clalit-stage';

const lesson: ClaimChange = {
  lesson_id: 'l', occur_date: '2026-12-03', child_id: 'a',
  claimId: null, revision: null, status: 'NONE', jobId: null, phase: null,
};

function fakeDatabase(rows: any[], claims: any[] = [], jobs: any[] = [], writeError?: { code: string; message: string }) {
  const writes: any[] = [];
  const filters: Record<string, unknown>[] = [];
  const result = () => writeError ? { data: null, error: writeError } : { data: { id: 'saved' } };
  const db = {
    from(table: string) {
      const where: Record<string, unknown> = {};
      const data = table === 'lesson_claims' ? claims : table === 'automation_jobs' ? jobs : rows;
      const query = {
        data, select: () => query, in: () => query, order: () => query, range: () => query,
        eq(field: string, value: unknown) { where[field] = value; return query; },
        is(field: string, value: null) { where[field] = value; return query; },
        insert: save, update: save, single: result, maybeSingle: result,
      };
      function save(fields: any) {
        assert.equal(table, 'lesson_claims');
        writes.push(fields);
        filters.push(where);
        return query;
      }
      return query;
    },
  };
  return { db, writes, filters };
}

test('manual reporting creates a local claim only, with a separate outcome for stale rows', async () => {
  const second = { ...lesson, lesson_id: 'second' };
  const { db, writes } = fakeDatabase([
    { ...lesson, funding_source_id: 'funding' },
    { ...second, funding_source_id: 'funding', claim_status: 'APPROVED' },
  ]);
  const results = await correctClaims(db, [lesson, second], 'manual', 'user');
  assert.deepEqual(results.map(r => r.ok), [true, false]);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].claim_submitted, true);
  assert.equal(writes[0].claim_status, 'PENDING');
  assert.ok(writes[0].manually_submitted_at);
  assert.ok(writes[0].reporting_revision);
});

test('manual correction after uncertain automation updates each existing NONE claim without a number', async () => {
  const changes = ['2026-11-09', '2026-11-23', '2026-11-30'].map((occur_date, i) => ({
    ...lesson, occur_date, claimId: 'claim-' + i, revision: 'revision-' + i, jobId: 'job', phase: 'uncertain',
  }));
  const rows = changes.map(c => ({
    ...c, claim_id: c.claimId, funding_source_id: 'fund', claim_status: 'NONE',
    claim_submitted: false, claim_opened: false, clalit_claim_number: null,
  }));
  const { db, writes, filters } = fakeDatabase(rows,
    changes.map(c => ({ id: c.claimId, reporting_revision: c.revision })),
    [{
      id: 'job', status: 'failed',
      payload: { lessons: changes.map(c => ({ ...c, reporting_revision: c.revision })) },
      result: { checkpoints: Object.fromEntries(changes.map(c => [claimKey(c), { phase: 'uncertain' }])) },
    }]);
  const results = await correctClaims(db, changes, 'manual', 'user');
  assert.deepEqual(results, changes.map(c => ({ key: claimKey(c), ok: true })));
  assert.equal(writes.length, changes.length);
  for (const [i, fields] of writes.entries()) {
    assert.deepEqual(filters[i], {
      id: changes[i].claimId, lesson_id: lesson.lesson_id, occur_date: changes[i].occur_date,
      funding_source_id: 'fund', reporting_revision: changes[i].revision, claim_status: 'NONE',
    });
    assert.equal(fields.claim_status, 'PENDING');
    assert.equal(fields.clalit_claim_number, null);
    assert.ok(fields.manually_submitted_at);
    assert.notEqual(fields.reporting_revision, changes[i].revision);
    assert.equal(reportingStage(fields).blocked, true);
  }
});

test('a null status uses a null guard even though the screen sends NONE', async () => {
  const change = { ...lesson, claimId: 'id' };
  const { db, filters } = fakeDatabase([
    { ...lesson, claim_id: 'id', funding_source_id: 'fund', claim_status: null },
  ], [{ id: 'id', reporting_revision: null }]);
  const [result] = await correctClaims(db, [change], 'manual', 'user');
  assert.equal(result.ok, true);
  assert.equal(filters[0].claim_status, null);
});

test('database failures expose a diagnostic code without leaking claim data', async t => {
  const log = t.mock.method(console, 'error', () => {});
  const { db } = fakeDatabase([{ ...lesson, funding_source_id: 'fund' }], [], [], {
    code: '23514', message: 'violates check constraint "claim_check": private content',
  });
  const results = await correctClaims(db, [lesson], 'manual', 'user');
  assert.equal(results[0].ok, false);
  assert.match(JSON.stringify(results), /23514/);
  assert.doesNotMatch(JSON.stringify(results), /private content|claim_check/);
  assert.deepEqual(log.mock.calls[0].arguments[1], {
    action: 'manual', operation: 'insert', code: '23514', constraint: 'claim_check',
  });
});

test('existing submission can move back to opened or reset with a new revision', async () => {
  const existing = { ...lesson, claimId: 'id1', status: 'PENDING', revision: 'rev' };
  const { db, writes } = fakeDatabase([
    { ...lesson, claim_id: 'id1', claim_status: 'PENDING', funding_source_id: 'funding', claim_submitted: true },
  ], [{ id: 'id1', reporting_revision: 'rev' }]);
  await correctClaims(db, [{ ...existing, number: '0012' }], 'opened', 'user');
  await correctClaims(db, [existing], 'reset', 'user');
  assert.equal(writes[0].clalit_claim_number, '0012');
  assert.equal(writes[0].claim_opened, true);
  assert.equal(writes[0].claim_submitted, false);
  assert.equal(writes[0].manually_submitted_at, null);
  assert.equal(writes[1].clalit_claim_number, null);
  assert.equal(writes[1].claim_opened, false);
  assert.notEqual(writes[0].reporting_revision, writes[1].reporting_revision);
});

test('stale or active rows are never written', async () => {
  const rows = [{ ...lesson, funding_source_id: 'funding' }];
  const first = fakeDatabase(rows);
  const stale = await correctClaims(first.db, [{ ...lesson, revision: 'old' }], 'manual', 'user');
  assert.equal(stale[0].ok, false);
  assert.equal(first.writes.length, 0);
  const second = fakeDatabase(rows, [], [{ id: 'active', status: 'running', payload: { lessons: [lesson] } }]);
  const active = await correctClaims(second.db, [lesson], 'reset', 'user');
  assert.equal(active[0].ok, false);
  assert.equal(second.writes.length, 0);
});

test('one child cannot change another child’s shared claim', async () => {
  const rows = ['a', 'b'].map(child_id => ({ ...lesson, child_id, funding_source_id: 'funding' }));
  const { db, writes } = fakeDatabase(rows);
  const results = await correctClaims(db, [lesson], 'manual', 'user');
  assert.equal(results[0].ok, false);
  assert.equal(writes.length, 0);
});
