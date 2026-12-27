import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { billingPeriod, israelBillingDate, reconcileMonthlyBilling, runParentBilling } from './parent-billing-run';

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
  return { db, run, parents, missing, statuses, writes, errors, options };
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

test('692 families use refreshed clients, bounded preview concurrency and serialized saves', async () => {
  const f=fixture();
  f.parents.splice(0,2,...Array.from({length:692},(_,i)=>String(i)));
  let count=0, pending=0, peak=0;
  const current=() => ({
    async rpc(_name: string,args: any) {
      pending++;
      peak=Math.max(peak,pending);
      await Promise.resolve();
      pending--;
      count++;
      return {data:{parentUid:args.p_parent_uid,date:runDate,requiresApproval:false,
        expiresAt:new Date(Date.now()+1800000).toISOString(),token:'t'+args.p_parent_uid,
        before:0,after:0,remaining:0,changes:[],issues:[]}};
    },
  } as any);
  const preview=await reconcileMonthlyBilling(f.db as any,runDate,{mode:'preview'},()=>true,current);
  assert.equal(peak,4);
  assert.equal(preview.plans.length,692);
  peak=0;
  const saved=await reconcileMonthlyBilling(f.db as any,runDate,{mode:'apply',preview},()=>true,current);
  assert.equal(peak,1);
  assert.equal(saved.plans.length,692);
  assert.equal(count,1384);
  assert.equal(f.writes.length,0);
});

test('closing offsets need every checked source and use the reviewed family ticket', async () => {
  const {db}=fixture();
  const calls:string[]=[];
  const client={...db,async rpc(name:string,a:any){
    assert.equal(name,'reconcile_parent_month');
    const first=a.p_parent_uid==='a';
    calls.push(a.p_mode+'/'+a.p_parent_uid);
    if(a.p_mode!=='preview') assert.equal(a.p_expected,'token-'+a.p_parent_uid);
    return {data:{parentUid:a.p_parent_uid,date:runDate,token:'token-'+a.p_parent_uid,
      expiresAt:new Date(Date.now()+900000).toISOString(),before:22500,after:first?13500:22500,
      remaining:first?13500:22500,issues:[],changes:[],requiresApproval:first,
      closingTotal:first?9000:0,closing:first?['one','two'].map(source=>({
        source,amount:4500,original:4500,manual:0,prior:0})):[]}};
  }} as any;
  const preview=await reconcileMonthlyBilling(client,runDate,{mode:'preview'});
  assert.equal(preview.offsets,9000);
  const save=(ids:string[])=>reconcileMonthlyBilling(client,runDate,
    {mode:'apply',preview,approveHistory:true,approvedSources:new Set(ids)});
  await assert.rejects(save(['one']),/כל קיזוז/);
  assert.equal(calls.length,2);
  assert.deepEqual((await save(['one','two'])).failed,[]);
  assert.deepEqual(calls.slice(2),['apply_closing/a','apply/b']);
});

test('review uses the entire billing day, separates supplements, and only saves reviewed families', async () => {
  const f = fixture();
  const calls: string[] = [];
  const db = {
    ...f.db,
    async rpc(name: string, args: any) {
      assert.equal(name, 'reconcile_parent_month');
      const uid = args.p_parent_uid;
      calls.push(args.p_mode + '/' + uid);
      assert.equal(args.p_approve_history, args.p_mode === 'apply');
      assert.equal(args.p_expected, args.p_mode === 'apply' ? 'review-' + uid : null);
      if (uid === 'b' && args.p_mode === 'apply') return { error: { message: 'stale' } };
      return { data: {
        date: runDate, parentUid: uid, token: 'review-' + uid, expiresAt: new Date(Date.now()+1800000).toISOString(), issues: [], requiresApproval: true,
        changes: uid === 'a' ? [{ kind: 'offset', amount: -4500 }] :
          [{ kind: 'missing', amount: 18000 }, { kind: 'remove', amount: -4500 }],
        before: 4500, after: uid === 'a' ? 0 : 4500, remaining: uid === 'a' ? 0 : 4500,
      } };
    },
  } as any;
  const preview = await reconcileMonthlyBilling(db, runDate, { mode: 'preview' });
  assert.deepEqual(calls, ['preview/a', 'preview/b']);
  assert.deepEqual([preview.offsets, preview.missing, preview.removed, preview.remaining], [4500, 18000, 4500, 4500]);
  await assert.rejects(reconcileMonthlyBilling(db, runDate, { mode: 'apply', preview }), /אישור מפורש/);
  const expired = { ...preview, plans: preview.plans.map(p => ({ ...p, expiresAt: '2020-01-01' })) };
  await assert.rejects(reconcileMonthlyBilling(db, runDate, {mode:'apply',preview:expired,approveHistory:true}), /פג/);
  f.parents.push('c');
  await assert.rejects(reconcileMonthlyBilling(db, runDate, { mode: 'apply', preview, approveHistory: true }));
  assert.equal(calls.length, 2);
  f.parents.pop();
  const saved = await reconcileMonthlyBilling(db, runDate, { mode: 'apply', preview, approveHistory: true });
  assert.equal(saved.plans.length, 1);
  assert.deepEqual(saved.failed, [{ uid: 'b', message: 'stale' }]);
  assert.deepEqual(calls.slice(2), ['apply/a', 'apply/b']);
  await assert.rejects(reconcileMonthlyBilling(db, runDate, { mode: 'apply', preview: saved, approveHistory: true }));
  await assert.rejects(reconcileMonthlyBilling(db, runDate, { mode: 'preview' }, () => false));
  assert.equal(calls.length, 4);
});
