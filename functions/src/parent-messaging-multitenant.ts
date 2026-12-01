import { createHash } from 'node:crypto';
import * as admin from 'firebase-admin';
import { getFirestore, FieldPath, type DocumentReference} from 'firebase-admin/firestore';
import { defineString } from 'firebase-functions/params';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { createClient } from '@supabase/supabase-js';
import {
  sendEmailCore, SUPABASE_URL_S, SUPABASE_KEY_S,
  GMAIL_REFRESH_TOKEN_S, GMAIL_CLIENT_ID_S, GMAIL_CLIENT_SECRET_S, GMAIL_SENDER_EMAIL_S,
} from './gmail/email-core';
import { audience, options, parseRules, type Recipient } from './parent-messaging-audience-multitenant';

if (!admin.apps.length) admin.initializeApp();
const firestore = getFirestore();
const tenants = firestore.collection('parentMessagingTenants');
const intakeColumn = defineString('PARENT_MESSAGING_SIGNED_INTAKE_COLUMN', { default: '' });
const region = 'us-central1';
const databaseSecrets = [SUPABASE_URL_S, SUPABASE_KEY_S];
const mailSecrets = [
  GMAIL_REFRESH_TOKEN_S, GMAIL_CLIENT_ID_S, GMAIL_CLIENT_SECRET_S, GMAIL_SENDER_EMAIL_S,
];

type Snapshot = {
  schema: string; senderUid: string; senderName: string; subject: string; body: string;
  recipients: Recipient[]; expiresAt: Date;
};
type Job = Omit<Snapshot, 'expiresAt'> & { tenantId: string; createdAt: string; recipientCount: number; phase: 'pending' | 'published' | 'failed' };

function database() {
  return createClient(SUPABASE_URL_S.value(), SUPABASE_KEY_S.value(), {
    auth: { persistSession: false },
  });
}

function tenantKey(tenantId: string): string {
  return createHash('sha256').update(tenantId).digest('hex');
}

async function farmSchema(db: ReturnType<typeof database>, tenantId: string): Promise<string> {
  const { data, error } = await db.schema('public').from('farms')
    .select('schema_name').eq('id', tenantId).maybeSingle();
  if (error) throw error;
  const schema = data?.schema_name;
  if (typeof schema !== 'string' || !/^[a-z][a-z0-9_]{0,62}$/.test(schema) ||
      schema === 'public' || schema.startsWith('pg_') || schema === 'information_schema') {
    throw new HttpsError('failed-precondition', 'סכמת החווה אינה מוגדרת.');
  }
  return schema;
}

async function requireSecretary(
  db: ReturnType<typeof database>, uid: string | undefined, requestedTenant: unknown,
): Promise<string> {
  if (!uid) throw new HttpsError('unauthenticated', 'יש להתחבר מחדש.');
  if (typeof requestedTenant !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(requestedTenant)) {
    throw new HttpsError('invalid-argument', 'יש לבחור חווה פעילה.');
  }
  const { data, error } = await db.schema('public').from('tenant_users').select('tenant_id')
    .eq('uid', uid).eq('tenant_id', requestedTenant).eq('is_active', true)
    .eq('role_in_tenant', 'secretary').limit(1);
  if (error) throw error;
  if (!data?.length) throw new HttpsError('permission-denied', 'אין לך הרשאת מזכירות בחווה הזאת.');
  return String(data[0].tenant_id);
}

function requiredText(value: unknown, limit: number) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > limit) {
    throw new HttpsError('invalid-argument', 'יש לבדוק את אורך הנושא וההודעה.');
  }
  return value.trim();
}

function messageId(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9]{20}$/.test(value)) {
    throw new HttpsError('invalid-argument', 'מזהה הודעה לא תקין.');
  }
  return value;
}

function historyItem(id: string, job: Job) {
  return {
    id, subject: job.subject, senderName: job.senderName,
    createdAt: job.createdAt, recipientCount: job.recipients.length,
  };
}

export const parentMessaging = onCall(
  { region, secrets: databaseSecrets, timeoutSeconds: 120 },
  async request => {
    try {
      const data = request.data ?? {};
      const auth = request.auth;
      if (!auth) throw new HttpsError('unauthenticated', 'יש להתחבר מחדש.');
      const db = database();
      const tenantId = await requireSecretary(db, auth.uid, data.tenantId);
      const tenant = tenants.doc(tenantKey(tenantId));
      const previews = tenant.collection('previews');
      const jobs = tenant.collection('jobs');
      const tokenName = auth.token.name;
      const sender = {
        uid: auth.uid,
        name: typeof tokenName === 'string' && tokenName.trim()
          ? tokenName.trim().slice(0, 200)
          : auth.token.email ?? auth.uid,
      };
      switch (data.action) {
        case 'options':
          return await options(db.schema(await farmSchema(db, tenantId)));
        case 'preview': {
          const subject = requiredText(data.subject, 200);
          if (/[\r\n]/.test(subject)) throw new HttpsError('invalid-argument', 'הנושא חייב להיות בשורה אחת.');
          const body = requiredText(data.body, 20000);
          const schema = await farmSchema(db, tenantId);
          const recipients = await audience(db.schema(schema), parseRules(data.rules), intakeColumn.value());
          if (Buffer.byteLength(JSON.stringify({ subject, body, recipients }), 'utf8') > 750_000) {
            throw new HttpsError('resource-exhausted', 'הקבוצה גדולה מדי לשליחה אחת.');
          }
          const ref = previews.doc();
          await ref.create({
            schema, senderUid: sender.uid, senderName: sender.name, subject, body, recipients,
            expiresAt: new Date(Date.now() + 30 * 60_000),
          } satisfies Snapshot);
          return { id: ref.id, recipients };
        }
        case 'retryUnverified': {
  const jobRef = jobs.doc(messageId(data.id));
  const job = await jobRef.get();

  if (!job.exists) {
    throw new HttpsError('not-found', 'ההודעה לא נמצאה.');
  }
  if (job.get('phase') !== 'published') {
    throw new HttpsError('failed-precondition', 'ההודעה עדיין לא פורסמה.');
  }

  const candidates = await jobRef.collection('deliveries')
    .where('status', '==', 'unknown')
    .get();

  // נותנים לניסיון פעיל זמן להסתיים לפני החזרתו לתור.
  const cutoff = Date.now() - 5 * 60_000;
  let queued = 0;

  for (let offset = 0; offset < candidates.docs.length; offset += 400) {
    const chunk = candidates.docs.slice(offset, offset + 400);

    queued += await firestore.runTransaction(async transaction => {
      const current = await transaction.getAll(...chunk.map(doc => doc.ref));
      let count = 0;
      for (const doc of current) {
        if (
          doc.get('status') !== 'unknown' ||
          !doc.updateTime ||
          doc.updateTime.toMillis() > cutoff
        ) continue;

        transaction.update(doc.ref, { status: 'pending' });
        count++;
      }
      return count;
    });
  }

  return { queued };
}
        case 'send': {
          const id = messageId(data.previewId);
          const schema = await farmSchema(db, tenantId);
          const jobRef = jobs.doc(id);
          const previewRef = previews.doc(id);
          await firestore.runTransaction(async transaction => {
            const saved = await transaction.get(jobRef);
            if (saved.exists) {
              if (saved.get('senderUid') !== sender.uid) {
                throw new HttpsError('permission-denied', 'אין הרשאה לשליחה הזו.');
              }
              return;
            }
            const preview = await transaction.get(previewRef);
            if (!preview.exists || preview.get('senderUid') !== sender.uid || preview.get('schema') !== schema ||
                preview.get('expiresAt').toMillis() <= Date.now()) {
              throw new HttpsError('failed-precondition', 'יש ליצור תצוגה מקדימה חדשה.');
            }
            const value = preview.data() as Omit<Snapshot, 'expiresAt'>;
            if (!value.recipients.length) {
              throw new HttpsError('failed-precondition', 'לא נמצאו נמענים לשליחה.');
            }
            transaction.create(jobRef, {
              tenantId, schema, senderUid: sender.uid, senderName: sender.name, subject: value.subject,
              body: value.body, recipients: value.recipients,
              phase: 'pending', recipientCount: value.recipients.length, createdAt: new Date().toISOString(),
            } satisfies Job);
            transaction.delete(previewRef);
          });
          return { id };
        }
        case 'history': {
          // Document IDs are random, so sort by creation time and use the ID to break ties.
          let query = jobs.orderBy('createdAt', 'desc').orderBy(FieldPath.documentId(), 'desc');
          if (data.cursor != null) {
            const cursor = await jobs.doc(messageId(data.cursor)).get();
            if (!cursor.exists) throw new HttpsError('invalid-argument', 'סמן עמוד לא תקין.');
            query = query.startAfter(cursor);
          }
          const results = await query.select('subject', 'senderName', 'createdAt', 'recipientCount').limit(26).get();
          const page = results.docs.slice(0, 25);
          return {
            items: page.map(doc => ({
              id: doc.id, subject: doc.get('subject'), senderName: doc.get('senderName'),
              createdAt: doc.get('createdAt'), recipientCount: doc.get('recipientCount'),
            })),
            nextCursor: results.size > 25 ? page[page.length - 1].id : null,
          };
        }
        case 'detail': {
          const doc = await jobs.doc(messageId(data.id)).get();
          if (!doc.exists) throw new HttpsError('not-found', 'ההודעה לא נמצאה.');
          const job = doc.data() as Job;
          const deliveries = await doc.ref.collection('deliveries').get();
          const states = new Map(deliveries.docs.map(item => [item.get('uid'), item.get('status')]));
          return {
            ...historyItem(doc.id, job), body: job.body,
            recipients: job.recipients.map(recipient => ({
              ...recipient,
              emailStatus: recipient.emails.length
                ? states.get(recipient.uid) ?? (job.phase === 'failed' ? 'skipped' : 'pending')
                : 'missing_email',
              inAppStatus: job.phase === 'published' ? 'published' : job.phase,
            })),
          };
        }
        default: throw new HttpsError('invalid-argument', 'פעולה לא מוכרת.');
      }
    } catch (error) {
      if (error instanceof HttpsError) throw error;
      console.error('parentMessaging error', error);
      throw new HttpsError('internal', 'הפעולה נכשלה. אפשר לנסות שוב.');
    }
  },
);

function htmlBody(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const formatted = escaped
    .replace(/\*\*([^*\r\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\r\n|\r|\n/g, '<br>');

  return `<div dir="rtl">${formatted}</div>`;
}

export const publishParentMessage = onDocumentCreated(
  { region, document: 'parentMessagingTenants/{tenantKey}/jobs/{jobId}', secrets: databaseSecrets, retry: true },
  async event => {
    const ref = event.data?.ref;
    if (!ref) return;
    const job = (await ref.get()).data() as Job | undefined;
    if (!job || tenantKey(job.tenantId) !== event.params.tenantKey || job.phase === 'failed') return;
    if (job.phase !== 'published') {
      const db = database();
      const schema = await farmSchema(db, job.tenantId);
      if (schema !== job.schema) {
        await ref.update({ phase: 'failed' });
        return;
      }
      const { error } = await db.schema(schema).rpc('publish_parent_message', {
        p_job_id: ref.id, p_subject: job.subject, p_body: htmlBody(job.body),
        p_parent_uids: job.recipients.map(recipient => recipient.uid),
      });
      if (error) {
        // SQL raises this before writing anything when an approved recipient was removed.
        if (error.code === 'P0001' && error.message === 'recipient_missing') {
          await ref.update({ phase: 'failed' });
          return;
        }
        throw new Error(error.message);
      }
      await ref.update({ phase: 'published' });
    }

    const writer = firestore.bulkWriter();
    const tasks = job.recipients.filter(recipient => recipient.emails.length).map(recipient => {
      const key = createHash('sha256').update(recipient.uid).digest('hex');
      return writer.create(ref.collection('deliveries').doc(key), {
        uid: recipient.uid, emails: recipient.emails, status: 'pending',
      }).catch(error => {
        if (error.code !== 6) throw error;
      });
    });
    await Promise.all([writer.close(), ...tasks]);
  },
);

const deliveryOptions = {
  region,
  document: 'parentMessagingTenants/{tenantKey}/jobs/{jobId}/deliveries/{deliveryId}',
  secrets: [...databaseSecrets, ...mailSecrets],
  retry: true,
  memory: '512MiB' as const,
  concurrency: 1,
  maxInstances: 2,
};

async function deliverParentEmail(
  ref: DocumentReference,
  expectedTenantKey: string,
): Promise<void> {
  const jobRef = ref.parent.parent;
  if (!jobRef) return;

  const jobSnapshot = await jobRef.get();
  const tenantId = jobSnapshot.get('tenantId');
  if (typeof tenantId !== 'string' || tenantKey(tenantId) !== expectedTenantKey) return;

  const schema = await farmSchema(database(), tenantId);
  const claimed = await firestore.runTransaction(async transaction => {
    const [delivery, job] = await Promise.all([
      transaction.get(ref),
      transaction.get(jobRef),
    ]);

    if (delivery.get('status') !== 'pending' || job.get('phase') !== 'published') {
      return null;
    }

    if (schema !== job.get('schema')) {
      transaction.update(ref, { status: 'skipped' });
      return null;
    }

    transaction.update(ref, { status: 'unknown' });
    return {
      emails: delivery.get('emails') as string[],
      subject: job.get('subject') as string,
      body: job.get('body') as string,
    };
  });

  if (!claimed) return;

  try {
    await sendEmailCore({
      tenantSchema: schema,
      to: claimed.emails,
      subject: claimed.subject,
      text: claimed.body,
      html: htmlBody(claimed.body),
      fromName: 'חוות בראשית',
    });
  } catch {
    console.error('Parent mail delivery could not be verified', {
      jobId: jobRef.id,
      deliveryId: ref.id,
    });
    return;
  }

  await ref.update({ status: 'sent' });
}

export const deliverParentMessageEmail = onDocumentCreated(
  deliveryOptions,
  async event => {
    if (event.data) {
      await deliverParentEmail(event.data.ref, event.params.tenantKey);
    }
  },
);

export const retryParentMessageEmail = onDocumentUpdated(
  deliveryOptions,
  async event => {
    const change = event.data;
    if (
      !change ||
      change.before.get('status') !== 'unknown' ||
      change.after.get('status') !== 'pending'
    ) return;

    await deliverParentEmail(change.after.ref, event.params.tenantKey);
  },
);
