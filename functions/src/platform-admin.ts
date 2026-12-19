import { createHash, randomBytes } from 'node:crypto';
import { getAuth } from 'firebase-admin/auth';
import { CallableRequest, HttpsError } from 'firebase-functions/v2/https';
import type { SupabaseClient } from '@supabase/supabase-js';

type DbFactory = () => SupabaseClient;
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const nonce = () => randomBytes(32).toString('hex');
const denied = () => new HttpsError('permission-denied', 'נדרשת כניסה נפרדת לניהול הפלטפורמה');
const unauthenticated = () => new HttpsError('unauthenticated', 'נדרשת התחברות מחדש');
const unavailable = () => new HttpsError('unavailable', 'לא ניתן לאמת את הרשאת הפלטפורמה');

async function activeGrant(request: CallableRequest, connect: DbFactory) {
  const token = /^Bearer ([^\s]+)$/i.exec(request.rawRequest?.headers?.authorization ?? '')?.[1];
  if (!request.auth?.uid || !token) throw unauthenticated();
  const identity = await getAuth().verifyIdToken(token, true).catch(() => { throw unauthenticated(); });
  if (identity.uid !== request.auth.uid || !Number.isSafeInteger(identity.auth_time)) throw unauthenticated();
  const data = request.data;
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      ['tenantId','tenant_id','tenantSchema','schema','schema_name','role','role_in_tenant','activeRole',
       'platformAdmin','isAdmin','internal','uid'].some(key => key in data)) throw denied();
  // farm_id is a billing target. It never determines the authority of the caller.
  const db = connect();
  const grant = await db.from('platform_admins').select('id,uid,is_active,revoked_at')
    .eq('uid', identity.uid).eq('is_active', true).is('revoked_at', null).maybeSingle();
  if (grant.error) throw unavailable();
  const row = grant.data;
  if (!row?.id || row.uid !== identity.uid || row.is_active !== true || row.revoked_at !== null) throw denied();
  return {db, grantId: row.id as string, tokenHash: hash(token), authTime: identity.auth_time,
    provider: identity.firebase?.sign_in_provider};
}

function sessionHash(secret: unknown) {
  if (typeof secret !== 'string' || !/^[0-9a-f]{64}$/.test(secret)) throw denied();
  return hash(secret);
}

async function failClosed<T>(run: () => Promise<T>) {
  try { return await run(); }
  catch (e) { throw e instanceof HttpsError ? e : unavailable(); }
}

export function requirePlatformAdmin(request: CallableRequest, connect: DbFactory) {
  return failClosed(async () => {
    const {db,grantId,tokenHash} = await activeGrant(request,connect);
    const key = sessionHash(request.data.platformSession);
    const result = await db.from('platform_admin_sessions').select('grant_id,expires_at')
      .eq('session_hash',key).eq('grant_id',grantId).eq('token_hash',tokenHash)
      .eq('phase','active').gt('expires_at',new Date().toISOString()).maybeSingle();
    if (result.error) throw unavailable();
    if (result.data?.grant_id !== grantId || !(Date.parse(result.data.expires_at) > Date.now())) throw denied();
    return {db, key, grantId, expiresAt: Date.parse(result.data.expires_at)};
  });
}

// A farm bearer alone cannot open a session. Require a new password sign-in
// AFTER this one-use challenge. Refreshing the original ID token retains auth_time.
export function platformSessionAction(request: CallableRequest, connect: DbFactory) {
  return failClosed(async () => {
    const action = request.data?.action;
    if (action === 'check' || action === 'end') {
      const {db,key,grantId,expiresAt} = await requirePlatformAdmin(request,connect);
      if (action === 'end') {
        const result = await db.from('platform_admin_sessions').delete()
          .eq('session_hash',key).eq('grant_id',grantId);
        if (result.error) throw unavailable();
      }
      return {expiresAt};
    }
    const {db,grantId,tokenHash,authTime,provider} = await activeGrant(request,connect);
    const now = Date.now();
    if (action === 'begin') {
      const challenge = nonce();
      const expired = await db.from('platform_admin_sessions').delete()
        .eq('grant_id',grantId).lte('expires_at',new Date(now).toISOString());
      if (expired.error) throw unavailable();
      const result = await db.from('platform_admin_sessions').insert({
        grant_id:grantId, session_hash:hash(challenge), phase:'challenge', token_hash:tokenHash,
        after_auth_time:Math.max(authTime, Math.floor(now/1000)),
        expires_at:new Date(now + 90_000).toISOString(),
      });
      if (result.error) throw unavailable();
      return {challenge};
    }
    if (action !== 'activate' || provider !== 'password' || authTime > Math.floor(now/1000)+5) throw denied();
    const session = nonce();
    const expiresAt = now + 15 * 60_000;
    // Compare-and-swap prevents simultaneous redemption or replay.
    const result = await db.from('platform_admin_sessions').update({
      session_hash:hash(session), token_hash:tokenHash, phase:'active',
      expires_at:new Date(expiresAt).toISOString(),
    }).eq('grant_id',grantId).eq('session_hash',sessionHash(request.data.challenge))
      .eq('phase','challenge').neq('token_hash',tokenHash).lt('after_auth_time',authTime)
      .gt('expires_at',new Date(now).toISOString()).select('grant_id').maybeSingle();
    if (result.error) throw unavailable();
    if (result.data?.grant_id !== grantId) throw denied();
    return {session,expiresAt};
  });
}
