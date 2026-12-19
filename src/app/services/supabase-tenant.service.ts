// services/supabase-tenant.service.ts
import { Injectable } from '@angular/core';
import { getAuth } from 'firebase/auth';
import * as session from './supabaseClient.service';
import type { FarmMeta, TenantContext, RoleInTenant, Membership } from './supabaseClient.service';
export type { FarmMeta, TenantContext, RoleInTenant, Membership } from './supabaseClient.service';

@Injectable({ providedIn: 'root' })
export class SupabaseTenantService {
  // The header and Firebase login select the session in supabaseClient.service.
  // All injected and legacy callers must see that same token, role and schema.
  private userCache: { key: string; data: any; expires: number } | null = null;

  getSupabaseClient() { return session.getSupabaseClient(); }
  requireTenant() { return session.requireTenant(); }
  db(schema?: string) { return session.db(schema); }
  dbTenant = () => this.db();
  dbPublic = () => this.db('public');
  clearDbCache() { session.clearDbCache(); }
  onTenantChange(cb: (ctx: TenantContext | null) => void) { return session.onTenantChange(cb); }
  setTenantContext(ctx: TenantContext) { return session.setTenantContext(ctx); }
  clearTenantContext() { this.userCache = null; return session.clearTenantContext(); }
  logout() { this.userCache = null; return session.logout(); }
  bootstrapSupabaseSession(tenantId?: string, roleInTenant?: RoleInTenant) {
    return session.bootstrapSupabaseSession(tenantId, roleInTenant);
  }
  ensureTenantContextReady() { return session.ensureTenantContextReady(); }
  getCurrentFarmMetaSync() { return session.getCurrentFarmMetaSync(); }
  getCurrentFarmMeta(opts?: { refresh?: boolean }) { return session.getCurrentFarmMeta(opts); }
  async getCurrentFarmName(opts?: { refresh?: boolean }): Promise<string | null> {
    const meta = await this.getCurrentFarmMeta(opts); return meta?.name ?? null;
  }

  async getFarmMetaById(farmId: string): Promise<FarmMeta | null> {
    const { data } = await this.getSupabaseClient()
      .from('farms')
      .select('id, name, schema_name, logo_url')
      .eq('id', farmId)
      .maybeSingle();
    return (data as FarmMeta) ?? null;
  }

  async getCurrentFarmLogoUrl(): Promise<string | null> {
    const ctx = this.requireTenant();
    const { data, error } = await this.dbPublic()
      .from('farms')
      .select('logo_url')
      .eq('id', ctx.id)
      .maybeSingle();
    if (error) throw error;
    const url = (data?.logo_url || '').trim();
    return url || null;
  }
  async getFarmLogoUrl(schemaName: string): Promise<string | null> {
    const { data, error } = await this.dbPublic()
      .from('farms')
      .select('logo_url')
      .eq('schema_name', schemaName)
      .maybeSingle();

    if (error) throw error;

    const url = (data?.logo_url || '').trim();
    return url || null;
  }

  // ---------- memberships ----------
  clearMembershipCache() { session.clearMembershipCache(); }
  listMembershipsForCurrentUser(force = false) { return session.listMembershipsForCurrentUser(force); }
  getSelectedMembershipSync(): Membership | null { return session.getSelectedMembershipSync(); }
  selectMembership(tenantId: string, roleInTenant?: RoleInTenant) {
    return session.selectMembership(tenantId, roleInTenant);
  }

  // ---------- user details (כולל בחירה דטרמיניסטית) ----------
  async getCurrentUserData(): Promise<any> {
    const currentUser = getAuth().currentUser;
    if (!currentUser) return null;
    const { data } = await this.getSupabaseClient().from('users').select('*').eq('uid', currentUser.uid).maybeSingle();
    return data ?? null;
  }

  private async resolveRoleAndFarm(uid: string, opts: { tenantId?: string | null, roleInTenant?: string | null } = {}) {
    let ctxTenantId: string | null = null;
    try { ctxTenantId = this.requireTenant().id; } catch { }

    const wantedTenantId = opts.tenantId ?? ctxTenantId ?? null;
    const wantedRole = opts.roleInTenant ?? null;

    let q = this.dbPublic()
      .from('tenant_users')
      .select('tenant_id, role_id, role_in_tenant, is_active')
      .eq('uid', uid).eq('is_active', true);

    if (wantedTenantId) q = q.eq('tenant_id', wantedTenantId);
    if (wantedRole) q = q.eq('role_in_tenant', wantedRole as any);

    let tu: any | null = null;

if (wantedRole) {
  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  if (!data) {
    return {
      targetTable: null,
      role: null,
      role_in_tenant: null,
      roleId: null,
      farmId: null,
      farmName: null,
    };
  }
  tu = data;
} else {
  const firstTry = await q.maybeSingle();
  if (!firstTry.error) {
    tu = firstTry.data ?? null;
  } else {
    const { data: list } = await q.limit(1);
    tu = list?.[0] ?? null;
  }
}

    const farmId = tu?.tenant_id ?? wantedTenantId ?? null;
    const roleId = tu?.role_id ?? null;
    const role_in_tenant = (tu?.role_in_tenant as string | null) ?? wantedRole ?? null;
    let roleStr: string | null = role_in_tenant;
    let targetTable: string | null = null;

    if (roleId != null) {
      const { data: rr } = await this.db()
        .from('role')
        .select('id, description, table')
        .eq('id', roleId)
        .maybeSingle();
      if (rr?.table) { targetTable = rr.table as string; roleStr = (rr.description as string) ?? roleStr; }
    }
    if (!targetTable && roleStr) {
      const { data: rr2 } = await this.db()
        .from('role')
        .select('table')
        .eq('description', roleStr)
        .maybeSingle();
      if (rr2?.table) targetTable = rr2.table as string;
    }

    let farmName: string | null = null;
    if (farmId != null) {
      const { data: farm } = await this.dbPublic()
        .from('farms')
        .select('name')
        .eq('id', farmId)
        .maybeSingle();
      farmName = (farm?.name as string) ?? null;
    }

    if (!targetTable) {
      const { data: roles } = await this.db().from('role').select('table');
      for (const r of roles ?? []) {
        const tbl = r.table as string;
        if (!tbl) continue;
        const { data } = await this.db().from(tbl).select('uid').eq('uid', uid).limit(1);
        if (data && data.length) { targetTable = tbl; break; }
      }
    }

    return { targetTable, role: roleStr ?? null, role_in_tenant, roleId, farmId, farmName };
  }

  async getCurrentUserDetails(select = 'uid, first_name, last_name, id_number', options?: { cacheMs?: number }): Promise<any | null> {
    const tenant = this.requireTenant();
    const fbUser = getAuth().currentUser;
    if (!fbUser) throw new Error('No Firebase user is logged in.');

    const roleInTenant = session.getCurrentRoleInTenantSync();
    const ttl = options?.cacheMs ?? 60_000;
   const cacheKey = `${tenant.id}|${tenant.schema}|${fbUser.uid}|${roleInTenant ?? ''}|${select}`;
    if (this.userCache && this.userCache.key === cacheKey && this.userCache.expires > Date.now()) return this.userCache.data;

  const { targetTable, role, role_in_tenant, roleId, farmId, farmName } =
  await this.resolveRoleAndFarm(fbUser.uid, {
    tenantId: tenant.id,
    roleInTenant,
  });

    if (!targetTable) return null;

    const { data: rows, error } = await this.db().from(targetTable).select('*').eq('uid', fbUser.uid);
    if (error) throw error;
    const list = (rows ?? []) as any[];
    if (!list.length) return null;

    const pickBest = (arr: any[]) => {
      if (arr.length === 1) return arr[0];
      let filtered = arr;
      if (arr.some(r => 'is_active' in r)) {
        const actives = arr.filter(r => r.is_active === true);
        if (actives.length) filtered = actives;
      }
      if (filtered.some(r => 'updated_at' in r && r.updated_at)) {
        filtered = [...filtered].sort((a, b) => new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime());
        return filtered[0];
      }
      if (filtered.some(r => 'created_at' in r && r.created_at)) {
        filtered = [...filtered].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
        return filtered[0];
      }
      if (filtered.some(r => 'id' in r)) {
        filtered = [...filtered].sort((a, b) => {
          const ax = typeof a.id === 'number' ? a.id : parseInt(a.id, 10) || 0;
          const bx = typeof b.id === 'number' ? b.id : parseInt(b.id, 10) || 0;
          return bx - ax;
        });
        return filtered[0];
      }
      return filtered[0];
    };

    const rec: any = pickBest(list);
    const address = rec.address ?? rec.adress ?? null;
    const result = {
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
    this.userCache = { key: cacheKey, data: result, expires: Date.now() + ttl };
    return result;
  }

  // ---------- parents / children ----------
  async getCurrentParentDetails(select = 'uid, first_name, last_name, id_number, address, phone, email'): Promise<any | null> {
    const tenant = this.requireTenant();
    const fbUser = getAuth().currentUser;
    if (!fbUser) throw new Error('No Firebase user is logged in.');

    const dbc = this.db(tenant.schema);
    const { data: byUid, error: errUid } = await dbc.from('parents').select(select).eq('uid', fbUser.uid).maybeSingle();
    if (!errUid && byUid) return byUid as any;

    const appUser = await this.getCurrentUserData();
    if (appUser?.parent_id) {
      const { data: byId } = await dbc.from('parents').select(select).eq('id', appUser.parent_id as string).maybeSingle();
      return (byId as any) ?? null;
    }
    return null;
  }

  async getMyChildren(
    select = 'id:child_uuid, first_name, last_name, gov_id, birth_date, parent_id:parent_uid, status'
  ) {
    await this.ensureTenantContextReady();
    const { data, error } = await this.db()
      .from('children')
      .select(select)
      .order('first_name', { ascending: true })
      .order('last_name', { ascending: true });
    if (error) throw error;
    return (data ?? []) as any[];
  }


  // ---------- agreements ----------
  async rpcGetRequiredAgreements(childId: string, parentUid: string, activityTag?: string | null) {
    const tenant = this.requireTenant();
    const { data, error } = await this.getSupabaseClient().rpc('get_required_agreements', {
      tenant_schema: tenant.schema, child: childId, parent: parentUid, activity_tag: activityTag ?? null
    });
    if (error) throw error;
    return (data ?? []) as any[];
  }

  async insertAgreementAcceptance(opts: {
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

    const splitFull = (full?: string | null) => {
      const s = (full ?? '').trim().replace(/\s+/g, ' ');
      if (!s) return { first: '', last: '' };
      const parts = s.split(' ');
      return parts.length === 1
        ? { first: parts[0], last: '' }
        : { first: parts[0], last: parts.slice(1).join(' ') };
    };
    const firstSnap = opts.firstNameSnapshot ?? null;
    const lastSnap = opts.lastNameSnapshot ?? null;

    const { data, error } = await this.db().from('user_agreement_acceptances').insert({
      agreement_version_id: opts.versionId,
      parent_user_id: opts.parentUid,
      child_id: opts.childId ?? null,

      // שמות העמודות בטבלה:
      first_name_snapshot: firstSnap,
      last_name_snapshot: lastSnap,

      role_snapshot: opts.roleSnapshot ?? 'parent',
      ip: opts.ip ?? null,
      user_agent: opts.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : null),
      signature_path: opts.signaturePath ?? null,
    }).select().single();

    if (error) throw error;
    return data;
  }


  // ---------- messaging ----------
  async listInbox(options?: { status?: ('open' | 'pending' | 'closed')[]; search?: string | null; limit?: number; offset?: number; }) {
    let q = this.db().from('conversations')
      .select('id, subject, status, updated_at, created_at, opened_by_parent_uid, tags')
      .order('updated_at', { ascending: false });

    if (options?.status?.length) q = q.in('status', options.status as any);
    if (options?.search?.trim()) {
      const s = `%${options.search.trim()}%`;
      q = q.or(`subject.ilike.${s}`);
    }
    const { data, error } = await q.range(options?.offset ?? 0, (options?.offset ?? 0) + (options?.limit ?? 20) - 1);
    if (error) throw error;
    return (data ?? []) as any[];
  }

  async getThread(conversationId: string) {
    const [{ data: conv }, { data: msgs, error: e2 }] = await Promise.all([
      this.db().from('conversations').select('*').eq('id', conversationId).maybeSingle(),
      this.db().from('conversation_messages').select('*').eq('conversation_id', conversationId).order('created_at', { ascending: true })
    ]);
    if (e2) throw e2;
    return { conv: (conv as any) ?? null, msgs: (msgs ?? []) as any[] };
  }

  async replyToThread(conversationId: string, body_md: string) {
    const me = await this.getCurrentUserDetails('uid, role_in_tenant', { cacheMs: 0 });
    const senderRole = (me?.role_in_tenant as any) ?? 'secretary';
    const { data, error } = await this.db().from('conversation_messages').insert({
      conversation_id: conversationId,
      body_md,
      sender_role: senderRole,
      sender_uid: getAuth().currentUser?.uid ?? 'unknown',
      has_attachment: false
    }).select().single();
    if (error) throw error;
    await this.db().from('conversations').update({ status: 'pending' }).eq('id', conversationId);
    return data as any;
  }

  async sendBroadcast(payload: {
    subject?: string | null;
    body_md: string;
    channels: { inapp: boolean; email?: boolean; sms?: boolean };
    audience: { type: 'all' | 'manual' | 'single'; parentUids?: string[]; singleUid?: string | null };
    scheduled_at?: string | null;
  }) {
    const { data: msg, error: e1 } = await this.db().from('messages').insert({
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

    let parentUids: string[] = [];
    if (payload.audience.type === 'all') {
      const { data: parents } = await this.db().from('parents').select('uid').eq('is_active', true);
      parentUids = (parents ?? []).map((p: any) => p.uid).filter(Boolean);
    } else if (payload.audience.type === 'manual') {
      parentUids = payload.audience.parentUids ?? [];
    } else if (payload.audience.type === 'single' && payload.audience.singleUid) {
      parentUids = [payload.audience.singleUid];
    }
    parentUids = Array.from(new Set(parentUids));
    if (parentUids.length) {
      const rows = parentUids.map(uid => ({
        message_id: (msg as any).id,
        recipient_parent_uid: uid,
        delivery_status: payload.scheduled_at ? 'pending' : 'sent'
      }));
      const { error: e2 } = await this.db().from('message_recipients').insert(rows);
      if (e2) throw e2;
    }
    return { message: msg as any, recipients: parentUids.length };
  }

}
