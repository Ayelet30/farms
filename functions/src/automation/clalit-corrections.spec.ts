import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ClaimChange, correctClaims } from './clalit-corrections';

const lesson: ClaimChange = {
  lesson_id: 'l', occur_date: '2026-12-03', child_id: 'a',
  claimId: null, revision: null, status: 'NONE', jobId: null, phase: null,
};

function fakeDatabase(rows: any[], claims: any[] = [], jobs: any[] = []) {
  const writes: any[] = [];
  const db = {
    from(table: string) {
      const data = table === 'lesson_claims' ? claims : table === 'automation_jobs' ? jobs : rows;
      const query = {
        data, select: () => query, in: () => query, order: () => query, range: () => query,
        eq: () => query, is: () => query, or: () => query,
        insert: save, update: save, single: () => ({ data: { id: 'saved' } }),
        maybeSingle: () => ({ data: { id: 'saved' } }),
      };
      function save(fields: any) {
        assert.equal(table, 'lesson_claims');
        writes.push(fields);
        return query;
      }
      return query;
    },
  };
  return { db, writes };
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
