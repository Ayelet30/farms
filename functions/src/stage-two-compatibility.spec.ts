import { sendEmailGmail } from './email';
import { notifyUser } from './notifyUser';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { clalitAgentApi } from './automation/clalitAgentApi';
import { maccabiAgentApi } from './maccabi-agent-api';
import { authorizeTenant, permits, resolveTenantAccess, selectActiveMembership } from './tenant-access';
import { cancellationMessages } from './farm-cancellation-mail';
import { buildInstructorDayOffDecisionEmail } from './email-builders/send-instructor-day-off-decision-email';
import { buildCancelOccurrenceDecisionEmail } from './email-builders/send-cancel-occurrence-decision-email';
import { buildSecretaryCancelOccurrenceEmail } from './email-builders/send-secretary-cancel-occurrence-email';
import { releaseReplacement } from './replacement-request';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const date = '2026-12-01';
const details = { farmName: 'farm', childName: 'child', instructorName: 'instructor', parentName: 'parent',
  startTime: null, endTime: null, occurDate: date, decisionNote: null };

for (const [policy, expected] of [
  [{ farm_makeup_is_billable: false, farm_cancel_charge_target: 'makeup_lesson' }, 'אינו מחויב'],
  [{ farm_makeup_is_billable: true, farm_cancel_charge_target: 'cancelled_lesson' }, 'מחויב בתשלום'],
  [{ farm_cancel_charge_target: 'makeup_lesson' }, 'מחויב בתשלום'],
  [{ farm_cancel_charge_target: 'cancelled_lesson' }, 'אינו מחויב'],
  [{}, null],
] as const) {
  test('day off mail uses stored decision per child in both formats ' + JSON.stringify(policy), async () => {
    const rows = ['eligible','denied','unknown','duplicate'].map(lesson_id => ({ lesson_id, occur_date: date }));
    const records = [rows[0], rows[1], rows[3], rows[3]].map((row, i) =>
      ({ ...row, is_billable: i === 1, is_makeup_allowed: i !== 1 }));
    const db = createClient('https://fixture.invalid', 'test', { global: { fetch: async input => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/farm_settings')) return Response.json([policy]);
      assert.equal(url.searchParams.get('status'), 'eq.בוטל');
      return Response.json(records);
    }}});
    const decision = await cancellationMessages(db, rows);
    const cancellations = rows.map(row => ({ occurDate: date, childName: row.lesson_id, decision: decision(row) }));
    const result = buildInstructorDayOffDecisionEmail({ ...details, kind: 'approved_parent', fromDate: date,
      toDate: date, allDay: true, cancellations });
    for (const output of [result.html, result.text]) {
      assert.doesNotMatch(output, /יחויב כרגיל/);
      assert.equal(output.match(/ניתן לתאם השלמה/g)?.length, 1);
      assert.ok(output.includes('השיעור אינו מחויב.'));
      assert.ok(output.includes('השיעור מחויב בתשלום.'));
      if (expected) assert.ok(output.includes('שיעור ההשלמה ' + expected));
      else assert.doesNotMatch(output, /שיעור ההשלמה/);
      assert.doesNotMatch(output.slice(output.indexOf('denied')), /השלמה|חלופי/);
    }
  });
}

test('both parent cancellation paths omit replacement details without explicit eligibility', () => {
  for (const allowed of [false, true]) for (const billable of [false, true]) for (const deferred of [false, true]) {
    const args = { ...details, isBillable: false, isMakeupAllowed: allowed, deferred };
    const messages = [
      buildCancelOccurrenceDecisionEmail({ ...args, kind: 'approved', isMakeupBillable: billable }),
      buildSecretaryCancelOccurrenceEmail({ ...args, recipientType: 'parent', note: null, makeupBillable: billable }),
    ];
    for (const { html, text } of messages) for (const value of [html, text]) {
      assert.doesNotMatch(value, /יחויב כרגיל/);
      if (!allowed) assert.doesNotMatch(value, /השלמה|חלופי/);
      else assert.ok(value.includes(billable ? 'שיעור ההשלמה מחויב בתשלום' : 'שיעור ההשלמה אינו מחויב'));
      if (deferred) assert.match(value, /נדחה/);
    }
  }
});

for (const pending of ['נשלחה בקשה להשלמה', 'נשלחה בקשה למילוי מקום'] as const) {
  test('rejection preserves grants and revocations including a concurrent revocation: ' + pending, async () => {
    for (const allowed of [true, false]) {
      const row = { status: pending as string, is_makeup_allowed: true, is_billable: false };
      const db = createClient('https://fixture.invalid', 'test', { global: { fetch: async (input, init) => {
        const url = new URL(String(input));
        const q = url.searchParams;
        if (url.pathname.endsWith('/lessons')) {
          return Response.json(q.get('child_id') === 'eq.child' ? [{ id: 'series' }] : []);
        }
        assert.equal(init?.method, 'PATCH');
        assert.equal(new Headers(init?.headers).get('accept'), 'application/vnd.pgrst.object+json');
        if (q.get('status') !== 'eq.' + row.status || q.get('id') !== 'eq.source' ||
            q.get('lesson_id') !== 'eq.series' || q.get('occur_date') !== 'eq.' + date) {
          return Response.json({ code: 'PGRST116', details: 'The result contains 0 rows' }, { status: 406 });
        }
        row.is_makeup_allowed = allowed; // A secretary edits while the rejection is in progress.
        Object.assign(row, JSON.parse(String(init?.body)));
        return Response.json({ occur_date: date });
      }}});
      const payload = { base_lesson_uid: 'source', original_lesson_date: date };
      assert.equal(await releaseReplacement(db, 'series', 'wrong', payload, pending), null);
      assert.equal(await releaseReplacement(db, 'series', 'child', { ...payload, original_lesson_date: '2026-12-02' }, pending), null);
      assert.equal(await releaseReplacement(db, 'series', 'child', payload, pending), date);
      assert.deepEqual(row, { status: 'בוטל', is_billable: false, is_makeup_allowed: allowed });
      row.status = 'הושלם';
      assert.equal(await releaseReplacement(db, 'series', 'child', payload, pending), null);
      assert.equal(row.status, 'הושלם');
    }
  });
}

const a = '11111111-2222-3333-4444-555555555555';
const b = '11111111-2222-3333-4444-666666666666';
const active = [
  { tenant_id: a, role_in_tenant: 'parent' },
  { tenant_id: b, role_in_tenant: 'independent' },
  { tenant_id: a, role_in_tenant: 'secretary' },
];
test('bootstrap matches the pair, including a second role and memberships in different farms', () => {
  assert.equal(selectActiveMembership(active, a, 'secretary'), active[2]);
  assert.equal(selectActiveMembership(active, b, 'independent'), active[1]);
  assert.equal(selectActiveMembership(active, b, 'secretary'), undefined);
  assert.equal(selectActiveMembership(active, a, 'admin'), undefined);
  assert.equal(selectActiveMembership(active, undefined, 'independent'), active[1]);
  assert.equal(selectActiveMembership(active, 'missing'), undefined);
});

test('user access is the set of active roles in the requested farm only', async () => {
  const db = createClient('https://fixture.invalid', 'test', { global: { fetch: async input => {
    const url = new URL(String(input));
    const q = url.searchParams;
    if (url.pathname.endsWith('/farms')) {
      const name = q.get('schema_name')?.slice(3);
      return Response.json([{ id: name === 'farm_a' ? a : b, schema_name: name }]);
    }
    assert.equal(q.get('is_active'), 'eq.true');
    assert.equal(q.get('uid'), 'eq.actor');
    return Response.json(active.filter(m => q.get('tenant_id') === 'eq.' + m.tenant_id));
  }}});
  const actor = { uid: 'actor' };
  assert.ok(await resolveTenantAccess(actor, 'farm_a', a, {}, db));
  assert.equal(await resolveTenantAccess(actor, 'farm_b', b, {}, db), null);
  assert.ok(await resolveTenantAccess(actor, 'farm_b', b, { permission: 'independent', owner: 'actor' }, db));
  assert.equal(await resolveTenantAccess(actor, 'farm_b', b, { permission: 'independent', owner: 'other' }, db), null);
  assert.equal(await resolveTenantAccess(actor, 'farm_a', b, {}, db), null);
  assert.equal(await resolveTenantAccess(null, 'farm_b', a, { internal: true }, db), null);
  assert.ok(await resolveTenantAccess(null, 'farm_b', b, { internal: true }, db));
});

test('payment profile setup, charges, staff invoice creation, email and claims roles', () => {
  for (const owner of ['parent','independent'] as const) {
    assert.ok(permits([owner], 'u', { permission: 'payment-setup' }));
    assert.ok(permits([owner], 'u', { permission: owner, owner: 'u' }));
    assert.ok(!permits([owner], 'u', { permission: owner, owner: 'v' }));
    assert.ok(!permits([owner], 'u', { permission: 'staff' }));
  }
  for (const role of ['secretary','admin']) {
    assert.ok(permits([role], 'u', { permission: 'staff' }));
    assert.ok(permits([role], 'u', { permission: 'claims' }));
    assert.ok(permits([role], 'u', { permission: 'parent', owner: 'v' }));
  }
  assert.ok(!permits(['manager'], 'u', { permission: 'staff' }));
  assert.ok(!permits(['instructor'], 'u', { permission: 'payment-setup' }));
});

function response() {
  return {
    code: 0,
    status(n: number) { this.code = n; return this; },
    json(_result: unknown) { return this; },
    on() { return this; }, once() { return this; }, setHeader() { return this; },
  };
}

function mockSettings() {
  const old = { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SERVICE_KEY };
  process.env.SUPABASE_URL = 'https://fixture.invalid';
  process.env.SUPABASE_SERVICE_KEY = 'fixture-only';
  return () => {
    if (old.url === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = old.url;
    if (old.key === undefined) delete process.env.SUPABASE_SERVICE_KEY; else process.env.SUPABASE_SERVICE_KEY = old.key;
  };
}

test('HTTP guard distinguishes a verified user, a pre-authenticated service and untrusted flags', async t => {
  t.after(mockSettings());
  if (!getApps().length) initializeApp({ projectId: 'demo-local' });
  const verify = t.mock.method(getAuth(), 'verifyIdToken', async (token: string, checkRevoked: boolean) => {
    if (token !== 'test-user' || !checkRevoked) throw Error('unauthorized');
    return { uid: 'actor' };
  });
  t.mock.method(globalThis, 'fetch', async (input: unknown) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith('/farms')) return Response.json([{ id: a, schema_name: 'farm_a' }]);
    return Response.json([{ role_in_tenant: 'secretary' }]);
  });
  const req = { headers: { authorization: 'Bearer test-user' }, body: { tenantId: a } };
  assert.equal((await authorizeTenant(req, response(), 'farm_a'))?.uid, 'actor');
  assert.equal((await authorizeTenant({ headers: {} }, response(), 'farm_a', { internal: true }))?.uid, 'INTERNAL');
  assert.equal(verify.mock.callCount(), 1);
  const denied = response();
  assert.equal(await authorizeTenant({ headers: { authorization: 'Bearer revoked' },
    body: { internal: true, role: 'admin' } }, denied, 'farm_a'), null);
  assert.equal(denied.code, 401);
  for (const query of [{ tenant_id: b }, { schema: 'farm_b' }]) {
    const conflict = response();
    assert.equal(await authorizeTenant({ ...req, query }, conflict, 'farm_a'), null);
    assert.equal(conflict.code, 403);
  }
});

for (const [provider, handler] of [['CLALIT', clalitAgentApi], ['MACCABI', maccabiAgentApi]] as const) {
  test(provider + ' heartbeat requires the active installation and uses its schema, even with a conflicting body', async t => {
    t.after(mockSettings());
    const writes: string[] = [];
    const tokenHash = createHash('sha256').update('local-agent').digest('hex');
    t.mock.method(globalThis, 'fetch', async (input: unknown, init?: RequestInit) => {
      const url = new URL(String(input));
      const q = url.searchParams;
      const headers = new Headers(init?.headers);
      if (init?.method === 'PATCH') {
        if (url.pathname.endsWith('/automation_jobs')) {
          assert.equal(q.get('agent_installation_id'), 'eq.installation');
          assert.equal(q.get('status'), 'eq.running');
        } else assert.equal(q.get('id'), 'eq.installation');
        writes.push(headers.get('content-profile') ?? 'public');
        return new Response(null, { status: 204 });
      }
      assert.equal(q.get('provider'), 'eq.' + provider);
      assert.equal(q.get('is_active'), 'eq.true');
      return Response.json(q.get('token_hash') === 'eq.' + tokenHash
        ? [{ id: 'installation', schema_name: 'farm_a', is_active: true, provider }] : []);
    });
    for (const token of ['unregistered', 'local-agent']) {
      const res = response();
      await handler({ method: 'POST', headers: { authorization: 'Bearer ' + token },
        body: { schema: 'farm_b', action: 'heartbeat', currentJobId: 'job' } } as any, res as any);
      assert.equal(res.code, token === 'local-agent' ? 200 : 401);
    }
    assert.deepEqual(writes, ['public', 'farm_a']);
  });
}

test('proposed settings migration touches only the named settings table and preserves explicit values', () => {
  const sql = readFileSync(join(__dirname, '../../docs/01-cancellation-settings.proposed.sql'), 'utf8')
    .replace(/--.*/g, '').trim();
  assert.deepEqual(Array.from(sql.matchAll(/(?:ALTER TABLE|UPDATE)\s+([\w.]+)/gi), m => m[1]),
    ['bereshit_farm.farm_settings', 'bereshit_farm.farm_settings']);
  assert.doesNotMatch(sql, /\b(?:INSERT|DELETE|DROP|TRUNCATE|TRIGGER|DEFAULT|EXECUTE)\b|lesson_occurrence_exceptions/i);
  assert.match(sql, /coalesce\(parent_cancel_makeup_allowed, false\)/);
  assert.match(sql, /coalesce\(farm_cancel_makeup_allowed, true\)/);
  assert.match(sql, /WHERE parent_cancel_makeup_allowed IS NULL OR farm_cancel_makeup_allowed IS NULL/);
});

test('internal mail requires the service secret and matching farm, without sending messages', async t => {
  t.after(mockSettings());
  const old = process.env.INTERNAL_CALL_SECRET;
  process.env.INTERNAL_CALL_SECRET = 'test-only-service';
  t.after(() => {
    if (old == null) delete process.env.INTERNAL_CALL_SECRET;
    else process.env.INTERNAL_CALL_SECRET = old;
  });
  const calls: string[] = [];
  t.mock.method(globalThis, 'fetch', async (input: unknown) => {
    const url = new URL(String(input));
    calls.push(url.pathname);
    return Response.json([{ id: a, schema_name: 'farm_a' }]);
  });
  for (const handler of [notifyUser, sendEmailGmail]) {
    for (const [secret, tenantId, expected] of [
      ['invalid', a, 401], ['test-only-service', b, 403], ['test-only-service', a, 400],
    ] as const) {
      const res = response();
      // No recipient, subject or text. An authorized request stops at field validation.
      await handler({ method: 'POST', headers: { 'x-internal-secret': secret },
        body: { tenantSchema: 'farm_a', tenantId, internal: true } } as any, res as any);
      assert.equal(res.code, expected);
    }
  }
  assert.deepEqual(calls, Array(4).fill('/rest/v1/farms'));
});
