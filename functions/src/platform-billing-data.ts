import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { HttpsError } from 'firebase-functions/v2/https';

const bucket = 'farm-billing-receipts';
const maxSize = 4 * 1024 * 1024;
const invalid = () => new HttpsError('invalid-argument', 'קובץ קבלה או מזהה לא תקין');
const failed = () => new HttpsError('internal', 'הגישה לנתוני החיוב נכשלה');

function id(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(value)) throw invalid();
  return value;
}

// Only paths in the dedicated private bucket. Never fetch a caller-supplied URL.
function validPath(path: string) {
  return /^[a-zA-Z0-9_-]{1,128}\/[a-zA-Z0-9_-]{1,180}\.(pdf|png|jpg|jpeg)$/i.test(path);
}
export function receiptPath(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (validPath(value)) return value;
  try {
    const url = new URL(value);
    const prefix = '/storage/v1/object/public/' + bucket + '/';
    if (url.origin !== new URL(process.env.SUPABASE_URL!).origin || !url.pathname.startsWith(prefix)) return null;
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    return validPath(path) ? path : null;
  } catch { return null; }
}

export function privateReceipt(value: unknown, farm: string) {
  if (!value) return null;
  if (typeof value !== 'string' || !validPath(value) ||
      !value.startsWith(id(farm) + '/') || !value.endsWith('.pdf')) throw invalid();
  return value;
}

export async function platformBillingRead(db: SupabaseClient, data: any) {
  if (data.action === 'dashboard') {
    const result = await db.from('v_farm_billing_dashboard').select('*').order('farm_created_at',{ascending:false});
    if (result.error) throw failed();
    const fields = ['farm_id','customer_id','farm_name','email','phone','contact_person','schema_name',
      'billing_customer_created_at','farm_created_at','setup_payment_status','setup_amount_agorot',
      'setup_paid_manually','monthly_amount_agorot','billing_day','monthly_active','last_payment_at',
      'last_payment_amount_agorot','last_payment_type','last_payment_status','last_paid_manually'];
    return (result.data ?? []).map(row => ({
      ...Object.fromEntries(fields.map(k => [k,row[k] ?? null])),
      setup_receipt_url: receiptPath(row.setup_receipt_url), last_receipt_url: receiptPath(row.last_receipt_url)
    }));
  }
  if (data.action === 'payments' || data.action === 'history') {
    const history = data.action === 'history';
    let query = db.from('farm_billing_payments')
      .select('id,farm_id,amount_agorot,payment_type,status,paid_manually,description,created_at,receipt_url,farm_billing_customers(farm_name)')
      .order('created_at',{ascending:false});
    if (history || data.farmId) query = query.eq('farm_id',id(data.farmId));
    if (!history) {
      query = query.limit(300);
      if (data.status) query = query.eq('status',id(data.status));
      if (data.type) query = query.eq('payment_type',id(data.type));
      if (data.month) {
        if (typeof data.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(data.month)) throw invalid();
        const start = data.month + '-01';
        const end = new Date(start + 'T00:00:00Z');
        end.setUTCMonth(end.getUTCMonth()+1);
        query = query.gte('created_at',start).lt('created_at',end.toISOString().slice(0,10));
      }
    }
    const result = await query;
    if (result.error) throw failed();
    return (result.data ?? []).map(row => ({...row, receipt_url:receiptPath(row.receipt_url)}));
  }
  throw invalid();
}

export async function platformReceipt(db: SupabaseClient, data: any) {
  const store = db.storage.from(bucket);
  if (data.action === 'upload') {
    if (typeof data.content !== 'string' || data.content.length > 4*Math.ceil(maxSize/3)) throw invalid();
    const bytes = Buffer.from(data.content,'base64');
    if (bytes.length > maxSize || bytes.subarray(0,5).toString() !== '%PDF-' ||
        bytes.toString('base64') !== data.content) throw invalid();
    const path = id(data.farmId) + '/' + randomUUID() + '.pdf';
    const result = await store.upload(path,bytes,{contentType:'application/pdf',upsert:false,cacheControl:'0'});
    if (result.error) throw failed();
    return {storagePath:path};
  }
  if (data.action !== 'download' || typeof data.path !== 'string' || !validPath(data.path)) throw invalid();
  const result = await store.download(data.path);
  if (result.error || !result.data || result.data.size > maxSize) throw failed();
  return {content:Buffer.from(await result.data.arrayBuffer()).toString('base64')};
}
