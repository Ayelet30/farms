import jwt from 'jsonwebtoken';
import { getAuth } from 'firebase-admin/auth';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Same trust boundary as bereshit-payroll.resolveTenantAccess. Legacy endpoints
// that have only a schema must still resolve one farm and an active membership.
type Permission = 'staff' | 'admin' | 'claims' | 'payment-setup' | 'parent' | 'independent';
type Access = { permission?: Permission; owner?: unknown; internal?: boolean; signedRole?: { token: unknown; secret: string } };
type Identity = { uid: string; email?: string };
type PublicDb = Pick<SupabaseClient, 'from'>;
function publicDb() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!, {
    db: { schema: 'public' }, auth: { persistSession: false },
  });
}

// Called only with active memberships read for the verified Firebase UID.
// A role in another farm cannot be used to mint a token for this farm.
export function selectActiveMembership<T extends { tenant_id: string; role_in_tenant: string }>(
  rows: T[], tenantId?: string, role?: string,
): T | undefined {
  return rows.find(row => !!row.tenant_id && !!row.role_in_tenant &&
    (tenantId === undefined || row.tenant_id === tenantId) &&
    (role === undefined || row.role_in_tenant === role));
}

export function permits(roles: string[], uid: string, { permission = 'staff', owner }: Access) {
  if (roles.includes('admin')) return true;
  if (permission === 'admin') return false;
  if (roles.includes('secretary')) return true;
  if (permission === 'claims') return roles.includes('manager');
  if (permission === 'payment-setup') return roles.includes('parent') || roles.includes('independent');
  return (permission === 'parent' || permission === 'independent') &&
    !!uid && uid === owner && roles.includes(permission);
}

export async function resolveTenantAccess(identity: Identity | null, schema: unknown, tenantId: unknown,
  options: Access = {}, db: PublicDb = publicDb()) {
  if (!options.internal && !identity?.uid) return null;
  if (typeof schema !== 'string' || !/^[a-z_][a-z0-9_]{0,62}$/.test(schema) ||
      /^(pg_|public$|storage$|auth$|information_schema$|extensions$|vault$|realtime$|supabase_)/.test(schema)) return null;
  if (tenantId != null && (typeof tenantId !== 'string' ||
      !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(tenantId))) return null;
  const { data: farm, error } = await db.from('farms').select('id,schema_name')
    .eq('schema_name', schema).maybeSingle();
  if (error) throw error;
  if (!farm?.id || farm.schema_name !== schema || (tenantId != null && tenantId !== farm.id)) return null;
  if (!options.internal) {
    const { data, error: denied } = await db.from('tenant_users').select('role_in_tenant')
      .eq('tenant_id', farm.id).eq('uid', identity!.uid).eq('is_active', true);
    if (denied) throw denied;
    let roles = (data ?? []).map(r => r.role_in_tenant);
    if (options.signedRole) {
      const {token, secret} = options.signedRole;
      if (typeof token !== 'string' || !secret?.trim()) return null;
      try {
        const claims = jwt.verify(token, secret.trim(), {algorithms:['HS256']});
        if (typeof claims === 'string' || !claims.exp || claims.role !== 'authenticated' ||
            claims.sub !== identity!.uid || claims.tenant_id !== farm.id ||
            typeof claims.role_in_tenant !== 'string') return null;
        roles = roles.filter(role => role === claims.role_in_tenant);
      } catch { return null; }
    }
    if (!permits(roles, identity!.uid, options)) return null;
  }
  return { uid: identity?.uid ?? 'INTERNAL', email: identity?.email, tenantId: farm.id, schema: farm.schema_name as string };
}

// "internal" is set exclusively by handlers that have already authenticated
// their service secret. No option or role is taken from a request payload.
export async function authorizeTenant(req: any, res: any, schema: unknown, options: Access = {}) {
  let identity: Identity | null = null;
  if (!options.internal) {
    const token = /^Bearer (.+)$/i.exec(req.headers.authorization ?? '')?.[1];
    if (token) {
      try { identity = await getAuth().verifyIdToken(token, true); } catch { /* reject below */ }
    }
    if (!identity) {
      res.status(401).json({ error: 'נדרשת התחברות מחדש' });
      return null;
    }
  }
  const ids = [req.body?.tenantId, req.body?.tenant_id, req.query?.tenantId, req.query?.tenant_id].filter(x => x != null);
  const schemas = [req.body?.schema, req.body?.tenantSchema, req.query?.schema, req.query?.tenantSchema];
  if (schemas.some(value => value != null && value !== schema)) {
    res.status(403).json({ error: 'מזהי חווה סותרים' });
    return null;
  }
  const access = await resolveTenantAccess(identity, schema, ids[0], options);
  if (!access || ids.some(id => id !== access.tenantId)) {
    res.status(403).json({ error: 'אין הרשאה לפעולה בחווה זו' });
    return null;
  }
  return access;
}
