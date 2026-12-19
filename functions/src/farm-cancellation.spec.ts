import { cancellationText } from './farm-cancellation-mail';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { farmCancellationDefaults, prepareFarmCancellations, insertFarmCancellations } from './farm-cancellation';
import { buildInstructorDayOffDecisionEmail } from './email-builders/send-instructor-day-off-decision-email';

const date = '2026-12-17';
const lesson = {
  lesson_id: 'one', child_id: 'kid', instructor_id: 'teacher', occur_date: date,
  original_occur_date: null, start_time: '10:00:00', end_time: '11:00:00',
  status: 'אושר', is_cancellation: false,
};
const range = { instructorId: 'teacher', fromDate: date, toDate: date };
const settings = { farm_cancel_is_billable: false, farm_cancel_charge_target: 'cancelled_lesson',
  farm_max_makeups_in_period: 2, max_makeups_in_period: 0, suggest_makeup_on_cancel: false };

// Exercise real Supabase request serialization against an in-memory transport.
// Only the simulated unique constraint accepts/rejects competing inserts.
function fixture(schema = 'first') {
  const policy = { ...settings, farm_cancel_makeup_allowed: true };
  const rows = [{ ...lesson }];
  const saved = new Map<string, any>();
  const orders: string[] = [];
  const client = createClient('https://fixture.invalid', 'local', {
    db: { schema }, auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input, options) => {
      const url = new URL(String(input));
      const headers = new Headers(options?.headers);
      assert.equal(headers.get('accept-profile') ?? headers.get('content-profile'), schema);
      const response = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
      if (url.pathname.endsWith('/farm_settings')) return response([policy]);
      if (url.pathname.endsWith('/lessons_occurrences')) {
        assert.equal(url.searchParams.get('instructor_id'), 'eq.teacher');
        orders.push(url.searchParams.get('order')!);
        return response(rows);
      }
      assert.ok(url.pathname.endsWith('/lesson_occurrence_exceptions'));
      if (options?.method === 'GET') {
        const id = url.searchParams.get('lesson_id')!.slice(3);
        const day = url.searchParams.get('occur_date')!.slice(3);
        const match = saved.get(id + ':' + day);
        return response(match ? [match] : []);
      }
      assert.equal(options?.method, 'POST');
      assert.equal(url.searchParams.get('on_conflict'), 'lesson_id,occur_date');
      assert.match(headers.get('prefer')!, /resolution=ignore-duplicates/);
      const inserted = [];
      for (const x of JSON.parse(String(options.body))) {
        const key = x.lesson_id + ':' + x.occur_date;
        if (saved.has(key)) continue;
        saved.set(key, x);
        inserted.push(x);
      }
      return response(inserted);
    } },
  });
  return { client, policy, rows, saved, orders };
}

for (const [kind, role] of [
  ['HOLIDAY', 'secretary'], ['SICK', 'secretary'], ['approved request', 'instructor'],
  ['deactivation', 'secretary'], ['availability', 'secretary'],
] as const) {
  test(kind + ' uses explicit farm defaults and keeps the actor', async () => {
    const f = fixture();
    const args = kind === 'deactivation' ? { ...range, toDate: undefined } :
      kind === 'availability' ? { ...range, childId: 'kid', lessonId: 'one' } : range;
    const { occurrences, defaults } = await prepareFarmCancellations(f.client, args);
    const affected = await insertFarmCancellations(f.client, occurrences, defaults, role, kind);
    assert.equal(affected.length, 1);
    const saved = f.saved.get('one:' + date);
    assert.equal(saved.is_billable, false);
    assert.equal(saved.is_makeup_allowed, true);
    assert.equal(saved.canceller_role, role);
    assert.equal(saved.status, 'בוטל');
    assert.equal(saved.note, kind);
  });
}

test('false wins over legacy target, missing/null falls back, explicit eligibility wins even with zero quota', () => {
  assert.equal(farmCancellationDefaults(settings).is_billable, false);
  assert.deepEqual(farmCancellationDefaults({ ...settings, farm_cancel_is_billable: null,
    farm_cancel_makeup_allowed: false, farm_max_makeups_in_period: 0, max_makeups_in_period: 3 }),
    { is_billable: true, is_makeup_allowed: false });
  assert.equal(farmCancellationDefaults({ farm_cancel_charge_target: 'makeup_lesson' }).is_billable, false);
  assert.equal(farmCancellationDefaults({ farm_cancel_charge_target: 'cancelled_lesson' }).is_billable, true);
  assert.throws(() => farmCancellationDefaults({ ...settings, farm_max_makeups_in_period: 0 }), /זכאות/);
  assert.equal(farmCancellationDefaults({ ...settings, farm_max_makeups_in_period: 0,
    farm_cancel_makeup_allowed: true }).is_makeup_allowed, true);
  assert.throws(() => farmCancellationDefaults({}));
  assert.throws(() => farmCancellationDefaults({ ...settings, farm_cancel_is_billable: 'false' as any }));
});

test('moved lessons respect decisions at either date and reject ambiguous source dates', async () => {
  const f = fixture();
  const original = '2026-12-10';
  const moved = { ...lesson, original_occur_date: original };
  const rows = ['first', 'second', 'third', 'new'].map(lesson_id => ({ ...moved, lesson_id }));
  f.saved.set('first:' + date, { status: 'בוטל' });
  f.saved.set('second:' + original, { status: 'הושלם' });
  rows.push({ ...moved, lesson_id: 'third', occur_date: original });
  const inserted = await insertFarmCancellations(f.client, rows, farmCancellationDefaults(settings),
    'secretary', 'holiday');
  assert.deepEqual(inserted.map(row => row.lesson_id), ['new']);
  assert.equal(f.saved.get('new:' + original).is_billable, false);
  assert.equal(f.saved.size, 3);
});

test('two tenant clients, opposite billing and eligibility', async () => {
  const a = fixture(), b = fixture('second');
  b.policy.farm_cancel_is_billable = true;
  b.policy.farm_max_makeups_in_period = 0;
  b.policy.farm_cancel_makeup_allowed = false;
  const both = await Promise.all([a, b].map(f => prepareFarmCancellations(f.client, range)));
  assert.deepEqual(both.map(p => p.defaults), [
    { is_billable: false, is_makeup_allowed: true },
    { is_billable: true, is_makeup_allowed: false },
  ]);
});

test('partial absence excludes touching boundaries, cancelled, consumed and pending sources', async () => {
  const f = fixture();
  f.rows.push({ ...lesson, lesson_id: 'early', end_time: '10:00:00' },
    { ...lesson, lesson_id: 'late', start_time: '11:00:00' },
    { ...lesson, lesson_id: 'closure', is_cancellation: true });
  for (const status of ['בוטל', 'הושלם', 'נשלחה בקשה להשלמה', 'נשלחה בקשה למילוי מקום']) {
    f.rows.push({ ...lesson, lesson_id: status, status });
  }
  const { defaults, occurrences } = await prepareFarmCancellations(f.client, {
    ...range, hours: { start: '10:00', end: '11:00' },
  });
  const result = await insertFarmCancellations(f.client, occurrences, defaults, 'secretary', 'sick');
  assert.deepEqual(result, [lesson]);
  assert.equal(f.saved.size, 1);
});

test('stale batch never changes a manual decision after settings change, pending or completed rows', async () => {
  const f = fixture();
  const rows = ['בוטל', 'הושלם', 'נשלחה בקשה להשלמה', 'נשלחה בקשה למילוי מקום'].map(status => {
    f.saved.set(status + ':' + date, { status, is_billable: true, is_makeup_allowed: false, note: 'manual' });
    return { ...lesson, lesson_id: status };
  });
  const before = structuredClone(f.saved);
  f.policy.farm_cancel_charge_target = 'makeup_lesson';
  const { defaults } = await prepareFarmCancellations(f.client, range);
  assert.deepEqual(await insertFarmCancellations(f.client, rows, defaults, 'instructor', 'retry'), []);
  assert.deepEqual(f.saved, before);
});

test('two simultaneous requests see the same snapshot, only the winning writer can notify', async () => {
  const f = fixture();
  const { defaults, occurrences } = await prepareFarmCancellations(f.client, range);
  const results = await Promise.all([
    insertFarmCancellations(f.client, occurrences, defaults, 'instructor', 'first'),
    insertFarmCancellations(f.client, occurrences, { is_billable: true, is_makeup_allowed: false }, 'secretary', 'second'),
  ]);
  assert.equal(results.flat().length, 1);
  assert.equal(f.saved.size, 1);
  const winner = f.saved.get('one:' + date);
  assert.equal(winner.is_billable, winner.note === 'second');
  assert.equal(winner.is_makeup_allowed, winner.note === 'first');
});

test('a billable cancellation with zero eligibility makes no promise of exemption or replacement', () => {
  const { text } = buildInstructorDayOffDecisionEmail({ kind: 'approved_parent',
    farmName: 'farm', instructorName: 'teacher', parentName: 'parent', allDay: true,
    fromDate: date, toDate: date, startTime: null, endTime: null, decisionNote: null,
    cancellations: [{ occurDate: date, childName: 'child',
      decision: cancellationText({ is_billable: true, is_makeup_allowed: false }, true) }] });
  assert.match(text, /השיעור מחויב בתשלום/);
  assert.doesNotMatch(text, /אינו מחויב|חלופי|השלמה/);
});
