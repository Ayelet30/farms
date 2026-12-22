import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { SUPABASE_KEY_S, SUPABASE_URL_S } from './gmail/email-core';
import { resolveTenantAccess } from './tenant-access';

const uuid = /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const bucket = 'payments-invoices';
const invoiceFields = 'id,child_id,charge_id,payment_id,created_at,document_number,amount_agorot,status,invoice_url,tranzila_pdf_url,invoice_storage_bucket,invoice_storage_path';

function published(row: any): boolean {
  const state = String(row.status ?? '').trim().toLowerCase();
  if (state === 'ready' || state === 'issued') return true;
  // Older documents may have no state. Never expose a pending, void or failed document.
  return !state && !!row.document_number &&
    !!(row.invoice_storage_path || row.tranzila_pdf_url || row.invoice_url);
}

async function pages(query: () => any): Promise<any[]> {
  const rows: any[] = [];
  for (;;) {
    const { data, error, count } = await query().range(rows.length, rows.length + 199);
    if (error) throw error;
    if (!data?.length) return rows;
    rows.push(...data);
    if (count != null && rows.length >= count) return rows;
  }
}

// This reader never calls the invoice issuance, collection or payroll assignment functions.
export async function readChildRecords(db: SupabaseClient<any, 'public', string>, schema: string, childId: string,
                                      action: string, invoiceId?: string) {
  if (!uuid.test(childId)) throw new HttpsError('invalid-argument', 'מזהה ילד לא תקין');
  if (action === 'covers') {
    const rows = await pages(() => db.from('lesson_payroll_covers')
      .select('lesson_id,occur_date,original_instructor_id,start_time,end_time,lessons!inner(child_id),external_substitutes(full_name)',
        { count: 'exact' })
      .eq('lessons.child_id', childId).order('lesson_id').order('occur_date'));
    return rows.map(({ lessons, ...cover }) => cover);
  }
  const invoices = () => db.from('payment_invoices').select(invoiceFields, { count: 'exact' }).eq('child_id', childId);
  if (action === 'invoices') {
    const rows = await pages(() => invoices().order('created_at', { ascending: false }).order('id'));
    return rows.filter(row => row.child_id === childId && published(row));
  }
  if (action !== 'invoicePdf' || !invoiceId || !uuid.test(invoiceId)) {
    throw new HttpsError('invalid-argument', 'בקשת מסמך לא תקינה');
  }
  // Resolve the object on the server again. Neither the path nor the bucket comes from the browser.
  const { data: row, error } = await invoices().eq('id', invoiceId).maybeSingle();
  if (error) throw error;
  const path = row?.invoice_storage_path ?? '';
  const parts = path.split('/');
  if (!row || row.child_id !== childId || !published(row) || row.invoice_storage_bucket !== bucket ||
      parts.length !== 5 || parts[0] !== schema || parts[1] !== 'invoices' || !/^[\d_-]+$/.test(parts[2]) ||
      parts[3] !== row.payment_id || !uuid.test(row.payment_id) || parts[4] !== childId + '.pdf') {
    throw new HttpsError('not-found', 'לא נמצא קובץ מתאים לילד זה');
  }
  const signed = await db.storage.from(bucket).createSignedUrl(path, 600);
  if (signed.error || !signed.data?.signedUrl) throw new HttpsError('not-found', 'קובץ החשבונית אינו זמין');
  return { url: signed.data.signedUrl };
}

export const secretaryChildRecords = onCall({
  region: 'us-central1', secrets: [SUPABASE_URL_S, SUPABASE_KEY_S],
}, async req => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'נדרשת התחברות');
  const { tenantId, schema, childId, action, invoiceId } = req.data ?? {};
  if (typeof tenantId !== 'string' || typeof childId !== 'string' ||
      (invoiceId !== undefined && typeof invoiceId !== 'string')) {
    throw new HttpsError('invalid-argument', 'חסרים פרטי הבקשה');
  }
  const access = await resolveTenantAccess(req.auth, schema, tenantId, { permission: 'staff' });
  if (!access) throw new HttpsError('permission-denied', 'נדרשת הרשאת משרד בחווה זו');
  const db = createClient(SUPABASE_URL_S.value(), SUPABASE_KEY_S.value(), {
    db: { schema: access.schema }, auth: { persistSession: false, autoRefreshToken: false },
  });
  return readChildRecords(db, access.schema, childId, action, invoiceId);
});
