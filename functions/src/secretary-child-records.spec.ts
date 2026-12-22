import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { createClient } from '@supabase/supabase-js';
import { readChildRecords } from './secretary-child-records';

const child = '00000000-0000-4000-8000-000000000001';
const sibling = '00000000-0000-4000-8000-000000000002';
const payment = '00000000-0000-4000-8000-000000000003';
const id = '00000000-0000-4000-8000-000000000004';
const schema = 'farm_test';
const path = schema + '/invoices/12-2026/' + payment + '/' + child + '.pdf';
const ready = { id, child_id: child, payment_id: payment, status: 'ready',
  invoice_storage_bucket: 'payments-invoices', invoice_storage_path: path };

function fixture(rows: any[]) {
  const calls: string[] = [];
  const db = createClient('https://example.supabase.co', 'fixture', {
    db: { schema }, auth: { persistSession: false },
    global: { fetch: async (input, init) => {
      const url = new URL(String(input));
      calls.push(url.pathname);
      if (url.pathname.startsWith('/storage/')) {
        assert.equal(url.pathname, '/storage/v1/object/sign/payments-invoices/' + path);
        assert.equal(JSON.parse(String(init?.body)).expiresIn, 600);
        return Response.json({ signedURL: '/object/sign/payments-invoices/' + path + '?token=fixture' });
      }
      assert.equal(init?.method, 'GET');
      if (url.pathname.endsWith('lesson_payroll_covers')) {
        assert.equal(url.searchParams.get('lessons.child_id'), 'eq.' + child);
        assert.match(url.searchParams.get('select')!, /lessons!inner\(child_id\)/);
      } else {
        assert.equal(url.pathname, '/rest/v1/payment_invoices');
        assert.equal(url.searchParams.get('child_id'), 'eq.' + child);
        if (url.searchParams.has('id')) assert.equal(url.searchParams.get('id'), 'eq.' + id);
      }
      return Response.json(rows, { headers: { 'content-range': '0-' + (rows.length - 1) + '/' + rows.length } });
    } },
  });
  return { calls, db };
}

test('only published child invoices, without issuing a new document', async () => {
  const issued = { ...ready, status: 'issued' };
  const legacy = { ...ready, status: null, document_number: '123' };
  const { db, calls } = fixture([ready, issued, legacy, { ...ready, child_id: sibling },
    { ...ready, status: 'void' }, { ...ready, status: 'pending' }, { ...ready, status: 'failed' }]);
  assert.deepEqual(await readChildRecords(db, schema, child, 'invoices'), [ready, issued, legacy]);
  assert.equal(calls.length, 1);
});

test('sign only the validated farm, payment and child PDF', async () => {
  const { db } = fixture([ready]);
  const result = await readChildRecords(db, schema, child, 'invoicePdf', id);
  assert.ok('url' in result && result.url.endsWith(path + '?token=fixture'));
  for (const invalid of [{ child_id: sibling }, { status: 'void' }, { invoice_storage_bucket: 'other' },
    { invoice_storage_path: path.replace(schema, 'other') }, { invoice_storage_path: path.replace(child, sibling) },
    { invoice_storage_path: path.replace(payment, sibling) }]) {
    const request = fixture([{ ...ready, ...invalid }]);
    await assert.rejects(readChildRecords(request.db, schema, child, 'invoicePdf', id));
    assert.equal(request.calls.length, 1);
  }
});

test('cover query limits lessons to this child and excludes contact details', async () => {
  const cover = { lesson_id: id, external_substitutes: { full_name: 'Test' } };
  const { db } = fixture([{ ...cover, lessons: { child_id: child } }]);
  assert.deepEqual(await readChildRecords(db, schema, child, 'covers'), [cover]);
});
