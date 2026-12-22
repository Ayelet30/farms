import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { createClient } from '@supabase/supabase-js';
import { registerInstructorAbsence, validAbsenceWindow } from './register-instructor-absence';

const schema = 'bereshit_farm';
const day = '2026-12-01';
const input = {
  schema, instructorId: 'one', fromDate: day, toDate: day, decidedByUid: 'user', decisionNote: null,
  hours: { start: '13:30', end: '15:00' },
  absence: {
    instructor_id_number: 'one', from_ts: day+' 13:30:00', to_ts: day+' 15:00:00',
    all_day: false, category: 'SICK', reason: null, sick_note_file_path: null,
  },
};
function fixture(tenant: string, response: unknown, status = 200) {
  const calls: { path: string; body: any }[] = [];
  const db = createClient('https://fixture.invalid', 'local', {
    db: { schema: tenant }, auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (url, options) => {
      const headers = new Headers(options?.headers);
      assert.equal(headers.get('accept-profile') ?? headers.get('content-profile'), tenant);
      const path = new URL(String(url)).pathname;
      calls.push({ path, body: options?.body && JSON.parse(String(options.body)) });
      if (path.endsWith('/farm_settings')) return new Response(JSON.stringify([{
        farm_cancel_is_billable: false, farm_cancel_makeup_allowed: true,
      }]));
      if (path.endsWith('/lessons_occurrences')) return new Response('[]');
      return new Response(JSON.stringify(response), { status });
    } },
  });
  return { db, calls };
}

test('Bereshit requires an explicit coherent time window', () => {
  assert.ok(!validAbsenceWindow(schema, undefined, '13:30', '15:00'));
  assert.ok(!validAbsenceWindow(schema, true, '13:30', '15:00'));
  assert.ok(validAbsenceWindow(schema, 'false', '13:30', '15:00'));
  assert.ok(validAbsenceWindow(schema, true, null, null));
  assert.ok(validAbsenceWindow('other', undefined, null, null));
});
for (const request of [undefined, { id: 'request', snapshot: { id: 'request', status: 'PENDING' } }]) {
  test('one atomic Bereshit RPC for '+(request ? 'approval' : 'direct absence'), async () => {
    const { db, calls } = fixture(schema, { affected: [{ lesson_id: 'a' }], review: [{ lesson_id: 'b' }] });
    const result = await registerInstructorAbsence(db, { ...input, request });
    assert.deepEqual(result, { affected: [{ lesson_id: 'a' }], reviewCount: 1 });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].path, '/rest/v1/rpc/record_instructor_absence');
    assert.deepEqual(calls[0].body.p_request, request?.snapshot ?? null);
    assert.deepEqual(calls[0].body.p_absence, input.absence);
  });
}
test('conflict and failure never fall back to separate writes', async () => {
  const conflict = fixture(schema, { conflict: true });
  assert.equal(await registerInstructorAbsence(conflict.db, input), null);
  assert.equal(conflict.calls.length, 1);
  const failure = fixture(schema, { message: 'failed' }, 400);
  await assert.rejects(registerInstructorAbsence(failure.db, input));
  assert.equal(failure.calls.length, 1);
});
test('other tenants still use the prior calls', async () => {
  const { db, calls } = fixture('other', null);
  await registerInstructorAbsence(db, { ...input, schema: 'other' });
  assert.deepEqual(calls.map(c => c.path.split('/').pop()), [
    'farm_settings', 'lessons_occurrences', 'instructor_unavailability',
  ]);
});
