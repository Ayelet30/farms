import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions/v2';
import { defineSecret } from 'firebase-functions/params';
import { createClient } from '@supabase/supabase-js';
import { israelBillingDate, monthlyBillingSchema, reconcileMonthlyBilling, runParentBilling } from './parent-billing-run';

const SUPABASE_URL_S = defineSecret('SUPABASE_URL');
const SUPABASE_KEY_S = defineSecret('SUPABASE_SERVICE_KEY');

function supaRoot() {
  return createClient(SUPABASE_URL_S.value(), SUPABASE_KEY_S.value(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function supaTenant(schemaName: string) {
  return createClient(SUPABASE_URL_S.value(), SUPABASE_KEY_S.value(), {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: schemaName },
  });
}

export const runDailyBilling = onSchedule(
  {
    region: 'us-central1',
    schedule: '0 2 * * *',          // כל יום ב-02:00
    timeZone: 'Asia/Jerusalem',
    secrets: [SUPABASE_URL_S, SUPABASE_KEY_S],
    timeoutSeconds: 1800,
    maxInstances: 1,                 // נגד חפיפות
  },
  async () => {
    const billingDate = israelBillingDate();
    logger.info('runDailyBilling start', { billingDate });

    // 1) לשלוף את כל הסכמות הפעילות מתוך public.farms
    const root = supaRoot();
    const { data: farms, error: farmsErr } = await root
      .from('farms') // public.farms
      .select('schema_name')
      .not('schema_name', 'is', null);

    if (farmsErr) {
      logger.error('load public.farms failed', farmsErr);
      return;
    }

    const schemas = (farms ?? [])
      .map(f => String((f as any).schema_name || '').trim())
      .filter(s => !!s && s !== 'public');

    logger.info('schemas to bill', { count: schemas.length, schemas });

    // 2) לרוץ סכמה-סכמה
    for (const schema of schemas) {
      try {
        const supa = supaTenant(schema);

        // (אופציונלי אבל מומלץ) נעילה לכל סכמה+תאריך כדי שלא תהיה הרצה כפולה
        // אם עדיין אין לך RPC כזה, אפשר להוריד את הבלוק הזה.
        const lockKey = `dailyBilling:${schema}:${billingDate}`;
        const { data: gotLock, error: lockErr } = await supa.rpc('try_acquire_billing_lock', {
          p_lock_key: lockKey,
        });

        if (lockErr) {
          logger.error('lock rpc failed', { schema, lockErr });
          continue;
        }
        if (!gotLock) {
          logger.info('skip: lock already held', { schema, lockKey });
          continue;
        }

        if (schema === monthlyBillingSchema) {
          const run = await reconcileMonthlyBilling(supa, billingDate, { mode: 'scheduled' });
          const summary = { schema, billingDate, families: run.plans.length, failed: run.failed.length, issues: run.issues };
          if (run.failed.length || run.issues) logger.warn('billing requires review', summary);
          else logger.info('tenant billing done', summary);
          continue;
        }
        const result = await runParentBilling(supa, billingDate, (date, parentUid, error) => {
          logger.error('billing calculation failed', { schema, date, parentUid, error });
        });
        if (result.previousRemaining || result.verificationFailed) {
          logger.error('previous month billing incomplete', { schema, ...result });
        }
        logger.info('tenant billing done', { schema, ...result });
      } catch (e: any) {
        logger.error('tenant billing failed', { schema, message: e?.message ?? String(e) });
      }
    }

    logger.info('runDailyBilling done', { billingDate });
  }
);
