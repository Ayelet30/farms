// Run with node --test docs/active-role.audit.cjs. Intentionally red until policy is enforced.
// No Firebase initialization, real token, network or database. Exercise current TypeScript.
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');

function source(file) {
  return ts.createSourceFile(file, fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), ts.ScriptTarget.Latest, true);
}
// Isolate only the method under test. Dependencies are supplied at the call site.
function isolate(file, name, deps = {}) {
  const tree = source(file);
  let target;
  function walk(node) {
    if ((ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node)) && node.name?.text === name) {
      assert.ok(!target, 'ambiguous method ' + name);
      target = node;
    }
    ts.forEachChild(node, walk);
  }
  walk(tree);
  assert.ok(target, name);
  const code = ts.isMethodDeclaration(target)
    ? 'class Probe {' + target.getText(tree) + '}\nreturn Probe.prototype.' + name
    : target.getText(tree).replace(/^export\s+/, '') + '\nreturn ' + name;
  const js = ts.transpileModule(code, {compilerOptions: {target: ts.ScriptTarget.ES2022}}).outputText;
  return Function(...Object.keys(deps), js)(...Object.values(deps));
}

const guardFile = 'functions/src/tenant-access.ts';
const userFile = 'src/app/core/auth/current-user.service.ts';
const pageFile = 'src/app/secretarial-requests-page/secretarial-requests-page.component.ts';
const select = isolate(guardFile, 'selectActiveMembership');
const resolve = isolate(guardFile, 'resolveTenantAccess', { permits: isolate(guardFile, 'permits') });
const A = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const B = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const C = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const farms = {[A]:'farm_a', [B]:'farm_b', [C]:'farm_c'};
const membership = (tenant_id, role_in_tenant) => ({uid:'actor', tenant_id, role_in_tenant, is_active:true});
const rows = [membership(A,'secretary'), membership(A,'parent'), membership(A,'instructor'),
  membership(B,'parent'), membership(B,'instructor'), membership(C,'parent')];

function fixture(members = rows) {
  return {from(table) {
    assert.ok(['farms','tenant_users'].includes(table));
    let data = table === 'farms' ? Object.entries(farms).map(([id,schema_name]) => ({id,schema_name})) : members;
    return {
      select() { return this; },
      eq(key, value) { data = data.filter(row => row[key] === value); return this; },
      maybeSingle() { assert.ok(data.length <= 1); return {data:data[0] ?? null}; },
      then(done) { done({data}); }
    };
  }};
}
// Even with an explicit verified pair provided, the guard must not union privileges.
function access(actor, options = {}, tenant = actor.tenant_id, schema = farms[tenant], db = fixture()) {
  return resolve(actor, schema, tenant, options, db);
}
const own = {permission:'parent',owner:'actor'};
test('01 one membership permits own action only', async () => {
  const actor = rows[5], db = fixture([actor]);
  assert.ok(await access(actor, own, C, farms[C], db));
  assert.equal(await access(actor, {...own, owner:'someone-else'}, C, farms[C], db), null);
});
test('02a no implicit first role in a multi-role farm', () => {
  assert.equal(select(rows,A,'parent'),rows[1]);
  assert.equal(select(rows,A),undefined);
});
test('02b a UID alone must not acquire staff access from an ambiguous set', async () => {
  assert.equal(await resolve({uid:'actor'}, farms[A], A, {}, fixture()),null);
});
test('03 explicit selection respects the pair in different farms', async () => {
  assert.equal(select(rows,B,'secretary'),undefined);
  assert.equal(select(rows,B,'instructor'),rows[4]);
  assert.equal(await access(rows[3]),null);
});
test('04 secretary to parent in A drops staff access', async () => {
  assert.ok(await access(select(rows,A,'secretary')));
  const parent = select(rows,A,'parent');
  assert.ok(await access(parent,own));
  assert.equal(await access(parent),null);
});
test('05 secretary A to parent B cannot reuse A even if id and schema agree', async () => {
  assert.ok(await access(rows[0]));
  assert.ok(await access(rows[3],own));
  assert.equal(await access(rows[3],{},A),null);
});
test('06 parent to instructor drops parent-only authority', async () => {
  assert.ok(await access(rows[3],own));
  assert.equal(await access(rows[4],own),null);
});
test('07a staff permission denied for a sole parent', async () => {
  assert.equal(await access(rows[5]),null);
});
test('07b farm billing admin check rejects a signed-in parent', () => {
  class HttpsError extends Error {}
  const check = isolate('functions/src/farm-billing.ts','requireAdmin',{HttpsError});
  assert.throws(() => check({auth:{uid:'actor',token:{role_in_tenant:'parent'}}}), HttpsError);
});
test('08 mismatched schema, system schema and unassigned tenant rejected', async () => {
  assert.equal(await access(rows[0],{},A,farms[B]),null);
  assert.equal(await access(rows[0],{},A,'public'),null);
  assert.equal(await access(rows[0],own,B,farms[B],fixture([rows[0]])),null);
});
test('09a switching role does not relabel the creator in the request view', () => {
  const map = isolate(pageFile,'mapRowToUi');
  for (const role of ['secretary','instructor']) {
    const item = map.call({curentUser:{role,uid:'reader'},buildSummary(){},getRequesterDisplay(){}},
      {requested_by_uid:'creator',requested_by_role:'parent',payload:{requested_by_role:'secretary'}});
    assert.deepEqual([item.requesterUid,item.requesterRole],['creator','parent']);
  }
});
test.skip('09b forged requested_by_uid/role on INSERT and UPDATE requires actual RLS, triggers and RPCs');
test('10a membership revoked during a session', async () => {
  const actor = {...rows[0]}, db = fixture([actor]);
  const session = {...actor};
  assert.ok(await access(session,{},A,farms[A],db));
  actor.is_active = false;
  assert.equal(await access(session,{},A,farms[A],db),null);
});
test('10b revoking the active parent role while secretary remains also denies the old session', async () => {
  const db = fixture([rows[0],{...rows[1],is_active:false}]);
  assert.equal(await access(rows[1],own,A,farms[A],db),null);
});
test('11a late requests from the previous context cannot overwrite the new list', async () => {
  let selected = rows[0], visible;
  const first = Promise.withResolvers(), started = Promise.withResolvers();
  const load = isolate(pageFile,'loadRequestsFromDb',{
    ensureTenantContextReady:async()=>{},
    dbTenant:()=>({from(){return this},select(){return this},order(){
      if(selected === rows[0]) { started.resolve(); return first.promise; }
      return {data:['new']};
    }})
  });
  const page = {loading:{set(){}},loadError:{set(){}},allRequests:{set(v){visible=v}},
    mapRowToUi:x=>x,autoRejectCriticalInvalidRequests(){},curentUser:selected};
  const old = load.call(page);
  await started.promise;
  page.curentUser = selected = rows[3];
  await load.call(page);
  assert.deepEqual(visible,['new']);
  first.resolve({data:['old']});
  await old;
  assert.deepEqual(visible,['new']);
});
test('11b switchMembership finishing late cannot restore the previous role', async () => {
  const first = Promise.withResolvers(), started = Promise.withResolvers();
  let current;
  const change = isolate(userFile,'switchMembership',{
    selectMembership:async(t,r)=>select(rows,t,r),listMembershipsForCurrentUser:async()=>rows,
    getCurrentFarmMeta:async()=>({schema_name:farms[A]})
  });
  const user = {auth:{currentUser:{uid:'actor'}},waitUntilReady:async()=>{},setSelectedTenant(){},
    setMemberships(){},setCurrent(data){current=data.role},tokens:{applytokens(){}},
    loadUserDetails(){if(!started.settled){started.settled=true; started.resolve();return first.promise;}}};
  const old = change.call(user,A,'secretary');
  await started.promise;
  await change.call(user,A,'parent');
  assert.equal(current,'parent');
  first.resolve();
  await old;
  assert.equal(current,'parent');
});
test('12 two tabs with shared localStorage must retain their own pair on reload', async () => {
  const shared = new Map();
  const storage = map => ({setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k)});
  const localStorage = storage(shared);
  function tab() {
    const sessionStorage = storage(new Map());
    const deps = {localStorage,sessionStorage,selectMembership:async(t,r)=>select(rows,t,r),
      listMembershipsForCurrentUser:async()=>rows,getCurrentFarmMeta:async()=>({})};
    const save = isolate(userFile,'setSelectedTenant',deps);
    const user = {auth:{currentUser:{uid:'actor'}},waitUntilReady:async()=>{},setSelectedTenant:save,
      _user$:{value:{uid:'actor'},next(v){this.value=v}},setMemberships(){},setCurrent(){},
      tokens:{applytokens(){}},loadUserDetails:async()=>({})};
    return {change:isolate(userFile,'switchMembership',deps).bind(user),
      reload:isolate(userFile,'hydrateAfterLogin',deps).bind(user)};
  }
  const one=tab(), two=tab();
  await one.change(A,'parent');
  await two.change(B,'instructor');
  const restored = await one.reload();
  assert.deepEqual([restored.selected?.tenant_id,restored.selected?.role_in_tenant],[A,'parent']);
});
test('13 separate trusted service and anonymous user', async () => {
  const db = fixture([]);
  assert.equal(await resolve(null,farms[A],A,{},db),null);
  assert.equal((await resolve(null,farms[A],A,{internal:true},db))?.uid,'INTERNAL');
  assert.equal(await resolve(null,farms[A],B,{internal:true},db),null);
});
