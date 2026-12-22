
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getAuth, signOut } from 'firebase/auth';
import { ChildRow, ParentDetails, UserDetails } from '../Types/detailes.model';
import type {
  Message, MessageRecipient, Conversation, ConversationMessage
} from '../models/messsage.model';

/** ===================== RUNTIME CONFIG (בלי מפתחות בקוד) ===================== **/
function readMeta(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  return el?.content?.trim() || null;
}

function runtime(key: string): string | null {
  const metaName = `x-${key.toLowerCase().replace(/_/g, '-')}`;
  const maybeWindow = typeof window !== 'undefined' ? (window as any) : undefined;

  let fromImportMeta: any = null;
  try {
    // יהיה זמין אם הבילדר תומך (Vite, וכו')
    fromImportMeta = (import.meta as any)?.env?.[key] ?? null;
  } catch { /* ignore */ }

  let fromProcess: any = null;
  try {
    // יהיה זמין ב-SSR/Node
    fromProcess = (process as any)?.env?.[key] ?? null;
  } catch { /* ignore */ }

  const val =
    maybeWindow?.__RUNTIME__?.[key] ??
    readMeta(metaName) ??
    fromImportMeta ??
    fromProcess ??
    null;

  return typeof val === 'string' ? val.trim() : val;
}



const SUPABASE_URL = runtime('SUPABASE_URL');
const SUPABASE_ANON_KEY = runtime('SUPABASE_ANON_KEY');
const LOGIN_BOOTSTRAP_URL = runtime('LOGIN_BOOTSTRAP_URL') ?? '/api/loginBootstrap';


/** ===================== TYPES ===================== **/
export type FarmMeta = { id: string; name: string; schema_name: string; logo_url?: string | null };
export type TenantContext = { id: string; schema: string; accessToken?: string };

export type RoleInTenant = 'parent' | 'instructor' | 'secretary' | 'manager' | 'admin' | 'coordinator' | 'independent';
export type Membership = { tenant_id: string; role_in_tenant: RoleInTenant; farm: FarmMeta | null };

const farmMetaCache = new Map<string, FarmMeta | null>();

type BootstrapResp = {
  access_token: string;
  farm: FarmMeta;
  role_in_tenant: RoleInTenant;
};

/** ===================== STATE ===================== **/
export let supabase: SupabaseClient | null = null;
let authBearer: string | null = null;
let currentTenant: TenantContext | null = null;
let currentFarmMeta: FarmMeta | null = null;
let refreshTimer: any = null;

let currentRoleInTenant: string | null = null;
let sessionVersion = 0;
// מאזינים לשינוי טננט (למשל כדי לרענן UI/ראוטרים)
type TenantListener = (ctx: TenantContext | null) => void;
const tenantListeners = new Set<TenantListener>();
export function onTenantChange(cb: TenantListener): () => void {
  tenantListeners.add(cb);
  return () => tenantListeners.delete(cb);
}
function notifyTenantChange() {
  for (const cb of tenantListeners) { try { cb(currentTenant); } catch { } }
}

// לזכור את בקשת הבוטסטרפ האחרונה – לרענון טוקן לאותו טננט/רול
let _lastBootstrap: { tenantId?: string; roleInTenant?: string | null } = {};


/** ===================== CLIENT ===================== **/
function makeClient(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('Missing Supabase runtime config');

  const storageKey = `sb-${currentTenant?.id ?? 'neutral'}-auth`;

  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storageKey,
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      lock: async (_n, _t, fn) => await fn(),
    },
    global: {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        ...(authBearer ? { Authorization: `Bearer ${authBearer}` } : {}),
      },
    },
  });
}

export function getSupabaseClient(): SupabaseClient {
  if (!supabase) supabase = makeClient();
  return supabase;
}

export function requireTenant(): TenantContext {
  if (!currentTenant?.schema) throw new Error('Tenant context is not set. Call setTenantContext() first.');
  return currentTenant;
}

let _baseClient: any | null = null;
let _schemaClients: Record<string, any> = {};
export function db(schema?: string) {
  const base = getSupabaseClient();
  if (_baseClient !== base) { _baseClient = base; _schemaClients = {}; }
  const effectiveSchema = schema ?? requireTenant().schema;
  if (!_schemaClients[effectiveSchema]) _schemaClients[effectiveSchema] = base.schema(effectiveSchema);
  return _schemaClients[effectiveSchema];
} let _dbTenantImpl = () => db();
let _dbPublicImpl = () => db('public');

export function dbTenant() {
  return _dbTenantImpl();
}

export function dbPublic() {
  return _dbPublicImpl();
}

// לטסטים בלבד:
export function setDbTenantForTests(fn: () => any) {
  _dbTenantImpl = fn;
}

export function resetDbForTests() {
  _dbTenantImpl = () => db();
  _dbPublicImpl = () => db('public');
}

export function clearDbCache() { _schemaClients = {}; }

let _ctxLock: Promise<void> | null = null;

export async function setTenantContext(ctx: TenantContext) {
  const run = async () => {
    currentTenant = { ...ctx };
    authBearer = ctx.accessToken ?? null;
    supabase = makeClient();
    clearDbCache();
    clearTimeout(refreshTimer);
    if (authBearer) scheduleTokenRefresh(authBearer);
    notifyTenantChange();                 // <-- הוספה
  };
  _ctxLock = (_ctxLock ?? Promise.resolve()).then(run);
  await _ctxLock;
}

export async function clearTenantContext() {
  sessionVersion++;
  currentRoleInTenant = null;
  currentFarmMeta = null;
  _lastBootstrap = {};
  clearMembershipCache();
  userCache = null;
  currentTenant = null;
  authBearer = null;
  clearTimeout(refreshTimer);
  refreshTimer = null;
  supabase = makeClient();
  clearDbCache();
  try { await supabase.auth.signOut(); } catch { }
  notifyTenantChange();                   // <-- הוספה
}

export async function logout(): Promise<void> {
  await clearTenantContext();
  await signOut(getAuth());
}

/** ===================== BASIC USER/FARM ===================== **/
export async function getCurrentUserData(): Promise<any> {
  const currentUser = getAuth().currentUser;
  if (!currentUser) return null;
  const { data } = await getSupabaseClient().from('users').select('*').eq('uid', currentUser.uid).maybeSingle();
  return data ?? null;
}
export function getCurrentRoleInTenantSync(): RoleInTenant | null {
  return (currentRoleInTenant as RoleInTenant) ?? null;
}

export async function getFarmMetaById(farmId: string): Promise<FarmMeta | null> {
  const cached = farmMetaCache.get(farmId);

  // ✅ אם יש בקאש וגם יש name – מחזירים
  if (cached && cached.name) {
    return cached;
  }

  // אחרת נביא מה-DB (כולל name)
  const { data, error } = await getSupabaseClient()
    .from('farms')
    .select('id, name, schema_name, logo_url')
    .eq('id', farmId)
    .maybeSingle();

  if (error) {
    console.error('[getFarmMetaById] error', error);
  }

  const dbMeta = (data as FarmMeta) ?? null;

  // אם כבר היה cached בלי name – נמזג כדי לא לאבד logo_url וכו'
  const merged = dbMeta
    ? { ...(cached ?? {}), ...dbMeta }
    : cached ?? null;

  if (merged) {
    farmMetaCache.set(farmId, merged);
  } else {
    farmMetaCache.delete(farmId);
  }

  return merged;
}


/** ===================== CACHES ===================== **/
export function getCurrentFarmMetaSync(): FarmMeta | null { return currentFarmMeta; }
export async function getCurrentFarmMeta(opts?: { refresh?: boolean }): Promise<FarmMeta | null> {
  const tenant = requireTenant();

  if (!currentFarmMeta || opts?.refresh || !currentFarmMeta.name) {
    const fromDb = await getFarmMetaById(tenant.id);
    if (currentTenant?.id !== tenant.id) return null;
    if (fromDb) {
      currentFarmMeta = { ...(currentFarmMeta ?? {}), ...fromDb };
    } else {
      currentFarmMeta = null;
    }
  }

  return currentFarmMeta;
}

export async function getCurrentFarmName(opts?: { refresh?: boolean }): Promise<string | null> {
  const meta = await getCurrentFarmMeta(opts); return meta?.name ?? null;
}

type ResolveOpts = {
  tenantId?: string | null;         // אילוץ טננט מסוים (מומלץ להעביר!)
  roleInTenant?: string | null;     // אופציונלי: אילוץ role בתוך הטננט
};

/** ===================== DETAILS ===================== **/
async function resolveRoleAndFarm(
  dbcTenant: ReturnType<typeof db>,
  dbcPublic: ReturnType<typeof db>,
  uid: string,
  opts: ResolveOpts = {}
): Promise<{
  targetTable: string | null;
  role: string | null;
  role_in_tenant: string | null;
  roleId: number | null;
  farmId: number | null;
  farmName: string | null;
}> {
  // ננסה לנעול טננט לפי הקשר קיים אם לא הועבר במפורש
  let ctxTenantId: string | null = null;
  try { ctxTenantId = requireTenant().id; } catch { /* no context yet */ }

  const wantedTenantId = opts.tenantId ?? ctxTenantId ?? null;
  const wantedRole = opts.roleInTenant ?? null;

  // בונים שאילתה שמחזירה מקסימום שורה אחת (uid + tenant_id [+ role])
  let q = dbcPublic
    .from('tenant_users')
    .select('tenant_id, role_id, role_in_tenant, is_active')
    .eq('uid', uid)
    .eq('is_active', true);

  if (wantedTenantId) q = q.eq('tenant_id', wantedTenantId);
  if (wantedRole) q = q.eq('role_in_tenant', wantedRole as any);

  // נסיון ראשון: maybeSingle — ואם יש ריבוי שורות ניפול ללימיט 1
  let tu: any | null = null;
  const firstTry = await q.maybeSingle();
  if (!firstTry.error) {
    tu = firstTry.data ?? null;
  } else {
    // 406 / Ambiguous result וכו' — נביא שורה אחת מפורשות
    const { data: list } = await q.limit(1);
    tu = (list && list[0]) || null;
  }

  const farmId = tu?.tenant_id ?? wantedTenantId ?? null;
  const roleId = tu?.role_id ?? null;
  const role_in_tenant = (tu?.role_in_tenant as string | null) ?? wantedRole ?? null;
  let roleStr: string | null = role_in_tenant;
  let targetTable: string | null = null;

  // ניסיון לפי role_id → role.description/table
  if (roleId != null) {
    const { data: rr } = await dbcTenant
      .from('role')
      .select('id, description, table')
      .eq('id', roleId)
      .maybeSingle();
    if (rr?.table) {
      targetTable = rr.table as string;
      roleStr = (rr.description as string) ?? roleStr;
    }
  }

  // ניסיון לפי description → table
  if (!targetTable && roleStr) {
    const { data: rr2 } = await dbcTenant
      .from('role')
      .select('table')
      .eq('description', roleStr)
      .maybeSingle();
    if (rr2?.table) targetTable = rr2.table as string;
  }

  // שם חווה
  let farmName: string | null = null;
  if (farmId != null) {
    const { data: farm } = await dbcPublic
      .from('farms')
      .select('name')
      .eq('id', farmId)
      .maybeSingle();
    farmName = (farm?.name as string) ?? null;
  }

  // fallback: חיפוש טבלה לפי מופע uid (בטננט הנוכחי בלבד)
  if (!targetTable) {
    const { data: roles } = await dbcTenant.from('role').select('table');
    for (const r of roles ?? []) {
      const tbl = r.table as string;
      if (!tbl) continue;
      const { data } = await dbcTenant.from(tbl).select('uid').eq('uid', uid).limit(1);
      if (data && data.length) { targetTable = tbl; break; }
    }
  }

  return { targetTable, role: roleStr ?? null, role_in_tenant, roleId, farmId, farmName };
}

let userCache: { key: string; data: UserDetails; expires: number } | null = null;

export async function getCurrentUserDetails(
  select = 'uid, first_name, last_name, id_number',
  options?: { cacheMs?: number }
): Promise<UserDetails | null> {
  const tenant = requireTenant();
  const fbUser = getAuth().currentUser;


  if (!fbUser) throw new Error('No Firebase user is logged in.');

  const ttl = options?.cacheMs ?? 60_000;
  const activeRole = currentRoleInTenant;
  const cacheKey = `${tenant.schema}|${fbUser.uid}|${activeRole ?? ''}|${select}`;
  if (userCache && userCache.key === cacheKey && userCache.expires > Date.now()) return userCache.data;

  const dbcTenant = db();         // סכימת הטננט הנוכחית
  const dbcPublic = db('public');

  // ננעלים לטננט הנבחר כדי לא להתבלבל בין חוות שונות
  const { targetTable, role, role_in_tenant, roleId, farmId, farmName } =
    await resolveRoleAndFarm(dbcTenant, dbcPublic, fbUser.uid, {
      tenantId: tenant.id,
      roleInTenant: activeRole,
    });


  if (!targetTable) return null;

  // במקום maybeSingle: מביאים את כל הרשומות עבור ה-uid ובוחרים אחת דטרמיניסטית
  const { data: rows, error } = await dbcTenant
    .from(targetTable)
    .select('*')                 // מביא * כדי שנוכל לדרג לפי שדות אם קיימים
    .eq('uid', fbUser.uid);

  if (error) throw error;


  const list = (rows ?? []) as any[];
  if (!list.length) return null;

  // פונקציית בחירה דטרמיניסטית כשיש כפילויות:
  const pickBest = (arr: any[]) => {
    if (arr.length === 1) {
      return arr[0];
    }

    // 1) is_active === true אם קיים
    let filtered = arr;
    if (arr.some(r => 'is_active' in r)) {
      const actives = arr.filter(r => r.is_active === true);
      if (actives.length) filtered = actives;
    }

    // 2) לפי updated_at אם קיים
    if (filtered.some(r => 'updated_at' in r && r.updated_at)) {
      filtered = [...filtered].sort((a, b) => new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime());
      return filtered[0];
    }

    // 3) לפי created_at אם קיים
    if (filtered.some(r => 'created_at' in r && r.created_at)) {
      filtered = [...filtered].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      return filtered[0];
    }

    // 4) לפי id (אם נומרי/מספיק להשוואה)
    if (filtered.some(r => 'id' in r)) {
      filtered = [...filtered].sort((a, b) => {
        const ax = typeof a.id === 'number' ? a.id : parseInt(a.id, 10) || 0;
        const bx = typeof b.id === 'number' ? b.id : parseInt(b.id, 10) || 0;
        return bx - ax;
      });
      return filtered[0];
    }

    // 5)fallback: פשוט הראשונה בסדר קבוע
    return filtered[0];
  };

  const rec: any = pickBest(list);
  const address = rec.address ?? rec.adress ?? null;

  const result: UserDetails = {
    uid: rec.uid ?? fbUser.uid,
    first_name: rec.first_name ?? null,
    last_name: rec.last_name ?? null,
    id_number: rec.id_number ?? null,
    address,
    phone: rec.phone ?? null,
    email: rec.email ?? null,
    role,
    role_in_tenant: role_in_tenant ?? null,
    role_id: roleId,
    farm_id: farmId,
    farm_name: farmName,
  };

  userCache = { key: cacheKey, data: result, expires: Date.now() + ttl };
  return result;
}
const farmLogoCache = new Map<string, string | null>();

// ✅ מחזיר את ה-URL כמו שהוא שמור בטבלה, בלי לגעת ב-Storage בכלל
export async function getCurrentFarmLogoUrl(): Promise<string | null> {
  const ctx = requireTenant(); // חייב להיות קונטקסט טננט
  const { data, error } = await dbPublic()
    .from('farms')
    .select('logo_url')
    .eq('id', ctx.id)
    .maybeSingle();
  if (error) throw error;
  const url = (data?.logo_url || '').trim();
  return url || null;
}

export async function getFarmLogoUrl(farmIdOrSchema: string): Promise<string | null> {
  const { data, error } = await dbPublic()
    .from('farms')
    .select('logo_url')
    .or(`id.eq.${farmIdOrSchema},schema_name.eq.${farmIdOrSchema}`)
    .maybeSingle();
  if (error) throw error;
  const url = (data?.logo_url || '').trim();
  return url || null;
}


/** ===================== BOOTSTRAP + TOKEN REFRESH ===================== **/
export async function bootstrapSupabaseSession(tenantId?: string, roleInTenant?: string): Promise<BootstrapResp> {
  const version = sessionVersion;
  const originalContext = currentTenant;
  const user = getAuth().currentUser;
  if (!user) throw new Error('No Firebase user');
  const idToken = await user.getIdToken(true);

  const qs = new URLSearchParams();
  if (tenantId) { qs.set('tenantId', tenantId); qs.set('tenant_id', tenantId); }
  if (roleInTenant) { qs.set('role', roleInTenant); qs.set('role_in_tenant', roleInTenant); }

  const url = qs.toString() ? `${LOGIN_BOOTSTRAP_URL}?${qs}` : LOGIN_BOOTSTRAP_URL;

  const res = await fetch(url, { headers: { Authorization: `Bearer ${idToken}` } });
  const raw = await res.text();
  let parsed: any = null; try { parsed = JSON.parse(raw); } catch { }
  if (!res.ok) throw new Error(parsed?.error || `loginBootstrap failed: ${res.status}`);

  const data = parsed as BootstrapResp;

  if (version !== sessionVersion || (originalContext && originalContext !== currentTenant &&
      (tenantId !== currentTenant?.id || roleInTenant !== currentRoleInTenant)) || getAuth().currentUser?.uid !== user.uid) {
    throw new Error('ההתחברות השתנתה בזמן טעינת החווה');
  }
  if (!data?.access_token || !data.farm?.schema_name || !data.farm.id || !data.role_in_tenant ||
      (tenantId && data.farm.id !== tenantId) || (roleInTenant && data.role_in_tenant !== roleInTenant)) {
    throw new Error('החווה או התפקיד אינם תואמים לבחירה');
  }
  currentRoleInTenant = data.role_in_tenant;
  currentFarmMeta = data.farm;
  _lastBootstrap = { tenantId: data.farm.id, roleInTenant: currentRoleInTenant };
  userCache = null;
  await setTenantContext({ id: data.farm.id, schema: data.farm.schema_name, accessToken: data.access_token });
  return data;
}

function scheduleTokenRefresh(jwt: string) {
  try {
    const body = jwt.split('.')[1] || '';
    const base64Decode = (b64: string) => {
      if (typeof atob === 'function') return atob(b64);
      if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64').toString('utf-8');
      throw new Error('No base64 decoder available');
    };
    const parsed = JSON.parse(base64Decode(body));
    const exp = Number(parsed?.exp);
    if (!exp || Number.isNaN(exp)) return;

    const msLeft = exp * 1000 - Date.now();
    const delay = Math.max(msLeft - 60_000, 10_000);

    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(async () => {
      if (jwt !== authBearer) return;
      try {
        const tId =
          _lastBootstrap.tenantId ??
          currentTenant?.id ??
          (typeof localStorage !== 'undefined' ? localStorage.getItem('selectedTenant') ?? undefined : undefined);
        const rIn = _lastBootstrap.roleInTenant ?? currentRoleInTenant ?? undefined;
        await bootstrapSupabaseSession(tId, rIn);
      } catch (e) {
        console.warn('token refresh failed', e);
      }
    }, delay);
  } catch (e) {
    console.debug('scheduleTokenRefresh skipped:', (e as any)?.message ?? e);
  }
}


/** ===================== MEMBERSHIPS (multi-tenant) ===================== **/
let membershipsCache: Membership[] = [];
export function clearMembershipCache() { membershipsCache = []; }

export async function listMembershipsForCurrentUser(force = false): Promise<Membership[]> {
  const fb = getAuth().currentUser;
  if (!fb) throw new Error('No Firebase user');
  if (!force && membershipsCache.length) return membershipsCache;

  // מביאים רק מזהים ותפקיד
  const { data, error } = await dbPublic()
    .from('tenant_users')
    .select('tenant_id, role_in_tenant')
    .eq('uid', fb.uid)
    .eq('is_active', true);

  if (error) throw error;

  // הקלדנו את המערך כדי למנוע any/unknown
  type RowTU = { tenant_id: string; role_in_tenant: RoleInTenant | null };
  const rows = ((data ?? []) as RowTU[]).filter(r => !!r.role_in_tenant);

  // במקום metas[i] – נבנה מפה לפי tenant_id (בטוח יותר מהסתמכות על אינדקס)
  const metaById = new Map<string, FarmMeta | null>();
  await Promise.all(
    rows.map(async (r) => {
      const meta = await getFarmMetaById(r.tenant_id);
      metaById.set(r.tenant_id, meta);
    })
  );

  if (getAuth().currentUser?.uid !== fb.uid) throw new Error('המשתמש התחלף');
  membershipsCache = rows.map((r) => ({
    tenant_id: r.tenant_id,
    role_in_tenant: r.role_in_tenant!,
    farm: metaById.get(r.tenant_id) ?? null,
  }));

  return membershipsCache;
}



export function selectedMembership(memberships: Membership[], tenant: TenantContext | null,
    role: RoleInTenant | null, farm: FarmMeta | null): Membership | null {
  if (!tenant || !role) return null;
  return memberships.find(m => m.tenant_id === tenant.id && m.role_in_tenant === role)
    ?? (farm?.id === tenant.id && farm.schema_name === tenant.schema
      ? { tenant_id: tenant.id, role_in_tenant: role, farm } : null);
}

export function getSelectedMembershipSync(): Membership | null {
  return selectedMembership(membershipsCache, currentTenant, getCurrentRoleInTenantSync(), currentFarmMeta);
}

export async function selectMembership(tenantId: string, roleInTenant?: string): Promise<Membership> {
  const version = ++sessionVersion;
  const list = await listMembershipsForCurrentUser(true);
  if (version !== sessionVersion) throw new Error('בחירת החווה השתנתה');
  const chosen = list.find(m => m.tenant_id === tenantId && (!roleInTenant || m.role_in_tenant === roleInTenant));
  if (!chosen) throw new Error('אין הרשאה לתפקיד בחווה שנבחרה');

  const boot = await bootstrapSupabaseSession(tenantId, chosen.role_in_tenant);
  if (version !== sessionVersion) throw new Error('בחירת החווה השתנתה');

  const normalized: Membership = {
    tenant_id: boot.farm.id,
    role_in_tenant: (boot.role_in_tenant as RoleInTenant) ?? chosen.role_in_tenant,
    farm: boot.farm,
  };

  clearDbCache();
  userCache = null as any;
  clearMembershipCache();

  currentFarmMeta = boot.farm;

  // ✅ מעדכנים רק את הממברשיפ שבאמת בחרנו (tenant + role)
  membershipsCache = list.map(m =>
    m.tenant_id === chosen.tenant_id &&
      m.role_in_tenant === chosen.role_in_tenant
      ? normalized
      : m
  );

  _lastBootstrap = { tenantId: normalized.tenant_id, roleInTenant: normalized.role_in_tenant };
  currentRoleInTenant = normalized.role_in_tenant;

  localStorage.setItem('selectedTenant', normalized.tenant_id);
  return normalized;
}


/** ===================== PARENT API (per-tenant) ===================== **/
export async function getCurrentParentDetails(
  select = 'uid, first_name, last_name, id_number, address, phone, email',
  options?: { cacheMs?: number }
): Promise<ParentDetails | null> {
  const tenant = requireTenant(); // חייב להיות context פעיל
  const fbUser = getAuth().currentUser;
  if (!fbUser) throw new Error('No Firebase user is logged in.');

  const dbc = db(tenant.schema);
  // חיפוש לפי uid (ברירת מחדל)
  const { data: byUid, error: errUid } = await dbc
    .from('parents')
    .select(select)
    .eq('uid', fbUser.uid)
    .maybeSingle();

  if (!errUid && byUid) return byUid as unknown as ParentDetails;

  // נפילה אחורה לפי user.public.parent_id אם קיים
  const appUser = await getCurrentUserData();
  if (appUser?.parent_id) {
    const { data: byId } = await dbc
      .from('parents')
      .select(select)
      .eq('id', appUser.parent_id as string)
      .maybeSingle();
    return (byId as unknown as ParentDetails) ?? null;
  }
  return null;
}

export async function fetchCurrentParentDetails(
  select = 'uid, first_name, last_name, phone, email, id_number, address',
  options?: { cacheMs?: number }
): Promise<{ ok: boolean; data: ParentDetails | null; error?: string }> {
  try {
    const data = await getCurrentParentDetails(select, options);
    return { ok: true, data };
  } catch (e: any) {
    return { ok: false, data: null, error: e?.message ?? 'Unknown error' };
  }
}

/** ===================== CHILDREN API (per-tenant) ===================== **/
export async function getMyChildren(
  select = 'child_uuid, first_name, last_name, gov_id, birth_date, parent_uid, status'
): Promise<ChildRow[]> {
  await ensureTenantContextReady();

  const uid = (await getCurrentUserData())?.uid;
  if (!uid) throw new Error('No Firebase user');

  const dbc = db(); // סכימת ה-tenant הנוכחית
  const { data, error } = await dbc
    .from('children')
    .select(select)
    .eq('parent_uid', uid)                   // ✅ סינון לפי ההורה המחובר
    .order('first_name', { ascending: true })
    .order('last_name', { ascending: true });

  if (error) throw error;
  return (data ?? []) as unknown as ChildRow[];
}

export async function fetchMyChildren(
  select = 'child_uuid, first_name, last_name, gov_id, birth_date, parent_uid, status'
): Promise<{ ok: boolean; data: ChildRow[]; error?: string }> {
  try {
    const data = await getMyChildren(select);
    return { ok: true, data };
  } catch (e: any) {
    return { ok: false, data: [], error: e?.message ?? 'Unknown error' };
  }
}

export async function fetchActiveChildrenForTenant(
  select = 'child_uuid, first_name, last_name, instructor_id, status, gender, birth_date'
): Promise<{ ok: boolean; data: ChildRow[]; error?: string }> {
  try {
    await ensureTenantContextReady();

    const { data, error } = await dbTenant()
      .from('children')
      .select(select)
      .in('status', ['Active', 'Deletion Scheduled', 'Pending Deletion Approval'])
      .order('first_name', { ascending: true })
      .order('last_name', { ascending: true });

    if (error) throw error;
    return { ok: true, data: (data ?? []) as unknown as ChildRow[] };
  } catch (e: any) {
    return { ok: false, data: [], error: e?.message ?? 'Unknown error' };
  }
}

export async function fetchCurrentFarmName(
  opts?: { refresh?: boolean }
): Promise<{ ok: boolean; data: string | null; error?: string }> {
  try {
    const name = await getCurrentFarmName(opts);
    return { ok: true, data: name };
  } catch (e: any) {
    return { ok: false, data: null, error: e?.message ?? 'Unknown error' };
  }
}

export async function ensureTenantContextReady(): Promise<void> {
  if (currentTenant?.schema) return;

  const stored = localStorage.getItem('selectedTenant');
  if (stored) {
    await bootstrapSupabaseSession(stored, currentRoleInTenant ?? undefined);
    return;
  }

  const list = await listMembershipsForCurrentUser(true);
  if (!list.length) throw new Error('No memberships for current user');
  await selectMembership(list[0].tenant_id, list[0].role_in_tenant);
}

export type RequiredAgreementRow = {
  agreement_id: string;
  agreement_code: string;
  title: string;
  scope: 'per_child' | 'per_parent';
  version_id: string;
  body_md?: string | null;
  storage_path?: string | null;
  accepted: boolean;
};

export async function rpcGetRequiredAgreements(childId: string, parentUid: string, activityTag?: string | null) {
  const tenant = requireTenant();
  const { data, error } = await getSupabaseClient().rpc('get_required_agreements', {
    tenant_schema: tenant.schema,
    child: childId,
    parent: parentUid,
    activity_tag: activityTag ?? null
  });
  if (error) throw error;
  return (data ?? []) as RequiredAgreementRow[];
}

export async function insertAgreementAcceptance(
  db: any,
  opts: {
    versionId: string;
    parentUid: string;
    childId?: string | null;
    firstNameSnapshot?: string | null;
    lastNameSnapshot?: string | null;
    roleSnapshot?: string | null;
    ip?: string | null;
    userAgent?: string | null;
    signaturePath?: string | null;
  }) {
  const { data, error } = await db().from('user_agreement_acceptances').insert({
    agreement_version_id: opts.versionId,
    parent_user_id: opts.parentUid,
    child_id: opts.childId ?? null,
    first_name_snapshot: opts.firstNameSnapshot ?? null,
    last_name_snapshot: opts.lastNameSnapshot ?? null,
    role_snapshot: opts.roleSnapshot ?? 'parent',
    ip: opts.ip ?? null,
    user_agent: opts.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : null),
    signature_path: opts.signaturePath ?? null
  }).select().single();

  if (error) throw error;
  return data;
}


// === Parents listing (per-tenant) ===
export type ParentRow = {
  id: string;
  uid: string | null;
  first_name: string;
  last_name: string;
  phone?: string | null;
  email?: string | null;
  address?: any;
  is_active?: boolean | null;
  created_at?: string | null;
};
export type ListParentsOpts = {
  select?: string;
  search?: string | null;
  limit?: number;
  offset?: number;
  orderBy?: 'first_name' | 'last_name' | 'created_at';
  ascending?: boolean;
};

// ליד שאר ה־types למודולים של מזכירה
export type SecretaryChargeRow = {
  id: string;
  parent_uid: string;
  parent_name: string;
  parent_phone: string | null;
  parent_email: string | null;
  card_last4: string | null;
  amount: number;
  method: 'one_time' | 'subscription';
  payment_method: string | null;   // 👈 להוסיף
  date: string;                 // YYYY-MM-DD מהטבלה
  invoice_url: string | null;
  is_external: boolean;
  invoice_status?: string | null;
  tranzila_invoice_url?: string | null;
  office_note: string | null;     // uid = 1111.. או ללא התאמת הורה
};
export type SecretaryRiderPaymentRow = {
  id: string;
  rider_uid: string;
  rider_name: string;
  rider_phone: string | null;
  rider_email: string | null;
  rider_status: string | null;
  amount: number;
  method: string | null;
  status: string;
  date: string;
  invoice_url: string | null;
  tranzila_invoice_url: string | null;
  charge_id: string | null;
  card_last4: string | null;
};
export type ParentChargeRow = {
  id: string;
  parent_uid: string;

  period_start: string | null;   // YYYY-MM-DD
  period_end: string | null;     // YYYY-MM-DD
  description: string | null;

  amount_agorot: number;         // סכום החיוב הכולל באגורות
  paid_agorot?: number | null;   // סכום ששולם/זוכה עבור החיוב (גם שלילי)
  status: 'draft' | 'pending' | 'paid' | 'failed' | 'cancelled';

  created_at: string;            // timestamp
};


export type ListChargesForSecretaryOpts = {
  search?: string | null;       // חיפוש לפי שם, טלפון, אימייל או UID
  limit?: number;
  offset?: number;
};


/** מחזיר את כל ההורים בחווה (כלומר בסכימת ה-tenant הנוכחי) */
export async function listParents(opts: ListParentsOpts = {}): Promise<{ rows: ParentRow[]; count?: number | null }> {
  const tenant = requireTenant();

  const dbc = db(tenant.schema);

  const select = opts.select ?? 'uid, first_name, last_name, extra_notes, address, phone, email';
  let q = dbc.from('parents').select(select, { count: 'exact' });

  if (opts.search?.trim()) {
    const s = `%${opts.search.trim()}%`;
    q = q.or(`first_name.ilike.${s},last_name.ilike.${s},email.ilike.${s},phone.ilike.${s}`);
  }
  const orderBy = opts.orderBy ?? 'last_name, first_name';
  const ascending = opts.ascending ?? true;
  q = q.order(orderBy, { ascending });

  const limit = Math.max(1, opts.limit ?? 50);
  const offset = Math.max(0, opts.offset ?? 0);
  q = q.range(offset, offset + limit - 1);

  const { data, error, count } = await q;

  if (error) throw error;


  return { rows: (data ?? []) as unknown as ParentRow[], count: count ?? null };
}


export async function listInbox(options?: {
  status?: ('open' | 'pending' | 'closed')[]; search?: string | null; limit?: number; offset?: number;
}): Promise<Conversation[]> {
  const dbc = db(); // סכימת ה-tenant
  let q = dbc.from('conversations')
    .select('id, subject, status, updated_at, created_at, opened_by_parent_uid, tags')
    .order('updated_at', { ascending: false });

  if (options?.status?.length) q = q.in('status', options.status as any);
  if (options?.search?.trim()) {
    const s = `%${options.search.trim()}%`;
    q = q.or(`subject.ilike.${s}`);
  }
  const { data, error } = await q.range(options?.offset ?? 0, (options?.offset ?? 0) + (options?.limit ?? 20) - 1);
  if (error) throw error;

  // obfuscation-light: אפשר להעשיר בשם הורה בלוקאפ מה-view אם יש
  return (data ?? []) as unknown as Conversation[];
}

export async function getThread(conversationId: string): Promise<{ conv: Conversation | null; msgs: ConversationMessage[] }> {
  const dbc = db();
  const [{ data: conv }, { data: msgs, error: e2 }] = await Promise.all([
    dbc.from('conversations').select('*').eq('id', conversationId).maybeSingle(),
    dbc.from('conversation_messages').select('*').eq('conversation_id', conversationId).order('created_at', { ascending: true })
  ]);
  if (e2) throw e2;
  return { conv: (conv as any) ?? null, msgs: (msgs ?? []) as unknown as ConversationMessage[] };
}

export async function replyToThread(conversationId: string, body_md: string): Promise<ConversationMessage> {
  const dbc = db();
  const me = await getCurrentUserDetails('uid, role_in_tenant', { cacheMs: 0 });
  const senderRole = (me?.role_in_tenant as any) ?? 'secretary';
  const { data, error } = await dbc.from('conversation_messages').insert({
    conversation_id: conversationId,
    body_md,
    sender_role: senderRole,
    sender_uid: getAuth().currentUser?.uid ?? 'unknown',
    has_attachment: false
  }).select().single();
  if (error) throw error;
  // עדכון סטטוס ל-pending (מחכה להורה)
  await dbc.from('conversations').update({ status: 'pending' }).eq('id', conversationId);
  return data as any;
}

export async function sendBroadcast(payload: {
  subject?: string | null;
  body_md: string;
  channels: { inapp: boolean; email?: boolean; sms?: boolean };
  audience: { type: 'all' | 'manual' | 'single'; parentUids?: string[]; singleUid?: string | null };
  scheduled_at?: string | null;
}): Promise<{ message: Message; recipients: number }> {
  const dbc = db();
  // 1) יצירת רשומת הודעה
  const { data: msg, error: e1 } = await dbc.from('messages').insert({
    subject: payload.subject ?? null,
    body_md: payload.body_md,
    channel_inapp: !!payload.channels.inapp,
    channel_email: !!payload.channels.email,
    channel_sms: !!payload.channels.sms,
    audience_type: payload.audience.type,
    audience_ref: payload.audience ?? null,
    scheduled_at: payload.scheduled_at ?? null,
    status: payload.scheduled_at ? 'scheduled' : 'sent'
  }).select().single();
  if (e1) throw e1;

  // 2) בניית נמענים
  let parentUids: string[] = [];
  if (payload.audience.type === 'all') {
    // כל ההורים הפעילים
    const { data: parents } = await dbc.from('parents').select('uid').eq('is_active', true);
    parentUids = (parents ?? []).map((p: any) => p.uid).filter(Boolean);
  } else if (payload.audience.type === 'manual') {
    parentUids = payload.audience.parentUids ?? [];
  } else if (payload.audience.type === 'single' && payload.audience.singleUid) {
    parentUids = [payload.audience.singleUid];
  }
  parentUids = Array.from(new Set(parentUids));

  // 3) הזרקת recipients
  if (parentUids.length) {
    const rows = parentUids.map(uid => ({
      message_id: (msg as any).id,
      recipient_parent_uid: uid,
      delivery_status: payload.scheduled_at ? 'pending' : 'sent'
    }));
    const { error: e2 } = await dbc.from('message_recipients').insert(rows);
    if (e2) throw e2;
  }

  return { message: msg as any, recipients: parentUids.length };
}

export async function listSent(limit = 20, offset = 0): Promise<(Message & { recipients_count?: number })[]> {
  const dbc = db();
  const { data, error } = await dbc
    .from('messages')
    .select('id, subject, status, sent_at, scheduled_at, channel_inapp, channel_email, channel_sms', { count: 'exact' })
    .order('sent_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return (data ?? []) as any[];
}

export async function listAllChargesForSecretary(opts: {
  limit: number;
  offset: number;
  search: string | null;
}): Promise<{ rows: SecretaryChargeRow[]; count: number | null }> {
  const { limit, offset, search } = opts;

  let query = dbTenant()
    .from('v_secretary_payments') // ה־VIEW שבנינו
    .select('*', { count: 'exact' })
    .order('date', { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) {
  const cleanSearch = search.trim();
  const digitsOnly = cleanSearch.replace(/\D/g, '');

  if (/^\d{4}$/.test(digitsOnly)) {
    // חיפוש מדויק לפי ארבע ספרות אחרונות
    query = query.eq('card_last4', digitsOnly);
  } else {
    const s = `%${cleanSearch}%`;

    query = query.or(
      `parent_name.ilike.${s},parent_phone.ilike.${s},parent_email.ilike.${s},parent_uid.ilike.${s}`
    );
  }
}

  const { data, error, count } = await query;

  if (error) {
    console.error('[listAllChargesForSecretary] error', error);
    throw error;
  }

  return {
    rows: (data as SecretaryChargeRow[]) ?? [],
    count: count ?? null,
  };
}
export async function listAllRiderPaymentsForSecretary(opts: {
  limit: number;
  offset: number;
  search: string | null;
}): Promise<{ rows: SecretaryRiderPaymentRow[]; count: number | null }> {
  const { limit, offset, search } = opts;

  let query = dbTenant()
    .from('v_secretary_rider_payments')
    .select('*', { count: 'exact' })
    .order('date', { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) {
  const cleanSearch = search.trim();
  const digitsOnly = cleanSearch.replace(/\D/g, '');

  if (/^\d{4}$/.test(digitsOnly)) {
    query = query.eq('card_last4', digitsOnly);
  } else {
    const s = `%${cleanSearch}%`;

    query = query.or(
      `rider_name.ilike.${s},rider_phone.ilike.${s},rider_email.ilike.${s},rider_uid.ilike.${s}`
    );
  }
}

  const { data, error, count } = await query;

  if (error) {
    console.error('[listAllRiderPaymentsForSecretary] error', error);
    throw error;
  }

  return {
    rows: (data as SecretaryRiderPaymentRow[]) ?? [],
    count: count ?? null,
  };
}
export async function listChargesForParent(args: {
  parentUid: string;
}): Promise<ParentChargeRow[]> {
  const { parentUid } = args;

  const { data, error } = await dbTenant()
    .from('v_parent_charges')
    .select('*')
    .eq('parent_uid', parentUid)
    .order('period_start', { ascending: false });

  if (error) {
    console.error('[listChargesForParent] error', error);
    throw error;
  }

  return (data ?? []) as ParentChargeRow[];
}


//////זיכויים-----

export type ParentCreditInput = {
  parent_uid: string;
  amount_agorot: number;   // זיכוי חיובי – אנחנו נרשום אותו כערך שלילי
  reason: string;
};
export async function createParentCredit(input: {
  parent_uid: string;
  amount_agorot: number;
  reason: string;
  related_charge_id?: string | null;
  child_id: string;
}): Promise<void> {
  const {
    parent_uid,
    amount_agorot,
    reason,
    related_charge_id,
    child_id,
  } = input;

  if (requireTenant().schema === 'bereshit_farm') {
    const { error } = await dbTenant().rpc('edit_parent_billing', {
      p_action: 'credit', p_parent_uid: parent_uid, p_child_id: child_id,
      p_charge_id: related_charge_id ?? null, p_amount: Math.abs(amount_agorot), p_reason: reason,
    });
    if (error) throw error;
    return;
  }
  const { error } = await dbTenant()
    .from('parent_credits')
    .insert({
      parent_uid,
      amount_agorot: Math.abs(amount_agorot),
      reason,
      related_charge_id: related_charge_id ?? null,
      child_id,
    });

  if (error) {
    console.error('[createParentCredit] error', error);
    throw error;
  }
}
export async function listChargesForBilling(opts: {
  parentUid?: string | null;
}): Promise<ParentChargeRow[]> {
  const { parentUid } = opts;

  let query = dbTenant()
    .from('v_parent_charges')   // VIEW שצריך להחזיר את השדות של ParentChargeRow
    .select('*')
    .order('period_start', { ascending: false });

  if (parentUid && parentUid.trim()) {
    query = query.eq('parent_uid', parentUid.trim());
  }

  const { data, error } = await query;

  if (error) {
    console.error('[listChargesForBilling] error', error);
    throw error;
  }

  return (data ?? []) as ParentChargeRow[];
}



