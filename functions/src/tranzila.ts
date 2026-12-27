import { collectApproved, approvedAmount, ApprovalError, cardEvent, type CardEvent } from './approved-collection';
import { readDebitReport } from './tranzila-debit-report';
import * as collectionLogger from 'firebase-functions/logger';
import { monthlyBillingSchema } from './parent-billing-run';
import { authorizeTenant } from './tenant-access';
// functions/src/index.ts
import { HttpsError, onCall, onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as crypto from 'crypto';
import fetch from 'node-fetch';
import nodemailer from 'nodemailer';
import PDFDocument from 'pdfkit';
import { ensureTranzilaInvoiceForPaymentInternal, ensureTranzilaInvoiceForRiderPaymentInternal } from './tranzilaInvoices';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';



// ===== Local env for emulator only =====
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

// ===== Secrets =====
const SUPABASE_URL_S = defineSecret('SUPABASE_URL');
const SUPABASE_KEY_S = defineSecret('SUPABASE_SERVICE_KEY');

// טרנזילה - שמות סודות (את הערכים עצמם מנהלים ב-Firebase Secrets)
const TRANZILA_PASSWORD_S = defineSecret('TRANZILA_PASSWORD'); // סיסמת מסוף רגיל
const TRANZILA_PASSWORD_TOKEN_S = defineSecret('TRANZILA_PASSWORD_TOKEN'); // סיסמת מסוף טוקנים

// אם את משתמשת גם ב-APP_KEY/SECRET לחתימה (לפי הקוד שהיה אצלך)
const TRANZILA_APP_KEY_S = defineSecret('TRANZILA_APP_KEY');
const TRANZILA_SECRET_S = defineSecret('TRANZILA_SECRET');

const PUBLIC_BASE_URL_S = defineSecret('PUBLIC_BASE_URL');
const NOTIFY_USER_URL =
  'https://us-central1-bereshit-ac5d8.cloudfunctions.net/notifyUser';

const mailTransport = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: "ayelethury@gmail.com",
    pass: "jlmb ezch pkrs ifce",
  },
});


// Helper: prefer secret at runtime (Cloud), else process.env (local)


const envOrSecret = (s: ReturnType<typeof defineSecret>, name: string) =>
  s.value() || process.env[name];

// ===== Supabase client factory (per-request) =====
function getSupabase(): SupabaseClient {
  const url = envOrSecret(SUPABASE_URL_S, 'SUPABASE_URL');
  const key = envOrSecret(SUPABASE_KEY_S, 'SUPABASE_SERVICE_KEY');
  if (!url || !key) throw new Error('Missing Supabase credentials');
  return createClient(url, key);
}

// ===== Supabase client factory (per tenant schema) =====
export function getSupabaseForTenant(schema?: string | null): SupabaseClient {
  const url = envOrSecret(SUPABASE_URL_S, 'SUPABASE_URL');
  const key = envOrSecret(SUPABASE_KEY_S, 'SUPABASE_SERVICE_KEY');
  if (!url || !key) throw new Error('Missing Supabase credentials');

  return createClient(url, key, {
    db: { schema: schema || 'public' },
  }) as SupabaseClient;
}

const sm = new SecretManagerServiceClient();
const secretCache = new Map<string, string>();

async function accessSecret(resourceName: string): Promise<string> {
  const key = String(resourceName || '').trim();
  if (!key) throw new Error('Missing secret resource name');
  if (secretCache.has(key)) return secretCache.get(key)!;

  const [version] = await sm.accessSecretVersion({ name: key });
  const val = version.payload?.data?.toString('utf8') ?? '';
  if (!val) throw new Error(`Secret empty: ${key}`);

  secretCache.set(key, val);
  return val;
}

// ===================================================================
// Billing Terminals: load default terminal from DB
// ===================================================================
type BillingTerminalRow = {
  id: string;
  provider: string;
  terminal_name: string;
  tok_terminal_name: string;
  mode: string;
  is_default: boolean;
  active: boolean;

  secret_key_charge: string | null;
  secret_key_charge_token: string | null;

  secret_key_app_key: string | null;
  secret_key_api_secret: string | null;
};

type TranzilaTenantConfig = {
  terminalName: string;         // לחיוב/Hosted/Handshake
  tokTerminalName: string;      // לחיוב טוקן
  passwordCharge: string;       // סיסמת מסוף רגיל
  passwordToken: string;        // סיסמת מסוף טוקנים (אם יש)
};

async function getTranzilaConfigForTenant(args: {
  tenantSchema: string;
  mode?: 'prod' | 'sandbox';
}): Promise<TranzilaTenantConfig> {
  const { tenantSchema, mode = 'prod' } = args;

  const sbTenant = getSupabaseForTenant(tenantSchema);

  const t = await loadDefaultBillingTerminal({
    sbTenant,
    provider: 'tranzila',
    mode,
  });

  if (!t.terminal_name) throw new Error('billing_terminals.terminal_name missing');
  if (!t.tok_terminal_name) throw new Error('billing_terminals.tok_terminal_name missing');

  // כאן הקסם: DB מחזיר resourceName של secret manager
  const passwordCharge = await accessSecret(t.secret_key_charge!);
  const passwordToken = await accessSecret(t.secret_key_charge_token!);

  return {
    terminalName: t.terminal_name,
    tokTerminalName: t.tok_terminal_name,
    passwordCharge,
    passwordToken,
  };
}

async function loadDefaultBillingTerminal(args: {
  sbTenant: SupabaseClient;
  provider?: string;        // 'tranzila'
  mode?: string;            // 'prod'
}): Promise<BillingTerminalRow> {
  const { sbTenant, provider = 'tranzila', mode = 'prod' } = args;

  const { data, error } = await sbTenant
    .from('billing_terminals')
    .select(`
  id,
  provider,
  terminal_name,
  tok_terminal_name,
  display_name,
  mode,
  is_default,
  active,
  secret_key_charge,
  secret_key_charge_token,
  secret_key_app_key,
  secret_key_api_secret
`)
    .eq('provider', provider)
    .eq('mode', mode)
    .eq('active', true)
    .order('is_default', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`billing_terminals query failed: ${error.message}`);
  if (!data) throw new Error('No active billing terminal configured');

  return data as BillingTerminalRow;
}


// ===== Utils =====
function toTranzilaCurrency(code?: string): string {
  if (!code || code.toUpperCase() === 'ILS') return '1'; // ILS = 1
  return '1';
}

function withMaybeFarm<T extends Record<string, any>>(base: T, farmId?: string) {
  return farmId ? { ...base, farm_id: farmId } : base;
}

function buildUrl(baseRaw: string, path: string) {
  const base = /^https?:\/\//i.test(baseRaw.trim())
    ? baseRaw.trim()
    : `https://${baseRaw.trim()}`;
  const p =
    typeof path === 'string' && path.trim().startsWith('/')
      ? path.trim()
      : '/';
  return new URL(p, base).toString();
}

// ===================================================================
// CORS helper
// ===================================================================
function handleCors(req: any, res: any): boolean {
  if (req.method === 'OPTIONS') {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.set('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.status(204).send('');
    return true;
  }
  res.set('Access-Control-Allow-Origin', '*');
  return false;
}

// ===================================================================
// createHostedPaymentUrl (HPP ל-tokenization חיצוני)
// ===================================================================
export const createHostedPaymentUrl = onRequest(
  {
    invoker: 'public',
    secrets: [SUPABASE_URL_S, SUPABASE_KEY_S, PUBLIC_BASE_URL_S],
  },
  async (req, res): Promise<void> => {
    try {
      if (handleCors(req, res)) return;
      if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
      }

      const {
        uid,
        email,
        farmId,
        amountAgorot,
        orderId,
        successPath,
        failPath,
      } = req.body as {
        uid: string;
        email: string;
        farmId?: string;
        amountAgorot: number;
        orderId: string;
        successPath?: string;
        failPath?: string;
      };

      if (!uid || !email || !orderId || amountAgorot == null) {
        res
          .status(400)
          .json({ error: 'missing fields (uid/email/orderId/amountAgorot)' });
        return;
      }
      const amount = Number(amountAgorot);
      if (!Number.isFinite(amount) || amount < 0) {
        res
          .status(400)
          .json({ error: 'amountAgorot must be a non-negative number' });
        return;
      }

      const baseRaw = envOrSecret(PUBLIC_BASE_URL_S, 'PUBLIC_BASE_URL');

      if (!baseRaw) {
        res.status(500).json({ error: 'Missing PUBLIC_BASE_URL' });
        return;
      }

      const successUrl = buildUrl(baseRaw, successPath ?? '/billing/success');
      const errorUrl = buildUrl(baseRaw, failPath ?? '/billing/error');
      const sumNis = (amount / 100).toFixed(2);

      const tenantSchema = String(req.body.tenantSchema ?? '').trim();
      if (!tenantSchema) { res.status(400).json({ error: 'missing tenantSchema' }); return; }

      if (!await authorizeTenant(req, res, req.body.tenantSchema, { permission: 'parent', owner: uid })) return;
      const cfg = await getTranzilaConfigForTenant({ tenantSchema, mode: 'prod' });

      const supplier = cfg.terminalName;

      if (!supplier) {
        res.status(500).json({ error: 'Missing TRANZILA_SUPPLIER(_ID)' });
        return;
      }
      const hpp = new URL(`https://direct.tranzila.com/${supplier}/tranDirect.asp`);

      const params = new URLSearchParams({
        supplier,
        sum: sumNis,
        currency: '1',
        orderid: String(orderId),

        tranmode: 'AK',
        cred_type: '1',          // tokenization

        contact: email,
        email,

        success_url: successUrl,
        error_url: errorUrl,

        custom_uid: uid,
        custom_schema: tenantSchema,
      });

      hpp.search = params.toString();
      res.json({ url: hpp.toString() });

      return;
    } catch (e: any) {
      console.error('[createHostedPaymentUrl] error:', e);
      res
        .status(500)
        .json({ error: e?.message ?? 'internal error' });
    }
  },
);

// ===================================================================
// chargeByToken – חיוב לפי טוקן ששמור ב-DB
// ===================================================================
// ===================================================================
// Charge by token (NEW endpoint): /v1/transaction/credit_card/create
// ===================================================================
function buildTranzilaAuthV2(args: {
  appKey: string;
  apiSecret: string;
}) {
  const appKey = String(args.appKey ?? '').trim();
  const secret = String(args.apiSecret ?? '').trim();

  if (!appKey || !secret) {
    throw new Error(
      'Missing tenant-specific Tranzila APP_KEY or API_SECRET'
    );
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();

  const nonce = crypto.randomBytes(20).toString('hex');

  const signingKey = `${secret}${timestamp}${nonce}`;

  const accessToken = crypto
    .createHmac('sha256', signingKey)
    .update(appKey)
    .digest('hex');

  return {
    appKey,
    timestamp,
    nonce,
    accessToken,
  };
}
type TranzilaApiResponse = {
  success?: boolean;
  status?: string;
  response_code?: string;
  error_code?: number | string;
  message?: string;
  error?: string;
  error_message?: string;

  transaction_id?: string | number;
  confirmation_code?: string | number;
  index?: string | number;
};

function isObj(x: unknown): x is Record<string, any> {
  return !!x && typeof x === 'object';
}

function maskSecret(value: unknown): string {
  const str = String(value ?? '');

  if (!str) return '[EMPTY]';

  if (str.length <= 8) {
    return `${str.slice(0, 2)}***${str.slice(-2)} (length=${str.length})`;
  }

  return `${str.slice(0, 4)}...${str.slice(-4)} (length=${str.length})`;
}

async function chargeByToken(args: {
  timeoutMs?: number;
  terminalName: string;
  appKey: string;
  apiSecret: string;
  token: string;
  amountAgorot: number;
  description?: string | null;
  expiryMonth?: number | null;
  expiryYear?: number | null;
}): Promise<{
  ok: boolean;
  provider_id: string | null;
  raw: any;
  error?: string;
  declined?: boolean;
}> {
  const {
    terminalName,
    appKey,
    apiSecret,
    token,
    amountAgorot,
    description,
  } = args;

  const expMonth = toTranzilaExpireMonth(args.expiryMonth);

  const expYearYY = toTranzilaExpireYearYY(args.expiryYear);

  if (!expMonth || expYearYY === null) {
    return {
      ok: false,
      provider_id: null,

      raw: {
        local_error: 'missing_expiry',
      },

      error:
        'Missing expire_month/expire_year for token charge',
    };
  }

  const amountNis = Number(amountAgorot) / 100;

  const sum = Number.isFinite(amountNis)
    ? Number(amountNis.toFixed(2))
    : 0;

  const url =
    'https://api.tranzila.com/v1/transaction/credit_card/create';

  const body = {
    terminal_name: terminalName,

    txn_currency_code: 'ILS',

    txn_type: 'debit',

    payment_plan: 1,

    card_number: String(token),

    expire_month: expMonth,

    expire_year: expYearYY,

    items: [
      {
        code: '1',

        name: description
          ? String(description).slice(0, 60)
          : '',

        unit_price: sum,

        type: 'I',

        units_number: 1,

        unit_type: 1,

        price_type: 'G',

        currency_code: 'ILS',
      },
    ],
  };

  const auth = buildTranzilaAuthV2({
    appKey,
    apiSecret,
  });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',

    'X-tranzila-api-app-key': auth.appKey,

    'X-tranzila-api-request-time': auth.timestamp,

    'X-tranzila-api-nonce': auth.nonce,

    'X-tranzila-api-access-token': auth.accessToken,
  };



  const resp = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    ...(args.timeoutMs ? {signal: AbortSignal.timeout(args.timeoutMs)} : {}),
    headers,
    body: JSON.stringify(body),
  });

  const contentType =
    resp.headers.get('content-type') || '';

  const raw = contentType.includes('application/json')
    ? await resp.json()
    : await resp.text();



  const json = isObj(raw)
    ? (raw as any)
    : null;

  const transactionResult = isObj(
    json?.transaction_result
  )
    ? (json.transaction_result as any)
    : null;

  // const successFromResponse =
  //   json?.error_code === 0 &&
  //   String(json?.message ?? '').toLowerCase() === 'success';

  // const successFromProcessor =
  //   transactionResult?.processor_response_code === '000';

  // const successFromResource =
  //   transactionResult?.transaction_resource !== undefined &&
  //   transactionResult?.transaction_resource !== null &&
  //   Number(transactionResult.transaction_resource) === 0;

  // const ok =
  //   resp.ok &&
  //   (
  //     successFromResponse ||
  //     successFromProcessor ||
  //     successFromResource
  //   );
  const processorCode =
    String(
      transactionResult?.processor_response_code ?? ''
    ).trim();

  const ok =
    resp.ok &&
    processorCode === '000';
  const providerIdRaw =
    transactionResult?.transaction_id ??
    transactionResult?.ConfirmationCode ??
    transactionResult?.auth_number ??
    json?.transaction_id ??
    null;

  const providerId =
    providerIdRaw !== null
      ? String(providerIdRaw)
      : null;

  if (ok) {
    return {
      ok: true,

      provider_id: providerId,

      raw,
    };
  }

  // const errorMessage =
  //   transactionResult?.processor_response_code
  //     ? `processor_response_code=${transactionResult.processor_response_code}`
  //     : json?.error ||
  //     json?.error_message ||
  //     json?.message ||
  //     (
  //       json?.error_code !== undefined
  //         ? `Tranzila error_code=${json.error_code}`
  //         : `Tranzila HTTP ${resp.status}`
  //     );
  const errorMessage =
    processorCode && processorCode !== '000'
      ? `Tranzila declined: processor_response_code=${processorCode}`
      : json?.error ||
      json?.error_message ||
      json?.message ||
      `Tranzila HTTP ${resp.status}`;

  return {
    ok: false,

    provider_id: providerId,

    raw,

    error: String(errorMessage),
    declined: resp.ok && /^[0-9]{3}$/.test(processorCode) && processorCode !== '000',
  };
}



export const savePaymentProfileFromTx = onRequest(
  { invoker: 'public', secrets: [SUPABASE_URL_S, SUPABASE_KEY_S] },
  async (req, res): Promise<void> => {
    try {
      if (handleCors(req, res)) return;
      if (req.method !== 'POST') { res.status(405).send('Method Not Allowed'); return; }

      const { tenantSchema, parentUid, tx } = req.body as {
        tenantSchema?: string | null;
        parentUid: string;
        tx: any;
      };

      if (!parentUid || !tx?.token) {
        res.status(400).json({ ok: false, error: 'missing parentUid/tx.token' });
        return;
      }

      if (!await authorizeTenant(req, res, tenantSchema, { permission: 'parent', owner: parentUid })) return;
      const sb = getSupabaseForTenant(tenantSchema);

      // האם יש default פעיל?
      const { data: existingDefault } = await sb
        .from('payment_profiles')
        .select('id')
        .eq('parent_uid', parentUid)
        .eq('active', true)
        .eq('is_default', true)
        .limit(1);

      const shouldBeDefault = !(existingDefault?.length);

      const last4 = tx.credit_card_last_4_digits ?? tx.last4 ?? null;
      const brand = tx.card_type_name ?? tx.brand ?? null;

      const { data: inserted, error } = await sb
        .from('payment_profiles')
        .insert({
          parent_uid: parentUid,
          token_ref: String(tx.token),
          last4,
          brand,
          active: true,
          is_default: shouldBeDefault,
        })
        .select('id')
        .single();


      if (error) { res.status(500).json({ ok: false, error: error.message }); return; }

      res.json({ ok: true, profileId: inserted.id });
    } catch (e: any) {
      console.error('[savePaymentProfileFromTx] error', e);
      res.status(500).json({ ok: false, error: e?.message ?? 'internal error' });
    }
  }
);


// ===================================================================
// Tranzila Auth (HMAC) - לפי הקוד שהיה אצלך (app_key + secret)
// ===================================================================
function buildTranzilaAuth() {
  const appKey = envOrSecret(TRANZILA_APP_KEY_S, 'TRANZILA_APP_KEY');
  const secret = envOrSecret(TRANZILA_SECRET_S, 'TRANZILA_SECRET');
  if (!appKey || !secret) throw new Error('Missing Tranzila API keys (APP_KEY/SECRET)');

  // טרנזילה רוצים UNIX בשניות
  const requestTime = Math.floor(Date.now() / 1000).toString();

  // הם כתבו "פרמטר קבוע בעל 40 תווים"
  // אפשר קבוע קונפיגורציוני (לא חובה סודי)
  const nonce =
    envOrSecret(defineSecret('TRANZILA_NONCE') as any, 'TRANZILA_NONCE') ||
    '949ea362891adfe9085057c4560ef1142cbe9893'; // 40 תווים

  if (nonce.length !== 40) throw new Error('TRANZILA_NONCE must be exactly 40 chars');

  // לפי הדוגמה: HMAC_SHA256(app_key, secret + timestamp + nonce) -> HEX
  const key = `${secret}${requestTime}${nonce}`;
  const accessToken = crypto.createHmac('sha256', key).update(appKey).digest('hex');

  return { appKey, requestTime, nonce, accessToken };
}

type TranzilaCreateDocResponse = {
  status_code: number;
  status_msg: string;
  enquiry_key?: string;
  document?: {
    id?: string;          // document_id
    number?: string;      // document number
    retrieval_key?: string;
  };
};
//חדש שהוספתי
async function tranzilaCreateDocument(args: {
  terminalName: string;
  documentDate: string; // yyyy-mm-dd
  clientName?: string | null;
  clientEmail?: string | null;
  totalNis: number;     // 100.25
  paymentMethod: number; // 1 cc, 4 bank, 10 other...
  description: string;
  txnindex?: number | null; // אם יש לך מספר עסקה מספרי
}): Promise<{ documentId: string; retrievalKey: string; documentNumber?: string | null; raw: any; }> {

  const auth = buildTranzilaAuth();

  const url = 'https://billing5.tranzila.com/api/documents_db/create_document';

  const body: any = {
    terminal_name: args.terminalName,
    document_date: args.documentDate,
    document_type: 'IR',
    document_language: 'heb',
    response_language: 'eng',
    document_currency_code: 'ILS',
    action: 1,
    vat_percent: 17,

    client_name: args.clientName ?? undefined,
    client_email: args.clientEmail ?? undefined,

    // שורה אחת של פריט — הכי פשוט ומספיק לרוב המקרים
    items: [
      {
        type: 'I',
        name: args.description.slice(0, 60),
        unit_price: Number(args.totalNis.toFixed(2)),
        units_number: 1,
        unit_type: 1,
        price_type: 'G',
        currency_code: 'ILS',
        to_doc_currency_exchange_rate: 1,
      },
    ],

    payments: [
      {
        payment_method: args.paymentMethod,
        payment_date: args.documentDate,
        amount: Number(args.totalNis.toFixed(2)),
        currency_code: 'ILS',
      },
    ],
  };

  if (args.txnindex != null) body.txnindex = args.txnindex;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-tranzila-api-app-key': auth.appKey,
    'X-tranzila-api-request-time': auth.requestTime,
    'X-tranzila-api-nonce': auth.nonce,
    'X-tranzila-api-access-token': auth.accessToken,
  };

  const resp = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  const raw = await resp.json() as TranzilaCreateDocResponse;

  if (!resp.ok) throw new Error(`Tranzila create_document HTTP ${resp.status}`);

  if (raw.status_code !== 0 || !raw.document?.id || !raw.document?.retrieval_key) {
    throw new Error(`Tranzila create_document failed: ${raw.status_code} ${raw.status_msg}`);
  }

  return {
    documentId: String(raw.document.id),
    retrievalKey: String(raw.document.retrieval_key),
    documentNumber: raw.document.number ? String(raw.document.number) : null,
    raw,
  };
}

async function tranzilaFetchPdfByRetrievalKey(retrievalKey: string): Promise<Buffer> {
  const url = `https://my.tranzila.com/api/get_financial_document/${encodeURIComponent(retrievalKey)}`;

  const resp = await fetch(url, { method: 'GET' });
  if (!resp.ok) throw new Error(`Tranzila get_financial_document HTTP ${resp.status}`);

  const ct = resp.headers.get('content-type') || '';
  // בהצלחה זה אמור להיות PDF; בכשלון טרנזילה לפעמים מחזירים HTML
  const ab = await resp.arrayBuffer();
  const buf = Buffer.from(ab);

  if (!ct.includes('pdf')) {
    // נסיון לזהות "HTML error" ולא לשמור אותו כ-PDF
    const head = buf.slice(0, 200).toString('utf8').toLowerCase();
    if (head.includes('<html') || head.includes('error')) {
      throw new Error('Tranzila returned HTML error instead of PDF (bad retrieval_key?)');
    }
  }

  return buf;
}

// tranzilaHandshakep – Handshake v1 שמחזיר thtk ל-Hosted Fields
// ===================================================================
export const tranzilaHandshake = onRequest(
  {
    invoker: 'public',
    // מספיק Supabase כדי לקרוא billing_terminals
    secrets: [SUPABASE_URL_S, SUPABASE_KEY_S],
  },
  async (req, res): Promise<void> => {
    try {
      if (handleCors(req, res)) return;
      if (req.method !== 'GET') { res.status(405).send('Method Not Allowed'); return; }

      const tenantSchema = String(req.query.tenantSchema ?? '').trim();
      if (!tenantSchema) { res.status(400).json({ ok: false, error: 'missing tenantSchema' }); return; }

      // Hosted fields for one-time payments must not start if the caller
      // cannot record the result. Card setup retains its owner-based permissions.
      const purpose = req.query.purpose ?? 'profile';
      if (purpose !== 'profile' && purpose !== 'one_time') {
        res.status(400).json({ error: 'Invalid payment purpose' });
        return;
      }
      if (!await authorizeTenant(req, res, req.query.tenantSchema,
        { permission: purpose === 'one_time' ? 'staff' : 'payment-setup' })) return;
      const cfg = await getTranzilaConfigForTenant({ tenantSchema, mode: 'prod' });

      const sum = '1';
      const url = new URL('https://api.tranzila.com/v1/handshake/create');


      url.searchParams.set('supplier', cfg.terminalName);
      url.searchParams.set('sum', sum);
      url.searchParams.set('TranzilaPW', cfg.passwordCharge);

      const resp = await fetch(url.toString(), { method: 'GET' });
      const text = await resp.text();

      const kv: Record<string, string> = Object.fromEntries(
        text.split('&').map((p) => {
          const [k, v] = p.split('=');
          return [k, v ?? ''];
        }),
      );

      const thtk = kv['thtk'];
      if (!resp.ok || !thtk) {
        res.status(resp.status || 500).json({ ok: false, error: 'Failed to get thtk', body: kv });
        return;
      }

      // ✅ מחזירים גם terminal_name כדי שהקליינט לא ישים "moachapp"
      res.json({ thtk, terminal_name: cfg.terminalName });
    } catch (err: any) {
      console.error('[tranzilaHandshake] error:', err);
      res.status(500).json({ ok: false, error: err?.message || 'internal error' });
    }
  },
);


type RecordPaymentArgs = {
  sb: SupabaseClient;
  tenantSchema: string;       // 👈 להוסיף
  parentUid: string | null;
  farmId?: string;
  amountAgorot: number;
  currency?: string;
  method: 'one_time' | 'subscription';
  tx: {
    transaction_id?: string;
    amount?: string;
    token?: string;
    card_type_name?: string;
    credit_card_last_4_digits?: string;
  };
  subscriptionId?: string | null;
};



async function recordPaymentInDb(args: { sb?: any; tenantSchema?: any; parentUid?: any; farmId?: undefined; amountAgorot?: any; currency?: any; method?: any; tx?: any; subscriptionId?: any; payment_method?: any; payment_profile_id?: any; }) {
  const {
    sb,
    tenantSchema,
    parentUid,
    amountAgorot,
    currency,
    method,
    tx,
    subscriptionId,

    // ✅ חדש:
    payment_method,
    payment_profile_id,
  } = args;



  const amountNis = Number(amountAgorot) / 100;
  const today = new Date().toISOString().slice(0, 10);

  const sbTenant = sb; // כי יצרת אותו כבר עם schema=tenantSchema ב-getSupabaseForTenant

  const paymentRow = {
    parent_uid: parentUid ?? null,
    amount: amountNis,
    date: today,
    method,
    invoice_url: null,

    // ✅ החדש:
    payment_method: args.payment_method ?? 'credit_card',
    payment_profile_id: args.payment_profile_id ?? null,
  };


  const { data: inserted, error: payErr } = await sbTenant
    .from('payments')
    .insert(paymentRow as any)
    .select('id')
    .single();

  if (payErr) {
    console.error('[recordPaymentInDb] payments insert error:', payErr);
    throw new Error(payErr.message);
  }

  const paymentId = inserted.id as string;

  // ... payment_profiles + charges כמו שכבר כתבת ...

  return paymentId; // 👈 מחזירים את המזהה
}

/** ===== Tranzila token charge attempt ===== */
async function chargeViaTranzilaToken(args: {
  supplier: string;
  password: string;
  token: string;
  amountAgorot: number;
  orderid?: string;
}): Promise<{
  ok: boolean;
  provider_id: string | null;
  raw: Record<string, string>;
  error?: string;
}> {
  const { supplier, password, token, amountAgorot, orderid } = args;

  const sum = (Number(amountAgorot) / 100).toFixed(2);

  // ✅ זה ה-URL של חיוב טוקן (CGI)
  const url = 'https://secure5.tranzila.com/cgi-bin/tranzila71u.cgi';

  const body = new URLSearchParams({
    supplier: String(supplier),
    password: String(password),
    sum,
    currency: '1',          // ILS
    tranmode: 'V',          // חיוב
    cred_type: '8',         // token
    TranzilaTK: String(token),

    // מומלץ מאוד:
    orderid: orderid ?? `charge_${Date.now()}`,
  });

  let text = '';
  try {
    const resp = await fetch(url, { method: 'POST', body });
    text = await resp.text();

  } catch (e: any) {
    console.error('[chargeViaTranzilaToken] fetch failed', e);
    return { ok: false, provider_id: null, raw: {}, error: e?.message ?? 'fetch failed' };
  }

  const kv: Record<string, string> = Object.fromEntries(
    text.split('&').map((p) => {
      const [k, v] = p.split('=');
      return [k, v ?? ''];
    }),
  );

  const ok = kv['Response'] === '000';
  const providerId = kv['index'] ?? kv['ConfirmationCode'] ?? kv['ConfNum'] ?? null;

  return ok
    ? { ok: true, provider_id: providerId, raw: kv }
    : { ok: false, provider_id: providerId, raw: kv, error: kv['Error'] ?? kv['message'] ?? kv['err'] ?? 'charge failed' };
}


/** ===== Receipt: PDF -> Storage -> update payments.invoice_url ===== */
async function generateAndAttachReceiptUrlOnly(args: {
  sb: SupabaseClient;
  tenantSchema: string;
  paymentId: string;
  amountAgorot: number;
  tx: any;
}) {
  const { sb, tenantSchema, paymentId, amountAgorot, tx } = args;

  const amountNis = (amountAgorot / 100).toFixed(2);
  const dateStr = new Date().toLocaleDateString('he-IL');

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const chunks: Buffer[] = [];

  doc.on('data', (c) => chunks.push(c));
  const pdfPromise = new Promise<Buffer>((resolve) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });

  doc.fontSize(20).text('קבלה על תשלום', { align: 'center' });
  doc.moveDown();
  doc.fontSize(12).text(`תאריך: ${dateStr}`);
  doc.text(`מספר תשלום: ${paymentId}`);
  doc.moveDown();
  doc.text(`סכום: ${amountNis} ₪`);
  if (tx?.transaction_id) doc.text(`אסמכתא: ${tx.transaction_id}`);
  if (tx?.credit_card_last_4_digits)
    doc.text(`4 ספרות אחרונות: **** ${tx.credit_card_last_4_digits}`);
  if (tx?.card_type_name) doc.text(`סוג כרטיס: ${tx.card_type_name}`);

  doc.end();
  const pdfBuffer = await pdfPromise;

  const BUCKET_NAME = 'payments-invoices';
  const filePath = `receipts/${tenantSchema}/${paymentId}.pdf`;

  const { error: uploadErr } = await sb.storage
    .from(BUCKET_NAME)
    .upload(filePath, pdfBuffer, {
      contentType: 'application/pdf',
      upsert: true,
    });

  if (uploadErr) throw new Error(uploadErr.message);

  const { data: publicData } = sb.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  const url = (publicData as any).publicUrl + '?v=' + Date.now();

  await sb.from('payments').update({ invoice_url: url }).eq('id', paymentId);
}

/** ===== mail to secretary on failures ===== */
async function sendSecretaryFailuresEmail(args: {
  to: string;
  tenantSchema: string;
  parentUid: string;
  failures: Array<{
    chargeId: string;
    amountAgorot: number;
    error: string;
  }>;
}) {
  const { to, tenantSchema, parentUid, failures } = args;

  const rows = failures
    .map(
      (f) => `
      <tr>
        <td>${f.chargeId}</td>
        <td>${(f.amountAgorot / 100).toFixed(2)} ₪</td>
        <td>${escapeHtml(f.error)}</td>
      </tr>
    `,
    )
    .join('');

  const html = `
    <div dir="rtl">
      <h3>כשלון סליקה – חיובים שלא הושלמו</h3>
      <p><b>חווה:</b> ${tenantSchema}</p>
      <p><b>הורה:</b> ${parentUid}</p>
      <p>ניסינו לחייב בכל הכרטיסים הפעילים ולא הצלחנו בחיובים הבאים:</p>
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse">
        <thead>
          <tr><th>Charge ID</th><th>סכום</th><th>שגיאה</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  await mailTransport.sendMail({
    to,
    from: '"Smart-Farm Billing" <no-reply@smart-farm>',
    subject: 'כשלון סליקה – חיובים שלא הושלמו',
    html,
  });
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * ===================================================================
 * chargeSelectedChargesForParent
 * ===================================================================
 * מקבל: tenantSchema, parentUid, chargeIds[], secretaryEmail
 * מחייב כל חיוב לפי token של ההורה:
 * - מנסה default -> ואז כרטיסים אחרים
 * - בהצלחה: updates charges + inserts payments + generates receipt url
 * - בכשלון בכל הכרטיסים: מסמן failed + שולח מייל למזכירה
 */
const GMAIL_REFRESH_TOKEN_S = defineSecret('GMAIL_REFRESH_TOKEN');
const GMAIL_CLIENT_ID_S = defineSecret('GMAIL_CLIENT_ID');
const GMAIL_CLIENT_SECRET_S = defineSecret('GMAIL_CLIENT_SECRET');
const INTERNAL_CALL_SECRET_S = defineSecret('INTERNAL_CALL_SECRET');
function logCollection(entry: CardEvent) {
  const write = entry.outcome === 'error' || entry.outcome === 'uncertain'
    ? collectionLogger.error : collectionLogger.info;
  write('bereshit.card_collection', entry);
}

export const chargeSelectedChargesForParent = onRequest(
  {
    invoker: 'public',
    secrets: [
      SUPABASE_URL_S,
      SUPABASE_KEY_S,
      GMAIL_REFRESH_TOKEN_S,
      GMAIL_CLIENT_ID_S,
      GMAIL_CLIENT_SECRET_S,
      INTERNAL_CALL_SECRET_S,

      // סודות טרנזילה (אל תורידי – צריך שיהיו זמינים ב-runtime)
      TRANZILA_PASSWORD_S,
      TRANZILA_PASSWORD_TOKEN_S,
      TRANZILA_APP_KEY_S,
      TRANZILA_SECRET_S,
    ],
  },
  async (req, res) => {
    let event: CardEvent | undefined;
    try {
      if (handleCors(req, res)) return;
      if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
      }

      const {
        tenantSchema,
        parentUid,
        chargeIds,
        invoiceExtraLinesByChild,
      } = req.body as {
        tenantSchema: string;
        parentUid: string;
        chargeIds: string[];
        secretaryEmail?: string | null;
        invoiceExtraLinesByChild?: Record<string, string>;
      };

      if (!tenantSchema || !parentUid || !Array.isArray(chargeIds) || !chargeIds.length) {
        res.status(400).json({ ok: false, error: 'missing tenantSchema/parentUid/chargeIds' });
        return;
      }

      const protectedFarm = tenantSchema === monthlyBillingSchema;
      const actor = await authorizeTenant(req, res, tenantSchema, protectedFarm ? {} : { permission: 'parent', owner: parentUid });
      if (!actor) return;
      if (protectedFarm) {
        approvedAmount(req.body, 'credit_card');
        event = cardEvent(req.body,'setup','error');
      }
      const sb = getSupabaseForTenant(tenantSchema);


      // A) טוענים מסוף ברירת מחדל מהסכמה של החווה (זה מה שחסר אצלך עכשיו)
      const terminal = await loadDefaultBillingTerminal({ sbTenant: sb, provider: 'tranzila', mode: 'prod' });

      if (!terminal.tok_terminal_name) {
        if (event) throw new ApprovalError('מסוף הגבייה אינו מוגדר');
        res.status(500).json({
          ok: false,
          error: 'tok_terminal_name not configured in billing_terminals',
        });

        return;
      }

      if (
        !terminal.secret_key_app_key ||
        !terminal.secret_key_api_secret
      ) {
        if (event) throw new ApprovalError('פרטי הגישה למסוף אינם מוגדרים');
        res.status(500).json({
          ok: false,
          error:
            'Tenant Tranzila API secrets are not configured in billing_terminals',
        });

        return;
      }

      const [tenantAppKey, tenantApiSecret] = await Promise.all([
        accessSecret(terminal.secret_key_app_key),
        accessSecret(terminal.secret_key_api_secret),
      ]);


      if (!terminal.terminal_name) {
        if (event) throw new ApprovalError('מסוף הגבייה אינו מוגדר');
        res.status(500).json({ ok: false, error: 'terminal_name not configured in billing_terminals' });
        return;
      }





      // B) טוענים כרטיסים פעילים של ההורה + החיובים

      // 1) כרטיסים פעילים (default ראשון)
      const { data: profiles, error: pErr } = await sb
        .from('payment_profiles')
        .select('id, token_ref, last4, brand, is_default, created_at, expiry_month, expiry_year')

        .eq('parent_uid', parentUid)
        .eq('active', true)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });

      if (pErr) throw pErr;
      if (!profiles?.length) {
        if (event) throw new ApprovalError('אין כרטיס פעיל להורה');
        res.status(400).json({ ok: false, error: 'no active payment profiles for parent' });
        return;
      }

      if (protectedFarm) {
        const { data: charge, error } = await sb.from('charges').select('description')
          .eq('id', req.body.chargeId).eq('parent_uid', parentUid).maybeSingle();
        if (error || !charge) throw new ApprovalError();
        const now = new Date();
        const profile = profiles.find(p => {
          const year = toTranzilaExpireYearYY(p.expiry_year);
          const month = Number(toTranzilaExpireMonth(p.expiry_month));
          return !!p.token_ref?.trim() && year !== null && month >= 1 && month <= 12 &&
            Date.UTC(2000 + Number(year), month, 1) > now.getTime();
        });
        if (!profile) throw new ApprovalError('אין כרטיס פעיל בתוקף');
        const {paymentId, providerId} = await collectApproved(sb, actor, req.body, 'credit_card', {
          profile: profile.id,
          log: entry => { event = entry; logCollection(entry); },
          report: evidence => readDebitReport(terminal.tok_terminal_name!,profile.token_ref,evidence,
            buildTranzilaAuthV2({appKey:tenantAppKey,apiSecret:tenantApiSecret})),
          send: amountAgorot => chargeByToken({
            timeoutMs: 30000,
            terminalName: terminal.tok_terminal_name!, appKey: tenantAppKey, apiSecret: tenantApiSecret,
            token: profile.token_ref, amountAgorot, description: charge.description ?? 'Monthly charge',
            expiryMonth: profile.expiry_month, expiryYear: profile.expiry_year,
          }),
        });
        try {
          await ensureTranzilaInvoiceForPaymentInternal({tenantSchema, paymentId, actor:actor.uid, extraLinesByChild: invoiceExtraLinesByChild});
        } catch {
          if (event) logCollection({...event, stage:'invoice', outcome:'error'});
          // Payment has committed. Only the document journal determines whether recovery is safe.
        }
        res.json({ok: true, successfulCount: 1, failedCount: 0, skippedCount: 0,
          results: [{ok: true, chargeId: req.body.chargeId, attemptId: req.body.attemptId,
            amountAgorot: req.body.expectedRemainingAgorot, paymentId, providerId}]});
        return;
      }

      // 2) חיובים + יתרות
      const { data: charges, error: cErr } = await sb
        .from('charges')
        .select('id,parent_uid,status,description')
        .in('id', chargeIds)
        .eq('parent_uid', parentUid);

      if (cErr) throw cErr;

      const { data: amounts, error: aErr } = await sb
        .from('v_parent_charges')
        .select('id,parent_uid,remaining_agorot')
        .in('id', chargeIds)
        .eq('parent_uid', parentUid);

      if (aErr) throw aErr;

      const byId = new Map((charges ?? []).map((c: any) => [c.id, c]));
      const missing = chargeIds.filter((id) => !byId.has(id));
      if (missing.length) {
        res.status(404).json({ ok: false, error: `charges not found: ${missing.join(',')}` });
        return;
      }

      const results: any[] = [];

      for (const chargeId of chargeIds) {
        const ch: any = byId.get(chargeId);
        const amtRow = (amounts ?? []).find((a: any) => a.id === chargeId);
        const amountAgorot = Number(amtRow?.remaining_agorot ?? 0);

        // כבר שולם/אין יתרה
        if (String(ch.status) === 'paid' || String(ch.status) === 'succeeded') {
          results.push({ chargeId, skipped: true, reason: 'already_paid' });
          continue;
        }
        if (!Number.isFinite(amountAgorot) || amountAgorot <= 0) {
          results.push({ chargeId, skipped: true, reason: 'amount_is_zero' });
          continue;
        }

        // ניסיונות חיוב על כל הטוקנים הפעילים
        let charged = false;
        let usedProfile: any = null;
        let providerId: string | null = null;
        let lastErrMsg = 'charge failed';

        for (const prof of profiles) {
          const orderId = `ch_${chargeId}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

          const attempt = await chargeByToken({
            terminalName: terminal.tok_terminal_name,

            appKey: tenantAppKey,

            apiSecret: tenantApiSecret,

            token: String(prof.token_ref),

            amountAgorot,

            description:
              ch.description ?? 'Monthly charge',

            expiryMonth: prof.expiry_month,

            expiryYear: prof.expiry_year,
          });

          if (attempt.ok) {
            charged = true;
            usedProfile = prof;
            providerId = attempt.provider_id;
            break;
          } else {
            lastErrMsg = attempt.error || 'charge failed';
          }
        }

        if (!charged) {
          const { error: failureUpdate } = await sb
            .from('charges')
            .update({
              status: 'failed',
              failure_reason: lastErrMsg,
              updated_at: new Date().toISOString(),
            })
            .eq('id', chargeId);

          results.push({ ok: false, chargeId, error: lastErrMsg });
          continue;
        }

        //להוסיף בקשת חשבונית מטרנזילה שוהם 
        //שליחה במייל להורה - שוהם 
        // שוהם - שמירת חשבונית בענן לפי תקיית חווה+ תקיית
        // הצלחה: עדכון charge
        const { error: paidUpdate } = await sb
          .from('charges')
          .update({
            status: 'paid',
            provider_id: providerId,
            profile_id: usedProfile?.id ?? null,
            failure_reason: null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', chargeId);

        // ✅ 1) INSERT ל-payments
        const amountNis = Number(amountAgorot) / 100;
        const today = new Date().toISOString().slice(0, 10);

        const { data: payRow, error: payErr } = await sb
          .from('payments')
          .insert({
            parent_uid: parentUid,
            amount: amountNis,
            date: today,

            // סוג פעולה פנימי אצלך (one_time/charge וכו')
            method: 'charge',

            // ✅ החדש לפי הטבלה שלך:
            payment_method: 'credit_card',            // enum public.payment_method
            payment_profile_id: usedProfile?.id ?? null,

            // אופציונלי: לשמור גם last4/brand אין לך בעמודות כרגע, אז לא.
            invoice_url: null,
            charge_id: chargeId,
          })
          .select('id')
          .single();


        if (payErr) {
          console.error('[chargeSelectedChargesForParent] payments insert error:', payErr);
          // אם את רוצה לא להפיל סליקה שכבר הצליחה, אפשר רק ללוג ולהמשיך
          // אבל עדיף להחזיר שגיאה כדי שתדעי לתקן.
          throw new Error(payErr.message);
        }

        const paymentId = payRow.id as string;

        // ✅ 2) יצירת PDF + העלאה + עדכון invoice_url
        // await generateAndAttachReceiptUrlOnly({
        //   sb,
        //   tenantSchema,
        //   paymentId,
        //   amountAgorot,
        //   tx: {
        //     transaction_id: providerId,
        //     credit_card_last_4_digits: usedProfile?.last4,
        //     card_type_name: usedProfile?.brand,
        //   },
        // });
        try {
          await ensureTranzilaInvoiceForPaymentInternal({
            tenantSchema,
            paymentId,
            extraLinesByChild: invoiceExtraLinesByChild,
          });
        } catch (err: any) {
          console.error('[invoice after charge] failed', err?.message || err);

          // לא מפילים סליקה – רק מסמנים שהחשבונית נכשלה
          await sb.from('payments').update({
            invoice_status: 'failed',
            invoice_updated_at: new Date().toISOString(),
          }).eq('id', paymentId);
        }

        results.push({
          ok: true,
          chargeId,
          paymentId,
          providerId,
          paymentProfileId: usedProfile?.id ?? null,
        });

      }

      const failedResults = results.filter(
        (result: any) => result.ok === false
      );

      const successfulResults = results.filter(
        (result: any) => result.ok === true
      );

      const skippedResults = results.filter(
        (result: any) => result.skipped === true
      );

      if (failedResults.length > 0) {
        const errorMessage = failedResults
          .map(
            (result: any) =>
              result.error || 'החיוב נכשל'
          )
          .join(', ');

        res.status(400).json({
          ok: false,

          error: errorMessage,

          results,

          failedCount: failedResults.length,

          successfulCount: successfulResults.length,

          skippedCount: skippedResults.length,
        });

        return;
      }

      res.json({
        ok: true,

        results,

        failedCount: 0,

        successfulCount: successfulResults.length,

        skippedCount: skippedResults.length,
      });
    } catch (e: any) {
      if (event?.stage === 'setup') logCollection(event);
      if (e instanceof ApprovalError) { res.status(409).json({ok: false, error: e.message}); return; }
      if (req.body?.tenantSchema === monthlyBillingSchema) {
        res.status(500).json({ok:false,error:'שגיאה בעיבוד התשלום. יש לבדוק את מצבו לפני ניסיון נוסף'});
        return;
      }
      console.error('[chargeSelectedChargesForParent] error:', e);
      res.status(500).json({ ok: false, error: e?.message ?? 'internal error' });
    }
  },
);
export const
  createManualPaymentAndInvoice = onRequest(
    {
      invoker: 'public',
      secrets: [
        SUPABASE_URL_S,
        SUPABASE_KEY_S,
        TRANZILA_APP_KEY_S,
        TRANZILA_SECRET_S,
        INTERNAL_CALL_SECRET_S,
      ],
    },
    async (req, res) => {
      try {
        if (handleCors(req, res)) return;

        if (req.method !== 'POST') {
          res.status(405).send('Method Not Allowed');
          return;
        }

        const {
          tenantSchema,
          parentUid,
          chargeId,
          paymentMethod,
          reference,
          checkNumber,
          bank,
          bankBranch,
          bankAccount,
          shouldCreateInvoice,
          invoiceExtraLinesByChild,
        } = req.body as {
          tenantSchema: string;
          parentUid: string;
          chargeId: string;
          paymentMethod: 'cash' | 'bank_transfer' | 'check';
          reference?: string | null;
          checkNumber?: string | null;
          bank?: string | null;
          bankBranch?: string | null;
          bankAccount?: string | null;
          shouldCreateInvoice?: boolean;
          invoiceExtraLinesByChild?: Record<string, string>;
        };

        if (!tenantSchema || !parentUid || !chargeId || !paymentMethod) {
          res.status(400).json({
            ok: false,
            error: 'missing tenantSchema/parentUid/chargeId/paymentMethod',
          });
          return;
        }

        if (!['cash', 'bank_transfer', 'check'].includes(paymentMethod)) {
          res.status(400).json({
            ok: false,
            error: 'invalid paymentMethod',
          });
          return;
        }

        if (paymentMethod === 'bank_transfer' && !String(reference || '').trim()) {
          res.status(400).json({
            ok: false,
            error: 'missing bank transfer reference',
          });
          return;
        }

        if (paymentMethod === 'check' && !String(checkNumber || '').trim()) {
          res.status(400).json({
            ok: false,
            error: 'missing check number',
          });
          return;
        }

        const actor = await authorizeTenant(req, res, tenantSchema);
        if (!actor) return;
        const protectedFarm = tenantSchema === monthlyBillingSchema;
        if (protectedFarm) approvedAmount(req.body, paymentMethod);
        const sb = getSupabaseForTenant(tenantSchema);

        const { data: charge, error: chargeErr } = await sb
          .from('charges')
          .select('id,parent_uid,status,description')
          .eq('id', chargeId)
          .eq('parent_uid', parentUid)
          .maybeSingle();

        if (chargeErr) throw chargeErr;

        if (!charge) {
          res.status(404).json({
            ok: false,
            error: 'charge not found',
          });
          return;
        }

        if (protectedFarm && !['draft','partial','open'].includes(charge.status)) throw new ApprovalError();
        if (String(charge.status) === 'paid' || String(charge.status) === 'succeeded') {
          res.json({
            ok: true,
            skipped: true,
            reason: 'already_paid',
          });
          return;
        }

        const { data: amountRow, error: amountErr } = await sb
          .from('v_parent_charges')
          .select('id,remaining_agorot')
          .eq('id', chargeId)
          .eq('parent_uid', parentUid)
          .maybeSingle();

        if (amountErr) throw amountErr;

        const amountAgorot = Number(amountRow?.remaining_agorot ?? 0);

        if (protectedFarm && amountAgorot !== req.body.expectedRemainingAgorot) throw new ApprovalError();
        if (!Number.isFinite(amountAgorot) || amountAgorot <= 0) {
          res.json({
            ok: true,
            skipped: true,
            reason: 'amount_is_zero',
          });
          return;
        }

        const nowIso = new Date().toISOString();
        const today = nowIso.slice(0, 10);
        const amountNis = Number((amountAgorot / 100).toFixed(2));

        let officeNote: string | null = null;

        if (paymentMethod === 'bank_transfer') {
          officeNote = `העברה בנקאית - אסמכתא: ${String(reference).trim()}`;
        }

        if (paymentMethod === 'check') {
          officeNote = `שיק מספר: ${String(checkNumber).trim()}`;
        }

        if (paymentMethod === 'cash') {
          officeNote = 'תשלום מזומן';
        }

        let paymentId: string;
        if (protectedFarm) {
          ({paymentId} = await collectApproved(sb, actor, req.body, paymentMethod, {note: officeNote}));
        } else {
          const { data: paymentRow, error: paymentErr } = await sb
            .from('payments')
            .insert({
              parent_uid: parentUid,
              amount: amountNis,
              date: today,
              method: paymentMethod,
              payment_method: paymentMethod,
              payment_profile_id: null,
              invoice_url: null,
              charge_id: chargeId,
              office_note: officeNote,
              invoice_status: shouldCreateInvoice ? 'pending' : 'none',
            })
            .select('id')
            .single();

          if (paymentErr) throw new Error(paymentErr.message);

          paymentId = paymentRow.id as string;

          const { error: paidUpdate } = await sb
            .from('charges')
            .update({
              status: 'paid',
              provider_id: null,
              profile_id: null,
              updated_at: nowIso,
            })
            .eq('id', chargeId);
        }
        let invoiceUrl: string | null = null;
        let invoiceError: string | null = null;

        if (shouldCreateInvoice === true) {
          try {
            const invoice =
              await ensureTranzilaInvoiceForPaymentInternal({
                tenantSchema,
                paymentId,
                extraLinesByChild: invoiceExtraLinesByChild,
                actor:actor.uid,
                paymentMethod,
                paymentMeta: {
                  reference: reference || null,
                  cheque_number: checkNumber || null,
                },
              } as any);
            invoiceUrl =
              (invoice as any)?.invoiceUrl ??
              (invoice as any)?.tranzilaInvoiceUrl ??
              null;
          } catch (err: any) {
            invoiceError = protectedFarm ? 'התשלום נשמר. יש לבדוק את המסמכים במסך התשלומים.' : err?.message ?? 'invoice failed';

            console.error('[manual payment invoice] failed', invoiceError);

            if(!protectedFarm) await sb
              .from('payments')
              .update({
                invoice_status: 'failed',
                invoice_updated_at: new Date().toISOString(),
              })
              .eq('id', paymentId);
          }
        }

        res.json({
          ok: true,
          paymentId,
          chargeId,
          amountAgorot,
          paymentMethod,
          invoiceUrl,
          invoiceError,
        });
      } catch (e: any) {
        if (e instanceof ApprovalError) { res.status(409).json({ok: false, error: e.message}); return; }
        console.error('[createManualPaymentAndInvoice] error:', e);
        res.status(500).json({
          ok: false,
          error: e?.message ?? 'internal error',
        });
      }
    }
  );
export const chargeSelectedChargesForRider = onRequest(
  {
    invoker: 'public',
    secrets: [
      SUPABASE_URL_S,
      SUPABASE_KEY_S,
      INTERNAL_CALL_SECRET_S,
      TRANZILA_PASSWORD_S,
      TRANZILA_PASSWORD_TOKEN_S,
      TRANZILA_APP_KEY_S,
      TRANZILA_SECRET_S,
    ],
  },
  async (req, res) => {
    try {
      if (handleCors(req, res)) return;

      if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
      }

      const { tenantSchema, riderUid, chargeIds } = req.body as {
        tenantSchema: string;
        riderUid: string;
        chargeIds: string[];
        secretaryEmail?: string | null;
      };

      if (!tenantSchema || !riderUid || !Array.isArray(chargeIds) || !chargeIds.length) {
        res.status(400).json({
          ok: false,
          error: 'missing tenantSchema/riderUid/chargeIds',
        });
        return;
      }

      if (!await authorizeTenant(req, res, tenantSchema)) return;
      const sb = getSupabaseForTenant(tenantSchema);

      const terminal = await loadDefaultBillingTerminal({
        sbTenant: sb,
        provider: 'tranzila',
        mode: 'prod',
      });

      if (!terminal.tok_terminal_name) {
        res.status(500).json({
          ok: false,
          error: 'tok_terminal_name not configured in billing_terminals',
        });
        return;
      }

      if (
        !terminal.secret_key_app_key ||
        !terminal.secret_key_api_secret
      ) {
        res.status(500).json({
          ok: false,

          error:
            'Tenant Tranzila API secrets are not configured in billing_terminals',
        });

        return;
      }

      const [tenantAppKey, tenantApiSecret] =
        await Promise.all([
          accessSecret(terminal.secret_key_app_key),

          accessSecret(terminal.secret_key_api_secret),
        ]);


      const { data: profiles, error: pErr } = await sb
        .from('independent_rider_payment_profiles')
        .select('id, token_ref, last4, brand, is_default, created_at, expiry_month, expiry_year')
        .eq('rider_uid', riderUid)
        .eq('active', true)
        .order('is_default', { ascending: false })
        .order('created_at', { ascending: false });

      if (pErr) throw pErr;

      const activeProfiles = (profiles ?? []).filter((p: any) => !isPaymentProfileExpired(p));

      if (!activeProfiles.length) {
        res.status(400).json({
          ok: false,
          error: profiles?.length
            ? 'all rider payment profiles are expired'
            : 'no active payment profiles for rider',
        });
        return;
      }

      const { data: charges, error: cErr } = await sb
        .from('rider_charges')
        .select('id, rider_uid, status, description, amount_agorot, paid_agorot')
        .in('id', chargeIds)
        .eq('rider_uid', riderUid);

      if (cErr) throw cErr;

      const byId = new Map((charges ?? []).map((c: any) => [c.id, c]));
      const missing = chargeIds.filter((id) => !byId.has(id));

      if (missing.length) {
        res.status(404).json({
          ok: false,
          error: `rider charges not found: ${missing.join(',')}`,
        });
        return;
      }

      const results: any[] = [];

      for (const chargeId of chargeIds) {
        const charge: any = byId.get(chargeId);

        if (String(charge.status) === 'paid') {
          results.push({ chargeId, skipped: true, reason: 'already_paid' });
          continue;
        }

        if (String(charge.status) === 'cancelled') {
          results.push({ chargeId, skipped: true, reason: 'cancelled' });
          continue;
        }

        const creditsAgorot = await getRiderChargeCreditsAgorot(sb, chargeId);

        const amountAgorot = Math.max(
          Number(charge.amount_agorot ?? 0) -
          Number(charge.paid_agorot ?? 0) -
          creditsAgorot,
          0
        );

        if (!Number.isFinite(amountAgorot) || amountAgorot <= 0) {
          results.push({ chargeId, skipped: true, reason: 'amount_is_zero' });
          continue;
        }

        let charged = false;
        let usedProfile: any = null;
        let providerId: string | null = null;
        let lastErrMsg = 'charge failed';

        for (const prof of activeProfiles) {
          const attempt = await chargeByToken({
            terminalName: terminal.tok_terminal_name,

            appKey: tenantAppKey,

            apiSecret: tenantApiSecret,

            token: String(prof.token_ref),

            amountAgorot,

            description:
              charge.description ?? 'Rider charge',

            expiryMonth: prof.expiry_month,

            expiryYear: prof.expiry_year,
          });

          if (attempt.ok) {
            charged = true;
            usedProfile = prof;
            providerId = attempt.provider_id;
            break;
          }

          lastErrMsg = attempt.error || 'charge failed';
        }

        if (!charged) {
          await sb
            .from('rider_charges')
            .update({
              status: 'failed',
              updated_at: new Date().toISOString(),
            })
            .eq('id', chargeId);

          results.push({
            ok: false,
            chargeId,
            error: lastErrMsg,
          });

          continue;
        }

        const amountNis = Number((amountAgorot / 100).toFixed(2));
        const nowIso = new Date().toISOString();

        const { data: payRow, error: payErr } = await sb
          .from('independent_rider_payments')
          .insert({
            rider_uid: riderUid,
            rider_charge_id: chargeId,
            payment_profile_id: usedProfile?.id ?? null,
            amount: amountNis,
            currency: 'ILS',
            method: 'credit_card',
            status: 'succeeded',
            provider: 'tranzila',
            provider_transaction_id: providerId,
            tranzila_invoice_url: null,
            date: nowIso,
            created_at: nowIso,
            updated_at: nowIso,
          })
          .select('id')
          .single();

        if (payErr) throw new Error(payErr.message);

        const paymentId = payRow.id as string;

        await sb
          .from('rider_charges')
          .update({
            status: 'paid',
            paid_agorot: Number(charge.paid_agorot ?? 0) + amountAgorot,
            updated_at: nowIso,
          })
          .eq('id', chargeId);

        try {
          const invoice = await ensureTranzilaInvoiceForRiderPaymentInternal({
            sb,
            tenantSchema,
            riderUid,
            chargeId,
            paymentId,
            paymentProfileId: usedProfile?.id ?? null,
            amountAgorot,
          });

          await sb
            .from('independent_rider_payments')
            .update({
              tranzila_invoice_url: invoice.invoiceUrl,
              updated_at: new Date().toISOString(),
            })
            .eq('id', paymentId);

          results.push({
            ok: true,
            chargeId,
            paymentId,
            providerId,
            invoiceUrl: invoice.invoiceUrl,
          });
        } catch (invoiceErr: any) {
          console.error('[rider invoice after charge] failed', invoiceErr?.message || invoiceErr);

          results.push({
            ok: true,
            chargeId,
            paymentId,
            providerId,
            invoice_error: invoiceErr?.message ?? 'invoice failed',
          });
        }
      }

      res.json({
        ok: true,
        results,
        failedCount: results.filter((r) => r.ok === false).length,
      });
    } catch (e: any) {
      console.error('[chargeSelectedChargesForRider] error:', e);
      res.status(500).json({
        ok: false,
        error: e?.message ?? 'internal error',
      });
    }
  }
);

function isPaymentProfileExpired(profile: any): boolean {
  if (!profile?.expiry_month || !profile?.expiry_year) return false;

  const expiryEnd = new Date(
    Number(profile.expiry_year),
    Number(profile.expiry_month),
    0,
    23,
    59,
    59
  );

  return expiryEnd < new Date();
}

async function getRiderChargeCreditsAgorot(
  sb: SupabaseClient,
  chargeId: string
): Promise<number> {
  const { data, error } = await sb
    .from('rider_credits')
    .select('amount_agorot')
    .eq('related_charge_id', chargeId);

  if (error) throw error;

  return (data ?? []).reduce(
    (sum: number, row: any) => sum + Number(row.amount_agorot ?? 0),
    0
  );
}


// async function sendRiderInvoiceViaNotifyUser(args: {
//   tenantSchema: string;
//   riderUid: string;
//   riderFullName: string | null;
//   documentNumber: string | null;
//   invoiceUrl: string;
//   pdfBuffer: Buffer;
// }) {
//   const internalSecret = envOrSecret(INTERNAL_CALL_SECRET_S, 'INTERNAL_CALL_SECRET');
//   if (!internalSecret) throw new Error('Missing INTERNAL_CALL_SECRET');

//   const riderName = args.riderFullName || 'רוכב/ת';

//   const payload = {
//     tenantSchema: args.tenantSchema,

//     // חשוב: אצלך notifyUser מצפה ל-independent, לא independent_rider
//     userType: 'independent',
//     uid: args.riderUid,

//     forceEmail: true,
//     subject: `חשבונית ${args.documentNumber ?? ''}`.trim(),
//     html: `
//       <div dir="rtl" style="font-family: Arial, sans-serif">
//         <p>שלום ${riderName},</p>
//         <p>מצורפת החשבונית עבור התשלום שבוצע.</p>
//         <p>תודה,<br/>Smart Farm</p>
//       </div>
//     `.trim(),
//     attachments: [
//       {
//         filename: `invoice-${args.documentNumber ?? 'payment'}.pdf`,
//         contentType: 'application/pdf',
//         contentBase64: args.pdfBuffer.toString('base64'),
//       },
//     ],
//   };

//   const r = await fetch(NOTIFY_USER_URL, {
//     method: 'POST',
//     headers: {
//       'Content-Type': 'application/json',
//       'X-Internal-Secret': internalSecret,
//     },
//     body: JSON.stringify(payload),
//   });

//   const json: any = await r.json().catch(() => ({}));



//   if (!r.ok) {
//     throw new Error(`notifyUser failed: ${json?.message || json?.error || r.statusText}`);
//   }

//   return json;
// }


// ===================================================================
// recordOneTimePayment – רישום תשלום חד-פעמי ב-DB
// ===================================================================


export const recordOneTimePayment = onRequest(
  {
    invoker: 'public',
    secrets: [SUPABASE_URL_S, SUPABASE_KEY_S],
  },
  async (req, res): Promise<void> => {
    try {
      if (handleCors(req, res)) return;
      if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
      }

      const { parentUid, tenantSchema, amountAgorot, tx, email, fullName } = req.body as {
        parentUid?: string | null;
        tenantSchema?: string | null;
        amountAgorot: number;
        tx: any;
        email?: string | null;
        fullName?: string | null;
      };

      if (amountAgorot == null || !tx) {
        res.status(400).json({ ok: false, error: 'missing amountAgorot/tx' });
        return;
      }

      if (!await authorizeTenant(req, res, tenantSchema)) return;
      const sb = getSupabaseForTenant(tenantSchema);

      const paymentId = await recordPaymentInDb({
        sb,
        tenantSchema: tenantSchema,
        parentUid: parentUid ?? null,
        farmId: undefined,
        amountAgorot,
        currency: 'ILS',
        method: 'one_time',
        tx,
        subscriptionId: null,
      });

      // אחרי שהשורה נשמרה – מנפיקים קבלה ושולחים מייל
      if (email) {
        await generateAndSendReceipt({
          sb,
          tenantSchema,
          paymentId,
          email,
          fullName: fullName || null,
          amountAgorot,
          tx,
        });
      }

      res.json({ ok: true });
    } catch (e: any) {
      console.error('[recordOneTimePayment] error:', e);
      res.status(500).json({ ok: false, error: e?.message ?? 'internal error' });
    }
  },
);

async function generateAndSendReceipt(args: {
  sb: SupabaseClient;
  tenantSchema?: string | null;
  paymentId: string;
  email: string;
  fullName: string | null;
  amountAgorot: number;
  tx: any;
}) {
  const { sb, tenantSchema, paymentId, email, fullName, amountAgorot, tx } = args;

  const amountNis = (amountAgorot / 100).toFixed(2);
  const dateStr = new Date().toLocaleDateString('he-IL');

  // 1) יצירת PDF בזיכרון
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const chunks: Buffer[] = [];

  doc.on('data', (chunk) => chunks.push(chunk));
  const pdfPromise = new Promise<Buffer>((resolve) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
  });

  doc.fontSize(20).text('קבלה על תשלום', { align: 'center' });
  doc.moveDown();

  doc.fontSize(12).text(`תאריך: ${dateStr}`);
  doc.text(`מספר תשלום: ${paymentId}`);
  if (fullName) doc.text(`שם לקוח: ${fullName}`);
  doc.text(`אימייל: ${email}`);
  doc.moveDown();

  doc.text(`סכום: ${amountNis} ₪`);
  doc.text(`אמצעי תשלום: כרטיס אשראי`);
  if (tx?.transaction_id) {
    doc.text(`אסמכתא: ${tx.transaction_id}`);
  }
  if (tx?.credit_card_last_4_digits) {
    doc.text(`4 ספרות אחרונות: **** ${tx.credit_card_last_4_digits}`);
  }

  doc.end();
  const pdfBuffer = await pdfPromise;

  // 2) העלאה ל-Supabase Storage לבאקט: payments-invoices
  const BUCKET_NAME = 'payments-invoices';
  const filePath = `receipts/${tenantSchema || 'public'}/${paymentId}.pdf`;



  const { error: uploadErr } = await sb.storage
    .from(BUCKET_NAME)
    .upload(filePath, pdfBuffer, {
      contentType: 'application/pdf',
      upsert: true,
    });

  if (uploadErr) {
    console.error('[generateAndSendReceipt] upload error:', uploadErr);
    throw new Error(uploadErr.message);
  }

  // 3) URL פומבי מהבאקט (כמו בקוד של instructor-image)
  const { data: publicData } = sb.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  const url = (publicData as any).publicUrl + '?v=' + Date.now();

  // 4) עדכון ה־URL ב-DB
  await sb
    .from('payments')
    .update({ invoice_url: url })
    .eq('id', paymentId);

  // 5) שליחת המייל עם הקבלה
  const subject = 'קבלה על תשלום';
  const html = `
    <div dir="rtl">
      <p>שלום ${fullName || ''},</p>
      <p>תודה על התשלום.</p>
      <p><strong>סכום:</strong> ${amountNis} ₪</p>
      <p><strong>תאריך:</strong> ${dateStr}</p>
      <p><strong>מספר תשלום:</strong> ${paymentId}</p>
      <p>מצורפת קבלה בקובץ PDF.</p>
    </div>
  `;

  await mailTransport.sendMail({
    to: email,
    from: '"smart-farm" <no-reply@smart-farm>',
    subject,
    html,
    attachments: [
      {
        filename: `receipt-${paymentId}.pdf`,
        content: pdfBuffer,
      },
    ],
  });
}
export const savePaymentMethod = onRequest(
  {
    invoker: 'public',
    secrets: [SUPABASE_URL_S, SUPABASE_KEY_S],
  },
  async (req, res): Promise<void> => {
    try {
      if (handleCors(req, res)) return;

      if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
      }

      const {
        userType,
        parentUid,
        riderUid,
        tenantSchema,
        token,
        last4,
        brand,
        expiryMonth,
        expiryYear,
      } = req.body as any;

      const isIndependentRider = userType === 'independent_rider';

      const ownerUid = isIndependentRider ? riderUid : parentUid;

      if (!tenantSchema || !ownerUid || !token) {
        res.status(400).json({
          ok: false,
          error: isIndependentRider
            ? 'missing tenantSchema/riderUid/token'
            : 'missing tenantSchema/parentUid/token',
        });
        return;
      }

      if (!await authorizeTenant(req, res, tenantSchema, { permission: isIndependentRider ? 'independent' : 'parent', owner: ownerUid })) return;
      const sb = getSupabaseForTenant(String(tenantSchema));

      const tableName = isIndependentRider
        ? 'independent_rider_payment_profiles'
        : 'payment_profiles';

      const uidColumn = isIndependentRider
        ? 'rider_uid'
        : 'parent_uid';

      const existingOwnerKey = isIndependentRider
        ? 'existingRiderUid'
        : 'existingParentUid';

      const expMonth = normalizeExpiryMonth(expiryMonth);
      const expYear = normalizeExpiryYear(expiryYear);

      // האם כבר יש default פעיל לאותו משתמש
      const { data: existingDefault, error: defErr } = await sb
        .from(tableName)
        .select('id')
        .eq(uidColumn, String(ownerUid))
        .eq('active', true)
        .eq('is_default', true)
        .limit(1);

      if (defErr) throw defErr;

      const shouldBeDefault = !(existingDefault?.length);

      // בדיקה אם הטוקן כבר קיים באותה טבלה
      const { data: existingToken, error: existingTokenErr } = await sb
        .from(tableName)
        .select(`id, ${uidColumn}, last4, brand, active, is_default`)
        .eq('provider', 'tranzila')
        .eq('token_ref', String(token))
        .maybeSingle();

      if (existingTokenErr) {
        console.error('[savePaymentMethod] existing token query error', existingTokenErr);
        res.status(500).json({
          ok: false,
          error: existingTokenErr.message,
        });
        return;
      }

      if (existingToken) {
        const existingOwnerUid = isIndependentRider
          ? (existingToken as any).rider_uid
          : (existingToken as any).parent_uid;

        if (String(existingOwnerUid) !== String(ownerUid)) {
          res.status(409).json({
            ok: false,
            error: 'CARD_EXISTS_FOR_ANOTHER_USER',
            message: 'האשראי קיים אצל משתמש אחר ולא ניתן לשמור אותו',
          });
          return;
        }

        if (existingToken.active === true) {
          res.status(409).json({
            ok: false,
            error: 'CARD_ALREADY_EXISTS',
            message: 'לא ניתן לשמור אותו כרטיס אשראי פעמיים',
          });
          return;
        }


        const { error: reactivateErr } = await sb
          .from(tableName)
          .update({
            active: true,
            is_default: shouldBeDefault,
            last4: last4 ?? existingToken.last4 ?? null,
            brand: brand ?? existingToken.brand ?? null,
            expiry_month: expMonth,
            expiry_year: expYear,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingToken.id);

        if (reactivateErr) {
          res.status(500).json({
            ok: false,
            error: reactivateErr.message,
          });
          return;
        }

        res.json({
          ok: true,
          is_default: shouldBeDefault,
          reactivated: true,
        });
        return;
      }

      const insertPayload = {
        [uidColumn]: String(ownerUid),
        provider: 'tranzila',
        token_ref: String(token),
        last4: last4 ?? null,
        brand: brand ?? null,
        expiry_month: expMonth,
        expiry_year: expYear,
        active: true,
        is_default: shouldBeDefault,
      };

      const { error: insErr } = await sb
        .from(tableName)
        .insert(insertPayload);

      if (insErr) {
        console.error('[savePaymentMethod] insert error', insErr);

        if (insErr.code === '23505') {
          res.status(409).json({
            ok: false,
            error: 'CARD_ALREADY_EXISTS',
            message: 'הכרטיס שהוסף כבר קיים במערכת',
            details: insErr.details,
          });
          return;
        }

        res.status(500).json({
          ok: false,
          error: insErr.message,
          details: insErr.details,
          hint: insErr.hint,
          code: insErr.code,
        });
        return;
      }

      res.json({
        ok: true,
        is_default: shouldBeDefault,
        userType: isIndependentRider ? 'independent_rider' : 'parent',
      });
      return;
    } catch (e: any) {
      console.error('[savePaymentMethod] error', e);
      res.status(500).json({
        ok: false,
        error: e?.message ?? 'internal error',
      });
      return;
    }
  },
);
function normalizeExpiryYear(y: any): number | null {
  if (y === null || y === undefined || y === '') return null;
  const n = Number(y);
  if (!Number.isFinite(n)) return null;

  // כבר שנה מלאה
  if (n >= 1000) return n;

  // YY -> YYYY (נניח 2000-2099)
  if (n >= 0 && n <= 99) return 2000 + n;

  return null;
}

function normalizeExpiryMonth(m: any): number | null {
  if (m === null || m === undefined || m === '') return null;
  const n = Number(m);
  if (!Number.isFinite(n)) return null;
  if (n < 1 || n > 12) return null;
  return n;
}
function toTranzilaExpireYearYY(y: any): number | null {
  if (y === null || y === undefined || y === '') return null;
  const n = Number(y);
  if (!Number.isFinite(n)) return null;

  // אם שמור YYYY (2029) -> YY (29)
  if (n >= 1000) return n % 100;

  // אם כבר YY
  if (n >= 0 && n <= 99) return n;

  return null;
}

function toTranzilaExpireMonth(m: any): number | null {
  if (m === null || m === undefined || m === '') return null;
  const n = Number(m);
  if (!Number.isFinite(n)) return null;
  if (n < 1 || n > 12) return null;
  return n;
}

