import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { billingPeriod, israelBillingDate, runParentBilling } from './parent-billing-run';

const previous = '2026-02-01';
const current = '2026-03-01';
const runDate = '2026-03-31';

function fixture() {
  const writes: Array<[string, string, string]> = [];
  const missing: Record<string, string[]> = { [previous]: [], [current]: [] };
  const statuses: Record<string, string> = {};
  const errors: string[] = [];
  const parents = ['a', 'b'];
  let previousReads = 0;
  // Simulate a server row cap smaller than the requested page.
  function pages(rows: Record<string, string>[], column: string) {
    return {
      order(key: string) {
        assert.equal(key, column);
        return {
          range(offset: number) {
            return { data: rows.slice(offset, offset + 1), count: rows.length, error: null };
          },
        };
      },
    };
  }
  const db = {
    from(table: string) {
      const fields: Record<string, string> = {};
      const query = {
        select: () => query,
        eq(field: string, value: string) {
          fields[field] = value;
          if (table === 'parents') {
            assert.equal(field, 'billing_day_of_month');
            assert.equal(value, 31);
            return pages(parents.map(uid => ({ uid })), 'uid');
          }
          return query;
        },
        maybeSingle() {
          assert.equal(table, 'charges');
          assert.equal(fields.charge_kind, 'monthly');
          const status = statuses[fields.billing_month + fields.parent_uid];
          return { data: status ? { status } : null, error: null };
        },
      };
      return query;
    },
    rpc(name: string, args: Record<string, string>) {
      const { p_parent_uid: uid, p_month: month, p_billing_date: date } = args;
      if (name === 'get_unbilled_lessons_for_month') {
        if (month === previous && ++previousReads > 1 && options.failVerification) {
          throw new Error('verification failed');
        }
        return pages(missing[month].map(parent_uid => ({ parent_uid })), 'parent_uid');
      }
      writes.push([name, uid, month || date]);
      const key = month || date.slice(0, 7) + '-01';
      if (options.failedUid === uid && key === previous) return { error: new Error('failed') };
      if (!options.noop) missing[key] = missing[key].filter(id => id !== uid);
      return { error: null };
    },
  };
  const options = { failedUid: '', noop: false, failVerification: false };
  const run = () => runParentBilling(db as any, runDate, (date, uid) => errors.push(date + '/' + uid));
  return { run, parents, missing, statuses, writes, errors, options };
}

test('Israel midnight, month-end and year boundaries', () => {
  assert.equal(israelBillingDate(new Date('2025-12-31T22:30:00Z')), '2026-01-01');
  assert.equal(billingPeriod('2026-01-10').previousDate, '2025-12-10');
  assert.equal(billingPeriod('2024-03-31').previousDate, '2024-02-29');
  assert.equal(billingPeriod(runDate).previousEnd, '2026-02-28');
  assert.equal(billingPeriod('2026-05-31').previousDate, '2026-04-30');
});

test('only supplements missing lessons once per closed month and billing-day parent', async () => {
  const f = fixture();
  f.missing[previous] = ['a', 'a', 'other-day'];
  f.missing[current] = ['b'];
  f.statuses[previous + 'a'] = f.statuses[current + 'b'] = 'paid';
  const result = await f.run();
  assert.equal(result.previousMissing, 1);
  assert.equal(result.previousRemaining, 0);
  assert.deepEqual(f.writes, [
    ['create_missing_lessons_charge_for_parent', 'a', previous],
    ['create_monthly_charge_for_parent', 'a', runDate],
    ['create_missing_lessons_charge_for_parent', 'b', current],
  ]);
  f.writes.length = 0;
  f.statuses[current + 'a'] = 'paid';
  assert.equal((await f.run()).previousMissing, 0);
  assert.deepEqual(f.writes, []);
});

test('rebuilds missing and draft monthly charges for the correct month', async () => {
  const f = fixture();
  f.missing[previous] = ['a', 'b'];
  f.statuses[previous + 'a'] = 'draft';
  f.statuses[current + 'a'] = f.statuses[current + 'b'] = 'paid';
  await f.run();
  assert.deepEqual(f.writes, [
    ['create_monthly_charge_for_parent', 'a', '2026-02-28'],
    ['create_monthly_charge_for_parent', 'b', '2026-02-28'],
  ]);
});

test('isolates a previous month failure and reports unresolved gaps', async () => {
  const f = fixture();
  f.options.failedUid = 'a';
  f.missing[previous] = ['a', 'b'];
  const result = await f.run();
  assert.equal(result.previousFailed, 1);
  assert.equal(result.previousRemaining, 1);
  assert.equal(result.currentFailed, 0);
  assert.equal(f.writes.length, 4);
  assert.deepEqual(f.errors, ['2026-02-28/a']);
});

test('detects an RPC that did nothing and a failed verification', async () => {
  const f = fixture();
  f.options.noop = true;
  f.missing[previous] = ['a'];
  assert.equal((await f.run()).previousRemaining, 1);
  const g = fixture();
  g.options.failVerification = true;
  g.missing[previous] = ['a'];
  assert.equal((await g.run()).verificationFailed, true);
});

test('no parents on this billing day means no charges', async () => {
  const f = fixture();
  f.parents.length = 0;
  f.missing[previous] = ['other-day'];
  assert.equal((await f.run()).parents, 0);
  assert.deepEqual(f.writes, []);
});
