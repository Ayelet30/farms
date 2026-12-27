import { authorizeTenant } from './tenant-access';
import { Instruction, Receipt, processInvoice, invoiceInputs, reviewInvoice } from './bereshit-invoices';
import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import * as crypto from "crypto";
import fetch from "node-fetch";
import {
  sendEmailCore,
  SUPABASE_URL_S,
  SUPABASE_KEY_S,
} from "./gmail/email-core";
import { SecretManagerServiceClient } from "@google-cloud/secret-manager";



// ===== Secrets =====

const TRANZILA_APP_KEY_S = defineSecret("TRANZILA_APP_KEY");
const TRANZILA_SECRET_S = defineSecret("TRANZILA_SECRET");
const INTERNAL_CALL_SECRET_S = defineSecret("INTERNAL_CALL_SECRET");


function vatPercentByDate(docDate: string) {
  return docDate >= "2025-01-01" ? 18 : 17;
}






// ===== Types =====
type BillingTerminalRow = {
  terminal_name: string;
  tok_terminal_name: string | null;

  mode: string;
  active: boolean;
  is_default: boolean;
  provider?: string;

  secret_key_app_key: string | null;
  secret_key_api_secret: string | null;
};

type PaymentRow = {
  id: string;
  amount: number | null; // ILS in DB (your existing field)
  date: string | null; // YYYY-MM-DD
  parent_uid: string | null;
  charge_id: string | null; // uuid or null
  invoice_status?: string | null;
  payment_profile_id?: string | null;

};
type PaymentProfileRow = {
  id: string;
  brand: string | null;
  last4: string | null;
};

type ParentRow = {
  uid: string;
  first_name: string | null;
  last_name: string | null;
  id_number: string | null;
  email: string | null;
};

type LessonBillingItemRow = {
  occur_date: string;
  child_id: string;          // uuid as string
  unit_price_agorot: number;
  quantity: number;
  amount_agorot: number;
};

type ParentCreditRow = {
  id: string;
  amount_agorot: number;
  reason: string;
  related_charge_id: string | null;
  created_at: string | null;
  child_id: string;
};
type ChargeItemRow = {
  id: string;
  description: string;
  amount_agorot: number;
  quantity: number;
  unit_price_agorot: number | null;
  item_date: string | null;
  child_id: string | null;
  item_type: string;
};
const NOTIFY_USER_URL =
  "https://us-central1-bereshit-ac5d8.cloudfunctions.net/notifyUser";
// ===== Helpers =====
async function getFarmNameBySchema(tenantSchema: string): Promise<string> {
  const sbPublic = getSupabaseForTenant("public");

  const { data, error } = await sbPublic
    .from("farms")
    .select("name")
    .eq("schema_name", tenantSchema)
    .maybeSingle();

  if (error) throw new Error(`farms query failed: ${error.message}`);
  return (data?.name as string) || "החווה";
}

function envOrSecret(s: ReturnType<typeof defineSecret>, name: string) {
  return s.value() || process.env[name];
}

const secretManagerClient =
  new SecretManagerServiceClient();

const secretValueCache =
  new Map<string, string>();

async function accessSecret(
  resourceName: string
): Promise<string> {
  const normalizedName =
    String(resourceName ?? "").trim();

  if (!normalizedName) {
    throw new Error(
      "Missing Secret Manager resource name"
    );
  }

  const cached =
    secretValueCache.get(normalizedName);

  if (cached) {
    return cached;
  }

  const [version] =
    await secretManagerClient.accessSecretVersion({
      name: normalizedName,
    });

  const value =
    version.payload?.data?.toString("utf8").trim() ?? "";

  if (!value) {
    throw new Error(
      `Secret is empty: ${normalizedName}`
    );
  }

  secretValueCache.set(normalizedName, value);

  return value;
}

function getSupabaseForTenant(schema?: string | null): SupabaseClient {
  const url = envOrSecret(SUPABASE_URL_S, "SUPABASE_URL");
  const key = envOrSecret(SUPABASE_KEY_S, "SUPABASE_SERVICE_KEY");
  if (!url || !key) throw new Error("Missing Supabase credentials");
  return createClient(url, key, { db: { schema: schema || "public" } }) as SupabaseClient;
}

function handleCors(req: any, res: any): boolean {
  if (req.method === "OPTIONS") {
    res.set("Access-Control-Allow-Origin", "*");
    res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.status(204).send("");
    return true;
  }
  res.set("Access-Control-Allow-Origin", "*");
  return false;
}

function buildTranzilaAuth(args: {
  appKey: string;
  apiSecret: string;
}) {
  const appKey =
    String(args.appKey ?? "").trim();

  const apiSecret =
    String(args.apiSecret ?? "").trim();

  if (!appKey || !apiSecret) {
    throw new Error(
      "Missing tenant-specific Tranzila APP_KEY/API_SECRET"
    );
  }

  const requestTime =
    Math.floor(Date.now() / 1000).toString();

  const nonce =
    crypto.randomBytes(20).toString("hex");

  const signingKey =
    `${apiSecret}${requestTime}${nonce}`;

  const accessToken = crypto
    .createHmac("sha256", signingKey)
    .update(appKey)
    .digest("hex");

  return {
    appKey,
    requestTime,
    nonce,
    accessToken,
  };
}

async function sendSplitInvoicesViaNotifyUser(params: {
  sb: SupabaseClient;
  tenantSchema: string;
  parentUid: string;
  parentFullName: string;
  farmName: string;
  invoices: any[];
}) {
  const { sb, tenantSchema, parentUid, parentFullName, farmName, invoices } = params;

  const internalSecret = envOrSecret(INTERNAL_CALL_SECRET_S, "INTERNAL_CALL_SECRET");
  if (!internalSecret) throw new Error("Missing INTERNAL_CALL_SECRET");

  const attachments = [];

  for (const inv of invoices) {
    if (!inv.invoice_storage_bucket || !inv.invoice_storage_path) continue;

    const { data, error } = await sb.storage
      .from(inv.invoice_storage_bucket)
      .download(inv.invoice_storage_path);

    if (error) throw new Error(`Failed to download invoice PDF: ${error.message}`);
    if (!data) throw new Error("Invoice PDF is empty");

    const pdfBuffer = Buffer.from(await data.arrayBuffer());

    attachments.push({
      filename: `invoice-${inv.document_number ?? inv.child_id ?? "payment"}.pdf`,
      contentType: "application/pdf",
      contentBase64: pdfBuffer.toString("base64"),
    });
  }

  if (!attachments.length) {
    throw new Error("No invoice attachments found");
  }

  const notifyPayload = {
    tenantSchema,
    userType: "parent",
    uid: parentUid,
    forceEmail: true,
    subject: `חשבוניות עבור התשלום`,
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif">
        <p>שלום ${parentFullName},</p>
        <p>מצורפות החשבוניות עבור התשלום שבוצע.</p>
        <p>החשבוניות פוצלו לפי ילד/ה.</p>
        <p>תודה,<br/>חוות ${farmName}</p>
      </div>
    `.trim(),
    attachments,
  };

  const r = await fetch(NOTIFY_USER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Internal-Secret": internalSecret,
    },
    body: JSON.stringify(notifyPayload),
  });

  const j: any = await r.json().catch(() => ({}));



  if (!r.ok || j?.sent !== true) {
    throw new Error(
      `notifyUser failed: ${j?.message || j?.error || j?.reason || r.statusText || 'email was not sent'}`
    );
  }

  return j;
}
// async function sendInvoiceViaNotifyUser(params: {
//   tenantSchema: string;
//   parentUid: string;
//   parentFullName: string;
//   documentNumber: string | null;
//   farmName: string;
//   pdfBuffer: Buffer;
// }) {
//   const { tenantSchema, parentUid, parentFullName, documentNumber, farmName, pdfBuffer } = params;

//   const internalSecret = envOrSecret(INTERNAL_CALL_SECRET_S, "INTERNAL_CALL_SECRET");
//   if (!internalSecret) throw new Error("Missing INTERNAL_CALL_SECRET");

//   const pdfBase64 = pdfBuffer.toString("base64");

//   const notifyPayload = {
//     tenantSchema,
//     userType: "parent",
//     uid: parentUid,
//     subject: `חשבונית ${documentNumber ?? ""}`.trim(),
//     html: `
//       <div dir="rtl" style="font-family: Arial, sans-serif">
//         <p>שלום ${parentFullName},</p>
//         <p>מצורפת החשבונית עבור התשלום שבוצע.</p>
//         <p>תודה,<br/>חוות ${farmName}</p>
//       </div>
//     `.trim(),
//     attachments: [
//       {
//         filename: `invoice-${documentNumber ?? "payment"}.pdf`,
//         contentType: "application/pdf",
//         contentBase64: pdfBase64,
//       },
//     ],
//   };

//   const r = await fetch(NOTIFY_USER_URL, {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/json",
//       "X-Internal-Secret": internalSecret,
//     },
//     body: JSON.stringify(notifyPayload),
//   });

//   const j: any = await r.json().catch(() => ({}));

//   // לוג קצר שיעזור לך להבין למה לא נשלח

//   if (!r.ok) throw new Error(`notifyUser failed: ${j?.message || j?.error || r.statusText}`);
//   return j;
// }
async function loadDefaultBillingTerminal(
  sbTenant: SupabaseClient
): Promise<BillingTerminalRow> {
  const { data, error } = await sbTenant
    .from("billing_terminals")
    .select(`
      terminal_name,
      tok_terminal_name,
      mode,
      active,
      is_default,
      provider,
      secret_key_app_key,
      secret_key_api_secret
    `)
    .eq("provider", "tranzila")
    .eq("mode", "prod")
    .eq("active", true)
    .order("is_default", {
      ascending: false,
    })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(
      `billing_terminals query failed: ${error.message}`
    );
  }

  if (!data?.terminal_name) {
    throw new Error(
      "No active Tranzila terminal configured"
    );
  }

  if (
    !data.secret_key_app_key ||
    !data.secret_key_api_secret
  ) {
    throw new Error(
      "Tranzila API secret names are not configured for tenant"
    );
  }

  return data as BillingTerminalRow;
}

function safeFullName(first?: string | null, last?: string | null) {
  const s = [first, last].filter(Boolean).join(" ").trim();
  return s || "הורה";
}
function buildClientCompanyBlock(fullName: string, idNumber?: string | null) {
  const lines = [fullName];
  if (idNumber) lines.push(idNumber); // או `ת"ז: ${idNumber}` אם את רוצה שיופיע טקסט
  return lines.join("\n");
}
function monthYearFolder(yyyy_mm_dd: string) {
  const m = yyyy_mm_dd.slice(5, 7); // "04"
  const y = yyyy_mm_dd.slice(0, 4); // "2025"
  return `${m}-${y}`;               // "04-2025"
}

async function saveInvoicePdfToSupabase(params: {
  sb: SupabaseClient;
  tenantSchema: string;
  paymentId: string;
  childId: string;
  invoiceUrl: string;
  paymentDate: string;
}) {
  const { sb, tenantSchema, paymentId, childId, invoiceUrl, paymentDate } = params;

  // 1) download PDF from Tranzila
  const pdfResp = await fetch(invoiceUrl);
  if (!pdfResp.ok) throw new Error(`failed to fetch invoice pdf: HTTP ${pdfResp.status}`);

  const pdfBuffer = Buffer.from(await pdfResp.arrayBuffer());

  // 2) build path לפי חודש-שנה של תאריך תשלום
  const bucket = "payments-invoices";
  const monthYear = monthYearFolder(paymentDate);
  const path = `${tenantSchema}/invoices/${monthYear}/${paymentId}/${childId}.pdf`;
  // 3) upload to Supabase Storage
  let uploadErr: any = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await sb.storage
      .from(bucket)
      .upload(path, pdfBuffer, {
        contentType: "application/pdf",
        upsert: true,
      });

    uploadErr = res.error;

    if (!uploadErr) break;

    console.error('[invoice storage upload retry]', {
      attempt,
      message: uploadErr.message,
    });

    await new Promise(resolve => setTimeout(resolve, attempt * 800));
  }

  if (uploadErr) {
    throw new Error(`supabase storage upload failed: ${uploadErr.message}`);
  }
  return { bucket, path };
}
export const ensureTranzilaInvoiceForRiderPayment = onRequest(
  {
    invoker: 'public',
    secrets: [SUPABASE_URL_S, SUPABASE_KEY_S, TRANZILA_APP_KEY_S, TRANZILA_SECRET_S, INTERNAL_CALL_SECRET_S],

  },
  async (req, res) => {
    try {
      if (handleCors(req, res)) return;

      if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
      }

      const { tenantSchema, paymentId } = req.body as {
        tenantSchema?: string;
        paymentId?: string;
      };

      if (!await authorizeTenant(req, res, tenantSchema)) return;
      if (!tenantSchema || !paymentId) {
        res.status(400).json({
          ok: false,
          error: 'missing tenantSchema/paymentId',
        });
        return;
      }

      const sb = getSupabaseForTenant(tenantSchema);

      const { data: payment, error: payErr } = await sb
        .from('independent_rider_payments')
        .select(`
          id,
          rider_uid,
          rider_charge_id,
          payment_profile_id,
          amount,
          tranzila_invoice_url
        `)
        .eq('id', paymentId)
        .maybeSingle();

      if (payErr) throw payErr;
      if (!payment) throw new Error('rider payment not found');

      if (payment.tranzila_invoice_url) {
        res.json({
          ok: true,
          from_cache: true,
          url: payment.tranzila_invoice_url,
        });
        return;
      }

      if (!payment.rider_charge_id) {
        throw new Error('payment has no rider_charge_id - cannot create rider invoice');
      }

      const amountAgorot = Math.round(Number(payment.amount ?? 0) * 100);

      const invoice = await ensureTranzilaInvoiceForRiderPaymentInternal({
        sb,
        tenantSchema,
        riderUid: payment.rider_uid,
        chargeId: payment.rider_charge_id,
        paymentId: payment.id,
        paymentProfileId: payment.payment_profile_id ?? null,
        amountAgorot,
      });

      await sb
        .from('independent_rider_payments')
        .update({
          tranzila_invoice_url: invoice.invoiceUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', paymentId);

      res.json({
        ok: true,
        from_cache: false,
        url: invoice.invoiceUrl,
      });
    } catch (e: any) {
      console.error('[ensureTranzilaInvoiceForRiderPayment] error:', e);
      res.status(500).json({
        ok: false,
        error: e?.message ?? 'internal error',
      });
    }
  }
);
export async function ensureTranzilaInvoiceForRiderPaymentInternal(args: {
  sb: SupabaseClient;
  tenantSchema: string;
  riderUid: string;
  chargeId: string;
  paymentId: string;
  paymentProfileId?: string | null;
  amountAgorot: number;
}): Promise<{
  invoiceUrl: string;
  documentId: string | null;
  documentNumber: string | null;
  retrievalKey: string;
}> {
  const {
    sb,
    tenantSchema,
    riderUid,
    chargeId,
    paymentId,
    paymentProfileId,
    amountAgorot,
  } = args;

  const { data: rider, error: riderErr } = await sb
    .from('independent_riders')
    .select('uid, full_name, email, id_number, phone')
    .eq('uid', riderUid)
    .maybeSingle();

  if (riderErr) throw new Error(`independent_riders query failed: ${riderErr.message}`);
  if (!rider) throw new Error('rider not found');

  const { data: itemsRows, error: itemsErr } = await sb
    .from('rider_charge_details')
    .select(`
      id,
      charge_id,
      item_date,
      service_name,
      quantity,
      unit_price_agorot,
      amount_agorot,
      description,
      horse_name
    `)
    .eq('charge_id', chargeId)
    .order('item_date', { ascending: true });

  if (itemsErr) throw new Error(`rider_charge_details query failed: ${itemsErr.message}`);

  const items = (itemsRows ?? []).map((item: any) => {
    const serviceName = item.service_name || item.description || 'שירות רוכב עצמאי';
    const horsePart = item.horse_name ? ` - ${item.horse_name}` : '';
    const datePart = item.item_date ? ` - ${item.item_date}` : '';

    return {
      name: `${serviceName}${horsePart}${datePart}`.slice(0, 120),
      unit_price: Number((Number(item.unit_price_agorot ?? item.amount_agorot ?? 0) / 100).toFixed(2)),
      units_number: Number(item.quantity || 1),
      unit_type: 1,
      currency_code: 'ILS',
    };
  });

  const { data: creditsRows, error: creditsErr } = await sb
    .from('rider_credits')
    .select('amount_agorot, reason')
    .eq('related_charge_id', chargeId);

  if (creditsErr) throw new Error(`rider_credits query failed: ${creditsErr.message}`);

  for (const credit of creditsRows ?? []) {
    items.push({
      name: `זיכוי: ${credit.reason || ''}`.slice(0, 120),
      unit_price: Number((-Math.abs(Number(credit.amount_agorot ?? 0)) / 100).toFixed(2)),
      units_number: 1,
      unit_type: 1,
      currency_code: 'ILS',
    });
  }

  if (!items.length) {
    throw new Error('no rider charge items found for invoice');
  }
  const totalNis = Number(
    items.reduce((sum: number, item: any) => {
      return sum + Number(item.unit_price || 0) * Number(item.units_number || 1);
    }, 0).toFixed(2)
  );

  if (!Number.isFinite(totalNis) || totalNis <= 0) {
    throw new Error('invoice amount must be positive');
  }
  let ccLast4: string | undefined;

  if (paymentProfileId) {
    const { data: prof, error: profErr } = await sb
      .from('independent_rider_payment_profiles')
      .select('id, brand, last4')
      .eq('id', paymentProfileId)
      .maybeSingle();

    if (profErr) throw new Error(`independent_rider_payment_profiles query failed: ${profErr.message}`);
    ccLast4 = String(prof?.last4 ?? '').trim().slice(-4) || undefined;
  }

  const terminal =
    await loadDefaultBillingTerminal(sb);

  const [tenantAppKey, tenantApiSecret] =
    await Promise.all([
      accessSecret(
        terminal.secret_key_app_key!
      ),

      accessSecret(
        terminal.secret_key_api_secret!
      ),
    ]);

  const auth = buildTranzilaAuth({
    appKey: tenantAppKey,
    apiSecret: tenantApiSecret,
  });
  const documentDate = new Date().toISOString().slice(0, 10);
  const vatPercent = documentDate >= '2025-01-01' ? 18 : 17;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-tranzila-api-app-key': auth.appKey,
    'X-tranzila-api-request-time': auth.requestTime,
    'X-tranzila-api-nonce': auth.nonce,
    'X-tranzila-api-access-token': auth.accessToken,
  };

  const clientCompany = [
    rider.full_name || 'רוכב עצמאי',
    rider.id_number || null,
  ].filter(Boolean).join('\n');

  const payload: any = {
    terminal_name: terminal.terminal_name,
    document_date: documentDate,
    document_type: 'IR',
    document_language: 'heb',
    document_currency_code: 'ILS',
    action: 1,
    vat_percent: vatPercent,
    client_company: clientCompany,
    client_email: rider.email ?? undefined,
    items,
    payments: [
      {
        payment_method: 1,
        payment_date: documentDate,
        amount: totalNis,
        currency_code: 'ILS',
        cc_last_4_digits: ccLast4 || undefined,
        cc_credit_term: 1,
      },
    ],
    response_language: 'eng',
  };

  const resp = await fetch('https://billing5.tranzila.com/api/documents_db/create_document', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const rawText = await resp.text();
  let json: any = null;

  try {
    json = JSON.parse(rawText);
  } catch { }

  if (!resp.ok || !json || String(json.status_code) !== '0') {
    throw new Error(`tranzila rider create_document failed: ${json?.status_msg ?? rawText}`);
  }

  const documentId = json?.document?.id ? String(json.document.id) : null;
  const documentNumber = json?.document?.number ? String(json.document.number) : null;

  const retrievalKey =
    json?.retrieval_key ??
    json?.document?.retrieval_key ??
    json?.retrievalKey ??
    null;

  if (!retrievalKey) {
    throw new Error('missing retrieval_key from tranzila rider invoice');
  }

  const tranzilaPdfUrl = `https://my.tranzila.com/api/get_financial_document/${retrievalKey}`;

  const pdfResp = await fetch(tranzilaPdfUrl);

  if (!pdfResp.ok) {
    throw new Error(`failed to fetch rider invoice PDF: HTTP ${pdfResp.status}`);
  }

  const pdfBuffer = Buffer.from(await pdfResp.arrayBuffer());

  const bucket = 'payments-invoices';
  const monthYear = `${documentDate.slice(5, 7)}-${documentDate.slice(0, 4)}`;
  const path = `${tenantSchema}/rider-invoices/${monthYear}/${paymentId}.pdf`;

  const { error: uploadErr } = await sb.storage
    .from(bucket)
    .upload(path, pdfBuffer, {
      contentType: 'application/pdf',
      upsert: true,
    });

  if (uploadErr) {
    throw new Error(`rider invoice storage upload failed: ${uploadErr.message}`);
  }

  const { data: signedData, error: signedErr } = await sb.storage
    .from(bucket)
    .createSignedUrl(path, 60 * 60 * 24 * 7);

  if (signedErr || !signedData?.signedUrl) {
    throw new Error(
      `failed to create signed rider invoice url: ${signedErr?.message ?? 'no signedUrl'}`
    );
  }

  const invoiceUrl = signedData.signedUrl;

  try {
    await sendRiderInvoiceViaNotifyUser({
      tenantSchema,
      riderUid,
      riderFullName: rider.full_name ?? null,
      documentNumber,
      pdfBuffer,
    });
  } catch (mailErr: any) {
    console.error('[rider invoice mail] failed', mailErr?.message || mailErr);
  }

  return {
    invoiceUrl,
    documentId,
    documentNumber,
    retrievalKey: String(retrievalKey),
  };
}
async function bereshitDocuments(actor:string,id:string,cmd:Instruction,extras?:Record<string,string>){
  const tenantSchema='bereshit_farm';
  const sb=getSupabaseForTenant(tenantSchema);
  let parentFullName='הורה';
  const {review,input,created}=await processInvoice(sb,actor,id,cmd,async s=>{
    const terminal=await loadDefaultBillingTerminal(sb);
    const terminal_name=terminal.terminal_name;
    const [appKey,apiSecret]=await Promise.all([
      accessSecret(terminal.secret_key_app_key!),accessSecret(terminal.secret_key_api_secret!)]);
    const post=async(endpoint:'create_document'|'get_document'|'get_documents',body:object)=>{
      const auth=buildTranzilaAuth({appKey,apiSecret});
      const response=await fetch('https://billing5.tranzila.com/api/documents_db/'+endpoint,{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
        headers:{'Content-Type':'application/json','X-tranzila-api-app-key':auth.appKey,
          'X-tranzila-api-request-time':auth.requestTime,'X-tranzila-api-nonce':auth.nonce,
          'X-tranzila-api-access-token':auth.accessToken},body:JSON.stringify(body)});
      if(!response.ok)throw new Error('Document response unavailable');
      return response;
    };
    const parse=(d:any):Receipt=>{
      const amount=String(d?.total_charge_amount??'');
      const agorot=Math.round(Number(amount)*100);
      const valid=/^\d+(?:\.\d{1,2}0*)?$/.test(amount)&&d?.currency==='ILS'&&Number.isSafeInteger(agorot);
      return {amount:valid?agorot:-1,number:String(d?.number??''),document:String(d?.id??''),
        key:typeof d?.retrieval_key==='string'?d.retrieval_key:undefined};
    };
    const {data:parent,error}=await sb.from('parents').select('first_name,last_name,id_number,email').eq('uid',s.parent).single();
    if(error||!parent)throw new Error('Parent missing');
    parentFullName=safeFullName(parent.first_name,parent.last_name);
    let last4:string|undefined;
    if(cmd.op==='ensure' && s.method==='credit_card' && s.profile){
      const profile=await sb.from('payment_profiles').select('last4').eq('parent_uid',s.parent).eq('id',s.profile).single();
      if(profile.error)throw new Error('Profile mismatch');
      last4=String(profile.data?.last4??'').slice(-4)||undefined;
    }
    return {
      terminal:terminal_name,
      async create(part,slot){
        const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date());
        const lines=s.lines.filter(l=>l.child===part.child);
        const item=(name:string,amount:number)=>({name,unit_price:amount/100,units_number:1,unit_type:1,
          price_type:'G',currency_code:'ILS'});
        const items=lines.reduce((n,l)=>n+l.amount,0)===part.amount?
          lines.map(l=>item(part.name+' · '+(l.label||'שירות'),l.amount)):
          [item('תשלום עבור '+part.name+' לאחר התאמת יתרה וקיזוזים',part.amount)];
        const extra=extras?.[part.child];
        if(typeof extra==='string' && extra.trim())items.push(item(extra.trim(),0));
        const method=s.method==='cash'?5:s.method==='credit_card'?1:10;
        const payment={payment_method:method,payment_date:s.day,amount:part.amount/100,currency_code:'ILS',
          ...(method===1?{cc_credit_term:1,cc_last_4_digits:last4}:{}),
          ...(method===10?{other_payment_type:s.note||(s.method==='check'?'שיק':'העברה בנקאית')}:{})};
        const r:any=await (await post('create_document',{terminal_name,created_by_system:slot,document_date:date,
          document_type:'IR',document_language:'heb',document_currency_code:'ILS',action:1,vat_percent:vatPercentByDate(date),
          client_company:buildClientCompanyBlock(parentFullName,parent.id_number),client_email:parent.email?.trim()||undefined,
          items,payments:[payment],response_language:'eng'})).json();
        if(String(r.status_code)!=='0')throw new Error('Unconfirmed issuance');
        return parse(r.document);
      },
      async verify(part,command){
        if(!/^\d{4}-\d\d-\d\d$/.test(command.date??'')||!command.document||!command.number)throw new Error('Missing reference');
        const r:any=await (await post('get_documents',{terminal_names:[terminal_name],
          start_date:command.date,end_date:command.date})).json();
        const matches=r.documents?.filter((d:any)=>String(d.id)===command.document);
        if(String(r.status_code)!=='0'||matches?.length!==1)throw new Error('No unique receipt');
        const [d]=matches;
        if(d.type!=='IR'||String(d.action)!=='1'||String(d.number)!==command.number||
            String(d.created_at).slice(0,10)!==command.date||parse(d).amount!==part.amount)
          throw new Error('Document does not match');
        return parse(d);
      },
      async archive(part,receipt){
        const response=await post('get_document',{terminal_name,document_id:receipt.document});
        const pdf=Buffer.from(await response.arrayBuffer());
        if(pdf.subarray(0,5).toString()!=='%PDF-'||!pdf.includes('%%EOF'))throw new Error('Invalid PDF');
        const bucket='payments-invoices';
        const path=tenantSchema+'/invoices/'+monthYearFolder(s.day)+'/'+s.id+'/'+part.child+'-'+receipt.document+'.pdf';
        const upload=await sb.storage.from(bucket).upload(path,pdf,{contentType:'application/pdf',upsert:true});
        if(upload.error)throw new Error('PDF storage failed');
        const url=sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
        return {bucket,path,url};
      }
    };
  });
  const {data,error}=await sb.from('payment_invoices').select('id,child_id,document_number,invoice_url,invoice_storage_bucket,invoice_storage_path,amount_agorot')
    .eq('payment_id',id).eq('parent_uid',input.parent).eq('status','ready');
  if(error)throw new Error('Invoice list unavailable');
  const rows=await enrichParentInvoices(sb,data??[]);
  if(created && review.state==='complete'){
    try{
      await sendSplitInvoicesViaNotifyUser({sb,tenantSchema,parentUid:input.parent,parentFullName,
        farmName:await getFarmNameBySchema(tenantSchema),invoices:rows});
    }catch{console.warn('Bereshit invoice email pending');}
  }
  return {ok:true,from_cache:!created,review,invoices:rows.map(r=>({child_id:r.child_id,child_name:r.child_name,
    document_number:r.document_number,amount_agorot:r.amount_agorot,invoice_url:r.invoice_url}))};
}

export const ensureTranzilaInvoiceForPayment = onRequest(
  {
    invoker: "public",
    secrets: [SUPABASE_URL_S, SUPABASE_KEY_S, TRANZILA_APP_KEY_S, TRANZILA_SECRET_S, INTERNAL_CALL_SECRET_S],
  },

  async (req, res) => {


    try {
      if (handleCors(req, res)) return;
      if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }

      const {
        tenantSchema,
        paymentId,
        invoiceExtraLinesByChild,
      } = req.body as {
        tenantSchema?: string;
        paymentId?: string;
        invoiceExtraLinesByChild?: Record<string, string>;
      };
      const actor=await authorizeTenant(req,res,tenantSchema);
      if(!actor)return;
      if(actor.schema==='bereshit_farm'){
        if(req.body.inspectIds){
          const inputs=await invoiceInputs(getSupabaseForTenant(actor.schema),actor.uid,req.body.inspectIds);
          res.json({ok:true,reviews:inputs.map(reviewInvoice)});
          return;
        }
        const cmd:Instruction=req.body.command??{op:'open'};
        if(!paymentId || (cmd.op!=='open' && (!cmd.version || cmd.confirmed!==true))){
          res.status(400).json({ok:false});return;
        }
        res.json(await bereshitDocuments(actor.uid,paymentId,cmd));
        return;
      }
      if (!tenantSchema || !paymentId) {
        res.status(400).json({ ok: false, error: "missing tenantSchema/paymentId" });
        return;
      }

      const out = await ensureTranzilaInvoiceForPaymentInternal({
        tenantSchema,
        paymentId,
        extraLinesByChild: invoiceExtraLinesByChild,
      });
      res.json(out);
    } catch (e: any) {
      if(req.body?.tenantSchema==='bereshit_farm'){
        res.status(409).json({ok:false,error:'יש לרענן את מצב המסמכים לפני פעולה נוספת'});return;
      }
      console.error("[ensureTranzilaInvoiceForPayment] error full:", {
        message: e?.message,
        stack: e?.stack,
      });

      res.status(500).json({
        ok: false,
        error: e?.message ?? "internal error",
      });
    }
  }
);



export async function ensureTranzilaInvoiceForPaymentInternal(args: {
  actor?:string;
  tenantSchema: string;
  paymentId: string;
  extraLinesByChild?: Record<string, string>;
  paymentMethod?: 'credit_card' | 'cash' | 'bank_transfer' | 'check';
  paymentMeta?: {
    bank?: string | null;
    bank_branch?: string | null;
    bank_account?: string | null;
    cheque_number?: string | null;
    reference?: string | null;
  };
})

  : Promise<{
    ok: boolean;
    from_cache: boolean;
    invoices: any[];
  }> {

  const { tenantSchema, paymentId } = args;
  if(tenantSchema==='bereshit_farm'){
    if(!args.actor)throw new Error('Missing invoice actor');
    const out=await bereshitDocuments(args.actor,paymentId,{op:'ensure'},args.extraLinesByChild);
    if(out.review.state!=='complete')throw new Error('נדרש טיפול במסמכים במסך התשלומים');
    return out;
  }
  const paymentMethod = args.paymentMethod ?? 'credit_card';
  const paymentMeta = args.paymentMeta ?? {};
  const extraLinesByChild = args.extraLinesByChild ?? {};
  const sb = getSupabaseForTenant(tenantSchema);
  const rid = crypto.randomBytes(6).toString("hex");

  // ===== 1) Load payment =====
  const { data: pay, error: pErr } = await sb
    .from("payments")
    .select("id, amount, date, parent_uid, charge_id, invoice_status, payment_profile_id").eq("id", paymentId)
    .maybeSingle();

  if (pErr) throw new Error(`payments select failed: ${pErr.message}`);
  if (!pay) throw new Error("payment not found");

  const payment = pay as PaymentRow;
  // ===== 2) Load parent (מוקדם כדי שיהיה גם ב-from_cache) =====
  let parentFullName = "הורה";
  let parentIdNumber: string | null = null;
  let parentEmail: string | null = null;

  if (payment.parent_uid) {
    const { data: parent, error: parentErr } = await sb
      .from("parents")
      .select("uid, first_name, last_name, id_number, email")
      .eq("uid", payment.parent_uid)
      .maybeSingle();
    if (parentErr) throw new Error(`parents query failed: ${parentErr.message}`);

    const pr = parent as ParentRow | null;
    parentFullName = safeFullName(pr?.first_name, pr?.last_name);
    parentIdNumber = pr?.id_number ?? null;

    parentEmail = pr?.email?.trim() || null;
  }

  // Cache hit
  // Cache hit - חשבוניות שכבר הופקו לפי ילדים
  const { data: existingInvoices, error: existingInvErr } = await sb
    .from("payment_invoices")
    .select("*")
    .eq("payment_id", paymentId)
    .order("created_at", { ascending: true });

  if (existingInvErr) {
    throw new Error(`payment_invoices cache query failed: ${existingInvErr.message}`);
  }

  if (existingInvoices?.length) {
    return {
      ok: true,
      from_cache: true,
      invoices: await enrichParentInvoices(sb, existingInvoices),
    };

  }
  // מניעת כפילויות
  if ((payment as any).invoice_status === "generating") {
    throw new Error("invoice is generating, try again in a moment");
  }

  const { data: lockRow, error: lockErr } = await sb
    .from("payments")
    .update({ invoice_status: "generating", invoice_updated_at: new Date().toISOString() })
    .eq("id", paymentId)
    .select("id")
    .maybeSingle();

  if (lockErr) throw new Error(`lock update failed: ${lockErr.message}`);
  if (!lockRow) {
    const { data: existingInvoicesAfterLock, error: existingAfterLockErr } = await sb
      .from("payment_invoices")
      .select("*")
      .eq("payment_id", paymentId)
      .order("created_at", { ascending: true });

    if (existingAfterLockErr) {
      throw new Error(`payment_invoices after lock query failed: ${existingAfterLockErr.message}`);
    }

    if (existingInvoicesAfterLock?.length) {
      return {
        ok: true,
        from_cache: true,
        invoices: await enrichParentInvoices(sb, existingInvoicesAfterLock),
      };
    }

    throw new Error("invoice request already in progress");
  }
  if (!payment.charge_id) {
    await sb.from("payments").update({
      invoice_status: "failed",
      invoice_updated_at: new Date().toISOString(),
    }).eq("id", paymentId);
    throw new Error("payment has no charge_id - cannot build invoice details");
  }

  // ===== payment_profile -> last4 =====
  let ccLast4: string | undefined;
  if (payment.payment_profile_id) {
    const { data: prof, error: profErr } = await sb
      .from("payment_profiles")
      .select("id, brand, last4")
      .eq("id", payment.payment_profile_id)
      .maybeSingle();
    if (profErr) throw new Error(`payment_profiles query failed: ${profErr.message}`);
    ccLast4 = (prof?.last4 ?? "").trim().slice(-4) || undefined;
  }

  // ===== 3) lesson items =====
  const { data: lbiRows, error: lbiErr } = await sb
    .from("lesson_billing_items")
    .select("occur_date, child_id, unit_price_agorot, quantity, amount_agorot")
    .eq("charge_id", payment.charge_id)
    .order("occur_date", { ascending: true });

  if (lbiErr) throw new Error(`lesson_billing_items query failed: ${lbiErr.message}`);
  const lessons = (lbiRows ?? []) as LessonBillingItemRow[];

  if (!lessons.length) {
    await sb.from("payments").update({
      invoice_status: "failed",
      invoice_updated_at: new Date().toISOString(),
    }).eq("id", paymentId);
    throw new Error("no lesson_billing_items found for this charge_id");
  }

  // children names
  const childIds = Array.from(new Set(lessons.map((r) => r.child_id).filter(Boolean)));
  const childNameById = new Map<string, string>();

  if (childIds.length) {
    const { data: childRows, error: chErr } = await sb
      .from("children")
      .select("child_uuid, first_name, last_name, gov_id")
      .in("child_uuid", childIds);

    if (chErr) throw new Error(`children query failed: ${chErr.message}`);

    for (const c of childRows ?? []) {
      const full = [c.first_name, c.last_name].filter(Boolean).join(" ").trim();
      const govId = (c.gov_id ?? "").trim();
      const label = govId ? `${full} (${govId})` : full;
      childNameById.set(c.child_uuid, label || "ילד/ה");
    }
  }

  // credits
  // credits
  const { data: creditRows, error: cErr } = await sb
    .from("parent_credits")
    .select("id, amount_agorot, reason, related_charge_id, created_at, child_id")
    .eq("related_charge_id", payment.charge_id);

  if (cErr) throw new Error(`parent_credits query failed: ${cErr.message}`);
  const credits = (creditRows ?? []) as ParentCreditRow[];

  // charge_items - תשלומים נוספים לפי ילד
  const { data: chargeItemRows, error: ciErr } = await sb
    .from("charge_items")
    .select("id, description, amount_agorot, quantity, unit_price_agorot, item_date, child_id, item_type")
    .eq("charge_id", payment.charge_id);

  if (ciErr) throw new Error(`charge_items query failed: ${ciErr.message}`);
  const chargeItems = (chargeItemRows ?? []) as ChargeItemRow[];

  const itemsByChild = new Map<string, any[]>();

  function addItemToChild(childId: string | null | undefined, item: any) {
    if (!childId) return;
    if (!itemsByChild.has(childId)) itemsByChild.set(childId, []);
    itemsByChild.get(childId)!.push(item);
  }

  for (const r of lessons) {
    const lineILS = Number((Number(r.amount_agorot) / 100).toFixed(2));
    const childName = childNameById.get(r.child_id) ?? "ילד/ה";

    addItemToChild(r.child_id, {
      name: `שיעור - ${childName} - ${r.occur_date}`,
      unit_price: lineILS,
      units_number: 1,
      unit_type: 1,
      currency_code: "ILS",
    });
  }

  for (const ci of chargeItems) {
    const lineILS = Number((Number(ci.amount_agorot) / 100).toFixed(2));

    addItemToChild(ci.child_id, {
      name: ci.description,
      unit_price: lineILS,
      units_number: Number(ci.quantity || 1),
      unit_type: 1,
      currency_code: "ILS",
    });
  }

  for (const c of credits) {
    const lineILS = Number((-Math.abs(Number(c.amount_agorot)) / 100).toFixed(2));

    addItemToChild(c.child_id, {
      name: `זיכוי: ${c.reason}`,
      unit_price: lineILS,
      units_number: 1,
      unit_type: 1,
      currency_code: "ILS",
    });
  }

  if (!itemsByChild.size) {
    await sb.from("payments").update({
      invoice_status: "failed",
      invoice_updated_at: new Date().toISOString(),
    }).eq("id", paymentId);

    throw new Error("no invoice items grouped by child");
  }
  // ===== 4) Tenant Tranzila configuration =====
  const terminal =
    await loadDefaultBillingTerminal(sb);

  const [tenantAppKey, tenantApiSecret] =
    await Promise.all([
      accessSecret(
        terminal.secret_key_app_key!
      ),

      accessSecret(
        terminal.secret_key_api_secret!
      ),
    ]);



  // ===== 5) Tranzila create_document =====
  const auth = buildTranzilaAuth({
    appKey: tenantAppKey,
    apiSecret: tenantApiSecret,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-tranzila-api-app-key": auth.appKey,
    "X-tranzila-api-request-time": auth.requestTime,
    "X-tranzila-api-nonce": auth.nonce,
    "X-tranzila-api-access-token": auth.accessToken,
  };

  const documentDate = new Date().toISOString().slice(0, 10);
  const paymentDate = payment.date ?? documentDate;
  const vatPercent = vatPercentByDate(documentDate);
  const createdInvoices: any[] = [];

  for (const [childId, childItems] of itemsByChild.entries()) {
    const extraText = String(extraLinesByChild[childId] ?? '').trim();

    if (extraText) {
      childItems.push({
        name: extraText,
        unit_price: 0,
        units_number: 1,
        unit_type: 1,
        currency_code: "ILS",
      });
    }
    const childNetILS = Number(
      childItems.reduce((sum, item) => {
        return sum + Number(item.unit_price || 0) * Number(item.units_number || 1);
      }, 0).toFixed(2)
    );

    const childNetAgorot = Math.round(childNetILS * 100);

    if (!Number.isFinite(childNetILS) || childNetILS <= 0) {
      console.warn("[invoice split] skipping child because net amount is not positive", {
        childId,
        childNetILS,
      });
      continue;
    }
    const paymentPayload: any = {
      payment_method:
        paymentMethod === 'cash'
          ? 5
          : paymentMethod === 'credit_card'
            ? 1
            : 10,

      payment_date: paymentDate,
      amount: childNetILS,
      currency_code: "ILS",
    };

    if (paymentMethod === 'credit_card') {
      paymentPayload.cc_last_4_digits = ccLast4 || undefined;
      paymentPayload.cc_credit_term = 1;
    }

    if (paymentMethod === 'bank_transfer') {
      paymentPayload.other_payment_type =
        `העברה בנקאית - אסמכתא ${paymentMeta.reference || ''}`.trim();
    }

    if (paymentMethod === 'check') {
      paymentPayload.other_payment_type =
        `שיק מספר ${paymentMeta.cheque_number || ''}`.trim();
    }
    const payload: any = {
      terminal_name: terminal.terminal_name,
      document_date: documentDate,
      document_type: "IR",
      document_language: "heb",
      document_currency_code: "ILS",
      action: 1,
      vat_percent: vatPercent,
      client_company: buildClientCompanyBlock(parentFullName, parentIdNumber),
      client_email: parentEmail ?? undefined,
      items: childItems,
      payments: [paymentPayload],
      response_language: "eng",
    };

    const resp = await fetch("https://billing5.tranzila.com/api/documents_db/create_document", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const rawText = await resp.text();
    let json: any = null;
    try { json = JSON.parse(rawText); } catch { }

    if (!resp.ok || !json || String(json.status_code) !== "0") {
      await sb.from("payments").update({
        invoice_status: "failed",
        invoice_updated_at: new Date().toISOString(),
      }).eq("id", paymentId);
      console.error('[Tranzila create_document failed]', {
        childId,
        status: resp.status,
        rawText,
        json,
        paymentPayload,
      });
      throw new Error(`tranzila create_document failed for child ${childId}: ${json?.status_msg ?? rawText}`);
    }

    const documentId = json?.document?.id ?? null;
    const documentNumber = json?.document?.number ?? null;

    const retrievalKey =
      json?.retrieval_key ??
      json?.document?.retrieval_key ??
      json?.retrievalKey ??
      null;

    if (!retrievalKey) throw new Error(`missing retrieval_key from tranzila for child ${childId}`);

    const tranzilaPdfUrl = `https://my.tranzila.com/api/get_financial_document/${retrievalKey}`;

    const stored = await saveInvoicePdfToSupabase({
      sb,
      tenantSchema,
      paymentId,
      childId,
      invoiceUrl: tranzilaPdfUrl,
      paymentDate,
    });

    const { data: pub } = sb.storage.from(stored.bucket).getPublicUrl(stored.path);
    const publicInvoiceUrl = (pub as any).publicUrl + "?v=" + Date.now();

    const { data: insertedInvoice, error: invInsertErr } = await sb
      .from("payment_invoices")
      .insert({
        payment_id: paymentId,
        charge_id: payment.charge_id,
        parent_uid: payment.parent_uid,
        child_id: childId,
        document_id: documentId ? String(documentId) : null,
        document_number: documentNumber ? String(documentNumber) : null,
        retrieval_key: String(retrievalKey),
        tranzila_pdf_url: tranzilaPdfUrl,
        invoice_url: publicInvoiceUrl,
        invoice_storage_bucket: stored.bucket,
        invoice_storage_path: stored.path,
        amount_agorot: childNetAgorot,
        status: "ready",
      })
      .select("*")
      .single();

    if (invInsertErr) {
      throw new Error(`payment_invoices insert failed: ${invInsertErr.message}`);
    }

    createdInvoices.push(insertedInvoice);
  }

  if (!createdInvoices.length) {
    await sb.from("payments").update({
      invoice_status: "failed",
      invoice_updated_at: new Date().toISOString(),
    }).eq("id", paymentId);

    throw new Error("no invoices were created");
  }

  await sb
    .from("payments")
    .update({
      invoice_status: "ready",
      invoice_updated_at: new Date().toISOString(),
    })
    .eq("id", paymentId);
  try {
    if (payment.parent_uid) {
      const farmName = await getFarmNameBySchema(tenantSchema);

      await sendSplitInvoicesViaNotifyUser({
        sb,
        tenantSchema,
        parentUid: payment.parent_uid,
        parentFullName,
        farmName,
        invoices: await enrichParentInvoices(sb, createdInvoices),
      });
    }
  } catch (err: any) {
    console.error(`[ensureInvoiceInternal][${rid}] split invoices mail failed`, err?.message || err);
  }
  return {
    ok: true,
    from_cache: false,
    invoices: await enrichParentInvoices(sb, createdInvoices),
  };

} async function sendRiderInvoiceViaNotifyUser(args: {
  tenantSchema: string;
  riderUid: string;
  riderFullName: string | null;
  documentNumber: string | null;
  pdfBuffer: Buffer;
}) {
  const internalSecret = envOrSecret(INTERNAL_CALL_SECRET_S, 'INTERNAL_CALL_SECRET');
  if (!internalSecret) throw new Error('Missing INTERNAL_CALL_SECRET');

  const riderName = args.riderFullName || 'רוכב/ת';

  const payload = {
    tenantSchema: args.tenantSchema,
    userType: 'independent',
    uid: args.riderUid,
    forceEmail: true,
    subject: `חשבונית ${args.documentNumber ?? ''}`.trim(),
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif">
        <p>שלום ${riderName},</p>
        <p>מצורפת החשבונית עבור התשלום שבוצע.</p>
        <p>תודה,<br/>Smart Farm</p>
      </div>
    `.trim(),
    attachments: [
      {
        filename: `invoice-${args.documentNumber ?? 'payment'}.pdf`,
        contentType: 'application/pdf',
        contentBase64: args.pdfBuffer.toString('base64'),
      },
    ],
  };

  const r = await fetch(NOTIFY_USER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Internal-Secret': internalSecret,
    },
    body: JSON.stringify(payload),
  });

  const json: any = await r.json().catch(() => ({}));

  if (!r.ok) {
    throw new Error(`notifyUser failed: ${json?.message || json?.error || r.statusText}`);
  }

  return json;
}
async function enrichParentInvoices(sb: SupabaseClient, invoices: any[]) {
  const childIds = [...new Set(invoices.map(i => i.child_id).filter(Boolean))];

  const childNameById = new Map<string, string>();

  if (childIds.length) {
    const { data: children, error } = await sb
      .from('children')
      .select('child_uuid, first_name, last_name')
      .in('child_uuid', childIds);

    if (error) throw error;

    for (const c of children ?? []) {
      childNameById.set(
        c.child_uuid,
        [c.first_name, c.last_name].filter(Boolean).join(' ') || 'ילד/ה'
      );
    }
  }

  return Promise.all(
    invoices.map(async inv => {
      let invoice_url = inv.invoice_url;

      if (inv.invoice_storage_bucket && inv.invoice_storage_path) {
        const { data, error } = await sb.storage
          .from(inv.invoice_storage_bucket)
          .createSignedUrl(inv.invoice_storage_path, 60 * 60 * 24 * 7);

        if (!error && data?.signedUrl) {
          invoice_url = data.signedUrl;
        }
      }

      return {
        ...inv,
        invoice_url,
        child_name: childNameById.get(inv.child_id) ?? 'ילד/ה',
      };
    })
  );
}
export async function resendExistingParentInvoicesInternal(params: {
  tenantSchema: string;
  paymentId: string;
  dryRun?: boolean;
}) {
  const { tenantSchema, paymentId, dryRun = true } = params;

  const sb = getSupabaseForTenant(tenantSchema);

  const { data: payment, error: paymentErr } = await sb
    .from("payments")
    .select("id, parent_uid, amount, date, payment_method, invoice_status")
    .eq("id", paymentId)
    .maybeSingle();
  if (paymentErr) {
    throw new Error(`payment lookup failed: ${paymentErr.message}`);
  }

  if (!payment) {
    throw new Error(`payment not found: ${paymentId}`);
  }

  if (!payment.parent_uid) {
    throw new Error(`payment has no parent_uid: ${paymentId}`);
  }

  // if (payment.payment_method !== "credit_card") {
  //   throw new Error(
  //     `payment ${paymentId} is not credit_card (${payment.payment_method})`
  //   );
  // }

  const { data: existingInvoices, error: invoicesErr } = await sb
    .from("payment_invoices")
    .select("*")
    .eq("payment_id", paymentId);

  if (invoicesErr) {
    throw new Error(
      `payment_invoices lookup failed: ${invoicesErr.message}`
    );
  }

  if (!existingInvoices?.length) {
    throw new Error(`no existing invoices found for payment ${paymentId}`);
  }

  const { data: parent, error: parentErr } = await sb
    .from("parents")
    .select("uid, first_name, last_name, email")
    .eq("uid", payment.parent_uid)
    .maybeSingle();

  if (parentErr) {
    throw new Error(`parent lookup failed: ${parentErr.message}`);
  }

  if (!parent) {
    throw new Error(`parent not found: ${payment.parent_uid}`);
  }

  const parentFullName =
    `${parent.first_name || ""} ${parent.last_name || ""}`.trim();

  if (!parent.email?.trim()) {
    throw new Error(`parent has no email: ${payment.parent_uid}`);
  }

  const enrichedInvoices = await enrichParentInvoices(
    sb,
    existingInvoices
  );

  // בדיקה בלבד
  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      paymentId,
      parentUid: payment.parent_uid,
      parentName: parentFullName,
      email: parent.email,
      amount: payment.amount,
      date: payment.date,
      invoicesCount: enrichedInvoices.length,
    };
  }

  // שליחת החשבוניות הקיימות בלבד
  const farmName = await getFarmNameBySchema(tenantSchema);

  await sendSplitInvoicesViaNotifyUser({
    sb,
    tenantSchema,
    parentUid: payment.parent_uid,
    parentFullName,
    farmName,
    invoices: enrichedInvoices,
  });

  return {
    ok: true,
    dryRun: false,
    sent: true,
    paymentId,
    parentUid: payment.parent_uid,
    parentName: parentFullName,
    email: parent.email,
    invoicesCount: enrichedInvoices.length,
  };
}
export const resendParentInvoiceEmails = onRequest(
  {
    region: "us-central1",
    timeoutSeconds: 540,
    memory: "512MiB",

    secrets: [
      SUPABASE_URL_S,
      SUPABASE_KEY_S,
      INTERNAL_CALL_SECRET_S,
    ],
  },
  async (req, res) => {
    try {
      if (req.method !== "POST") {
        res.status(405).json({
          ok: false,
          error: "Method not allowed",
        });
        return;
      }

      const tenantSchema = String(
        req.body?.tenantSchema || ""
      ).trim();

      if (!await authorizeTenant(req, res, req.body?.tenantSchema)) return;
      const dryRun = req.body?.dryRun !== false;

      if (!tenantSchema) {
        res.status(400).json({
          ok: false,
          error: "tenantSchema is required",
        });
        return;
      }

      /*
       * רשימה סגורה של תשלומי האשראי שאושרו לשליחה מחדש.
       * תשלום המזומן של רות וליס אינו נמצא כאן.
       */const paymentIds = [
        ''
      ];


      const results: any[] = [];

      // בכוונה אחד-אחד ולא Promise.all,
      // כדי לא להפציץ את Storage/notifyUser.
      for (const paymentId of paymentIds) {
        try {
          const result =
            await resendExistingParentInvoicesInternal({
              tenantSchema,
              paymentId,
              dryRun,
            });

          results.push({
            status: dryRun ? "would_send" : "sent",
            ...result,
          });
        } catch (err: any) {
          console.error(
            "[resendParentInvoiceEmails] failed",
            paymentId,
            err?.message || err
          );

          results.push({
            paymentId,
            status: "failed",
            error: err?.message || String(err),
          });
        }
      }

      const sent = results.filter(
        (r) => r.status === "sent"
      ).length;

      const wouldSend = results.filter(
        (r) => r.status === "would_send"
      ).length;

      const failed = results.filter(
        (r) => r.status === "failed"
      ).length;

      res.status(200).json({
        ok: failed === 0,
        dryRun,
        total: paymentIds.length,
        sent,
        wouldSend,
        failed,
        results,
      });
    } catch (err: any) {
      console.error(
        "[resendParentInvoiceEmails] fatal",
        err
      );

      res.status(500).json({
        ok: false,
        error: err?.message || String(err),
      });
    }
  }
);
