import { cancellationText } from './farm-cancellation-mail';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { addCalendarDays, lessonInstant, loadParentDecision, parentDefaults } from './parent-cancellation';
import { releaseReplacement } from './replacement-request';
import { authorizeTenant, permits, resolveTenantAccess } from './tenant-access';
import { buildSecretaryCancelOccurrenceEmail } from './email-builders/send-secretary-cancel-occurrence-email';

const policy = { timezone: 'Asia/Jerusalem', cancel_before_hours: 24,
  parent_cancel_charge_before_deadline: true, parent_cancel_charge_after_deadline: true,
  parent_cancel_makeup_allowed: false, parent_makeup_is_billable: true, suggest_makeup_on_cancel: true };
const early = new Date('2026-06-30T07:00:00.000Z');
const lesson = '2026-07-01';

test('Jerusalem calendar arithmetic across both DST transitions and year end', () => {
  const old = process.env.TZ;
  try {
    process.env.TZ = 'Asia/Jerusalem';
    assert.equal(addCalendarDays('2026-03-26', 1), '2026-03-27');
    assert.equal(addCalendarDays('2026-03-27', 1), '2026-03-28');
    assert.equal(addCalendarDays('2026-10-24', 2), '2026-10-26');
    assert.equal(addCalendarDays('2027-01-01', -1), '2026-12-31');
    assert.equal(addCalendarDays('2026-12-17', 0), '2026-12-17');
    assert.equal(lessonInstant('2026-03-27','12:00') - lessonInstant('2026-03-26','12:00'), 23 * 3600000);
    assert.equal(lessonInstant('2026-10-25','12:00') - lessonInstant('2026-10-24','12:00'), 25 * 3600000);
    assert.throws(() => lessonInstant('2026-03-27','02:30'));
    assert.throws(() => lessonInstant('2026-10-25','01:30'));
  } finally {
    if (old === undefined) delete process.env.TZ;
    else process.env.TZ = old;
  }
});

test('exact deadline, late and deferred billing use the cancellation instant and tenant timezone', () => {
  const now = parentDefaults(policy, lesson, '10:00:00', early);
  assert.equal(now.late, false);
  assert.equal(now.billable, true);
  assert.equal(now.allowed, false);
  const other = { ...policy, parent_cancel_makeup_allowed: true, parent_cancel_charge_before_deadline: false };
  assert.equal(parentDefaults(other, lesson, '10:00', early).allowed, true);
  assert.equal(parentDefaults(other, lesson, '10:00', early).billable, false);
  const late = parentDefaults(other, lesson, '10:00', new Date(+early + 1));
  assert.equal(late.allowed, false);
  assert.equal(late.billable, true);
  const deferred = parentDefaults({ ...policy, parent_cancel_charge_timing: 'at_makeup' }, lesson, '10:00', early);
  assert.equal(deferred.deferred, true);
  assert.equal(deferred.billable, false);
  assert.equal(parentDefaults({ ...other, timezone: 'UTC' }, lesson, '10:00', new Date(+early + 1)).late, false);
});

test('missing eligibility uses legacy suggestion without converting zero quota to a denial', async () => {
  const settings = { ...policy, parent_cancel_makeup_allowed: null, max_makeups_in_period: 0, makeups_period_days: 90 };
  const db = createClient('https://fixture.invalid', 'test', { global: { fetch: async url => {
    assert.ok(String(url).includes('/farm_settings'));
    return new Response(JSON.stringify([settings]));
  }}});
  assert.equal((await loadParentDecision(db, 'a', lesson, '10:00', early)).allowed, true);
  assert.equal(parentDefaults({ ...settings, suggest_makeup_on_cancel: false }, lesson, '10:00', early).allowed, false);
});

for (const pending of ['נשלחה בקשה להשלמה', 'נשלחה בקשה למילוי מקום'] as const) {
  test(pending + ' rejection targets one exception and never writes either flag', async () => {
    let calls = 0;
    const db = createClient('https://fixture.invalid', 'test', { global: { fetch: async (url, init) => {
      const q = new URL(String(url)).searchParams;
      if (new URL(String(url)).pathname.endsWith('/lessons')) {
        assert.equal(q.get('id'), 'eq.series');
        assert.equal(q.get('child_id'), 'eq.child');
        return new Response(JSON.stringify([{ id: 'series' }]));
      }
      ++calls;
      assert.equal(init?.method, 'PATCH');
      assert.equal(q.get('id'), 'eq.exact');
      assert.equal(q.get('lesson_id'), 'eq.series');
      assert.equal(q.get('status'), 'eq.' + pending);
      assert.equal(q.get('occur_date'), 'eq.' + lesson);
      assert.deepEqual(JSON.parse(String(init?.body)), { status: 'בוטל' });
      return new Response(JSON.stringify({ occur_date: lesson }));
    }}});
    assert.equal(await releaseReplacement(db, 'series', 'child', {}, pending), null);
    assert.equal(await releaseReplacement(db, 'series', 'child', { base_lesson_uid: 'exact', original_lesson_date: lesson }, pending), lesson);
    assert.equal(calls, 1);
  });
}

test('active role and canonical farm must match, including legacy calls without tenantId', async () => {
  const id = '11111111-2222-3333-4444-555555555555';
  const other = '11111111-2222-3333-4444-666666666666';
  const actor = { uid: 'staff' };
  let role = 'secretary';
  const db = createClient('https://fixture.invalid', 'test', { global: { fetch: async input => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/farms')) {
      return new Response(JSON.stringify([{ id, schema_name: 'farm_a' }]));
    }
    assert.equal(url.searchParams.get('tenant_id'), 'eq.' + id);
    assert.equal(url.searchParams.get('is_active'), 'eq.true');
    assert.equal(url.searchParams.get('uid'), 'eq.staff');
    return new Response(JSON.stringify(role ? [{ role_in_tenant: role }] : []));
  }}});
  assert.equal((await resolveTenantAccess(actor, 'farm_a', undefined, {}, db))?.tenantId, id);
  assert.equal(await resolveTenantAccess(actor, 'farm_b', id, {}, db), null);
  assert.equal(await resolveTenantAccess(actor, 'farm_a', other, {}, db), null);
  assert.equal(await resolveTenantAccess(null, 'farm_a', id, {}, db), null);
  assert.equal(await resolveTenantAccess(null, 'public', id, { internal: true }, db), null);
  role = 'parent';
  assert.equal(await resolveTenantAccess(actor, 'farm_a', id, {}, db), null);
  role = '';
  assert.equal(await resolveTenantAccess(actor, 'farm_a', id, {}, db), null);
  assert.ok(!permits(['parent'], 'u', { permission: 'parent', owner: 'v' }));
  assert.ok(permits(['independent'], 'u', { permission: 'independent', owner: 'u' }));
  assert.ok(!permits(['secretary'], 'u', { permission: 'admin' }));
  assert.ok(!permits(['instructor'], 'u', { permission: 'staff' }));
  assert.ok(permits(['manager'], 'u', { permission: 'claims' }));
  let status = 0;
  const res = { status(n: number) { status = n; return this; }, json() {} };
  assert.equal(await authorizeTenant({ headers: {}, body: { internal: true } }, res, 'farm_a'), null);
  assert.equal(status, 401);
});

test('deferred charge makes no promise of a free cancellation', () => {
  const email = buildSecretaryCancelOccurrenceEmail({ recipientType: 'parent', farmName: 'farm',
    parentName: 'name', childName: 'child', occurDate: lesson, startTime: '10:00', endTime: '11:00',
    instructorName: null, note: null, isBillable: false, isMakeupAllowed: true, deferred: true });
  assert.match(email.text, /נדחה/);
  assert.doesNotMatch(email.text, /ללא חיוב|לא סומן כנדרש לחיוב|24 שעות/);
});

test('farm notification distinguishes original, replacement and unknown persisted values', () => {
  assert.match(cancellationText({ is_billable: false, is_makeup_allowed: true }, true), /אינו מחויב.*ההשלמה מחויב בתשלום/);
  assert.doesNotMatch(cancellationText({ is_billable: true, is_makeup_allowed: false }, true), /אינו מחויב|ניתן לתאם|ההשלמה מחויב/);
  assert.doesNotMatch(cancellationText({}), /מחויב|ניתן לתאם/);
});
