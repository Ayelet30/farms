import { strict as assert } from 'node:assert';
import { createCipheriv, randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { clalitAgentApi } from './clalitAgentApi';
import { maccabiAgentApi } from '../maccabi-agent-api';
import { createClalitAutomationJob } from './clalitjobs';
import { createMaccabiAutomationJob } from './maccabiJobs';
import { deviceIdFor, issueRoutingTicket, verifyRoutingTicket } from './device-routing';

const local = 'a'.repeat(64);
const other = 'b'.repeat(64);
const secret = 'fixture';
const schema = 'farm_a';

test('tickets are short lived and bound to device, farm and provider', t => {
  const id = deviceIdFor(local)!;
  const ticket = issueRoutingTicket(secret, schema, 'MACCABI', id);
  assert.equal(verifyRoutingTicket(secret, schema, 'MACCABI', ticket), id);
  assert.equal(verifyRoutingTicket(secret, schema, 'CLALIT', ticket), null);
  assert.equal(verifyRoutingTicket(secret, 'farm_b', 'MACCABI', ticket), null);
  assert.equal(verifyRoutingTicket(secret, schema, 'MACCABI', ticket.replace(id, deviceIdFor(other)!)), null);
  const now = Date.now();
  t.mock.method(Date, 'now', () => now + 121_000);
  assert.equal(verifyRoutingTicket(secret, schema, 'MACCABI', ticket), null);
});

function credentials(key: Buffer) {
  return ['USERNAME', 'PASSWORD', 'SERVICE_PROVIDER_TYPE', 'SERVICE_PROVIDER_CODE'].map(key_name => {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    const data = Buffer.concat([cipher.update('fixture'), cipher.final()]);
    return { key_name, enc_iv: iv.toString('hex'), enc_tag: cipher.getAuthTag().toString('hex'),
      enc_data: data.toString('hex') };
  });
}

async function post(handler: typeof clalitAgentApi, body: object) {
  const res = {
    code: 0, result: null as any,
    status(n: number) { this.code = n; return this; },
    json(value: unknown) { this.result = value; return this; },
    on() { return this; }, once() { return this; }, setHeader() { return this; }, getHeader() { return undefined; },
  };
  await handler({ method: 'POST', headers: { authorization: 'Bearer shared-installation' },
    body: { schema, agentId: 'same-name', ...body } } as any, res as any);
  return res;
}

for (const [provider, api, create] of [
  ['CLALIT', clalitAgentApi, createClalitAutomationJob],
  ['MACCABI', maccabiAgentApi, createMaccabiAutomationJob],
] as const) {
  test(provider + ' only hands out jobs to the submitting device, even with a shared installation', async t => {
    if (!getApps().length) initializeApp({ projectId: 'demo-local' });
    t.mock.method(getAuth(), 'verifyIdToken', async () => ({ uid: 'operator' }));
    const key = randomBytes(32);
    const oldEnv = process.env;
    process.env = { ...oldEnv, SUPABASE_URL: 'https://fixture.invalid',
      SUPABASE_SERVICE_KEY: secret, INTEGRATIONS_MASTER_KEY: key.toString('base64') };
    t.after(() => { process.env = oldEnv; });
    const jobs: any[] = [{ id: 'legacy', status: 'pending', payload: {} }];
    let claimed = 0;
    t.mock.method(globalThis, 'fetch', async (input: unknown, init?: RequestInit) => {
      const url = new URL(String(input));
      const q = url.searchParams;
      const method = init?.method;
      const patch = JSON.parse(String(init?.body || '{}'));
      const empty = () => new Response(null, { status: 204 });
      switch (url.pathname.split('/').pop()) {
        case 'farms': return Response.json([{ id: 'farm', schema_name: schema }]);
        case 'tenant_users': return Response.json([{ role_in_tenant: 'manager' }]);
        case 'automation_agent_installations':
          return method === 'PATCH' ? empty() : Response.json([{ id: 'shared', schema_name: schema, provider }]);
        case 'integration_secrets': return Response.json(credentials(key));
        case 'automation_jobs': break;
        default: throw Error(url.pathname);
      }
      if (method === 'POST') {
        const rows = Array.isArray(patch) ? patch : [patch];
        for (const row of rows) {
          row.id ??= 'job-' + jobs.length;
          jobs.push(row);
        }
        return Response.json(Array.isArray(patch) ? rows : rows[0]);
      }
      if (q.has('request_key')) return Response.json([]);
      if (q.get('status') === 'eq.running') {
        if (q.has('lease_expires_at')) return empty();
        assert.equal(q.get('payload->>targetDeviceId'), 'eq.' + deviceIdFor(other));
        return empty();
      }
      assert.equal(q.get('status'), 'eq.pending');
      const target = q.get('payload->>targetDeviceId');
      assert.ok(target);
      const match = jobs.find(j => j.status === 'pending' && 'eq.' + j.payload.targetDeviceId === target);
      if (method === 'PATCH') {
        assert.equal(q.get('id'), 'eq.' + match.id);
        assert.equal(patch.status, 'running');
        Object.assign(match, patch);
        claimed++;
      } else {
        assert.equal(q.get('provider'), 'eq.' + provider);
        assert.equal(q.get('limit'), '1');
      }
      return Response.json(match ? [match] : []);
    });

    const { result } = await post(api, { action: 'heartbeat', deviceKey: local });
    assert.ok(result.routingTicket);
    const batch = provider === 'CLALIT'
      ? { kind: 'clalit_rejections_v1', mode: 'scan', requestId: '00000000-0000-4000-8000-000000000000' }
      : { groups: [{}, {}] };
    assert.equal((await post(create, batch)).code, 400);
    assert.equal((await post(create, { ...batch, routingTicket: result.routingTicket })).result.ok, true);
    assert.equal(jobs.length, provider === 'CLALIT' ? 2 : 3);
    for (const job of jobs.slice(1)) assert.equal(job.payload.targetDeviceId, deviceIdFor(local));
    for (const deviceKey of [undefined, other, deviceIdFor(local)]) {
      const response = await post(api, { action: 'claim', deviceKey });
      assert.equal(response.result.job, null);
      assert.equal(response.result.credentials, undefined);
    }
    const accepted = await post(api, { action: 'claim', deviceKey: local });
    assert.equal(accepted.result.job.id, jobs[1].id);
    assert.equal(accepted.result.credentials.username, 'fixture');
    assert.equal(claimed, 1);
    assert.equal(jobs[0].status, 'pending');
    const heartbeat = await post(api, { action: 'heartbeat', deviceKey: other, currentJobId: jobs[1].id });
    assert.equal(heartbeat.code, 200);
  });
}
