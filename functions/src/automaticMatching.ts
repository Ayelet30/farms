import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions/v2';
import { defineSecret } from 'firebase-functions/params';
import { createClient } from '@supabase/supabase-js';
import { sendPendingAutomaticParentOfferEmails } from './notifyParentOffer';
import { INTERNAL_CALL_SECRET_S } from './notify-user-client';

const SUPABASE_URL_S = defineSecret('SUPABASE_URL');
const SUPABASE_KEY_S = defineSecret('SUPABASE_SERVICE_KEY');

export const runAutomaticMatching = onSchedule(
    {
        region: 'us-central1',
        schedule: '0 * * * *',
        timeZone: 'Asia/Jerusalem',
        secrets: [
            SUPABASE_URL_S,
            SUPABASE_KEY_S,
            INTERNAL_CALL_SECRET_S
        ],
        maxInstances: 1,
        timeoutSeconds: 540,
    },
    async () => {
        logger.info('runAutomaticMatching start');

        const root = createClient(
            SUPABASE_URL_S.value(),
            SUPABASE_KEY_S.value(),
            {
                auth: {
                    persistSession: false,
                    autoRefreshToken: false,
                },
            }
        );

        // 1. טעינת רשימת החוות
        const { data: farms, error: farmsError } = await root
            .from('farms')
            .select('schema_name')
            .not('schema_name', 'is', null);

        if (farmsError) {
            logger.error('Failed to load farms', {
                message: farmsError.message,
                code: farmsError.code,
            });

            throw farmsError;
        }

        const schemas = [
            ...new Set(
                (farms ?? [])
                    .map(f => String(f.schema_name || '').trim())
                    .filter(s => !!s && s !== 'public')
            ),
        ];

        let completed = 0;
        let skipped = 0;
        let failed = 0;

        // 2. מעבר על החוות
        for (const schema of schemas) {
            try {
                if (!/^[a-z_][a-z0-9_]*$/.test(schema)) {
                    logger.warn('Invalid farm schema', { schema });
                    skipped++;
                    continue;
                }

                const supa = root.schema(schema);

                // עדכון הצעות שפג תוקפן
                try {
                    const {
                        data: expiredCount,
                        error: expirationError
                    } = await supa.rpc(
                        'parent_offers_expire_pending'
                    );

                    if (expirationError) {
                        if (expirationError.code === 'PGRST202') {
                            logger.debug(
                                'Parent offer expiration not installed',
                                { schema }
                            );
                        } else {
                            throw expirationError;
                        }
                    } else if ((expiredCount ?? 0) > 0) {
                        logger.info('Parent offers expired', {
                            schema,
                            expiredCount
                        });
                    }

                } catch (error: any) {
                    logger.error('Parent offer expiration failed', {
                        schema,
                        message: error?.message ?? String(error),
                        code: error?.code
                    });
                }

                // 3. בדיקה וביצוע הרצה במידת הצורך
                const { data, error } = await supa.rpc(
                    'matching_run_automatic_if_due'
                );

                if (error) {
                    // הפונקציה עדיין לא הותקנה בחווה
                    if (error.code === 'PGRST202') {
                        logger.info('Automatic matching not installed', {
                            schema,
                        });

                        skipped++;
                        continue;
                    }

                    throw error;
                }

                // יצירת הצעות לאחר הרצה מוצלחת,
                // כולל התאוששות במקרה שההרצה כבר בוצעה

                if (
                    data?.status === 'completed' ||
                    data?.status === 'already_completed'
                ) {
                    const {
                        data: offersResult,
                        error: offersError,
                    } = await supa.rpc(
                        'parent_offers_process_latest_automatic_run'
                    );

                    if (offersError) {
                        throw offersError;
                    }

                    const offersLogDetails = {
                        schema,
                        runId: offersResult?.run_id,
                        status: offersResult?.status,
                        created: offersResult?.created ?? 0,
                        skipped: offersResult?.skipped ?? 0,
                        failed: offersResult?.failed ?? 0,
                        declinedSkipped:
                            offersResult?.declined_skipped ?? 0,
                        retryCount: offersResult?.retry_count ?? 0,
                    };

                    switch (offersResult?.status) {

                        case 'completed':

                            logger.info(
                                'Automatic offers processing completed',
                                offersLogDetails
                            );

                            break;

                        case 'partial_failure':

                            logger.warn(
                                'Automatic offers partially completed. Failed requests will be retried',
                                {
                                    ...offersLogDetails,
                                    errors: offersResult?.errors ?? [],
                                }
                            );

                            break;

                        case 'stale_run':
                            logger.warn('Automatic offers skipped: matching data changed', offersLogDetails);
                            break;

                        case 'already_processed':
                        case 'disabled':
                        case 'no_settings':
                        case 'no_run':
                        case 'busy':

                            logger.debug(
                                'Automatic offers processing skipped',
                                offersLogDetails
                            );

                            break;

                        default:

                            logger.error(
                                'Unexpected automatic offers processing result',
                                offersLogDetails
                            );

                            break;
                    }
                }

                // 4. תיעוד תוצאות ההרצה
                switch (data?.status) {
                    case 'completed':
                        completed++;

                        logger.info('Automatic matching completed', {
                            schema,
                            matchingRunId: data.matching_run_id,
                            scheduledAt: data.scheduled_at,
                            candidatesCount: data.candidates_count,
                        });

                        break;

                    case 'disabled':
                    case 'not_due':
                    case 'already_completed':
                    case 'no_settings':
                    case 'busy':
                        skipped++;

                        logger.debug('Automatic matching skipped', {
                            schema,
                            status: data.status,
                        });

                        break;

                    default:
                        failed++;

                        logger.warn('Unexpected matching result', {
                            schema,
                            status: data?.status,
                        });
                }

            } catch (error: any) {
                failed++;

                logger.error('Automatic matching failed', {
                    schema,
                    message: error?.message ?? String(error),
                    code: error?.code,
                });
            }
            // טיפול במיילים אוטומטיים הממתינים לשליחה
            try {
                const emailResult =
                    await sendPendingAutomaticParentOfferEmails(
                        root,
                        schema
                    );

                if (emailResult.failed > 0 || emailResult.retryPending > 0) {
                    logger.warn(
                        'Automatic parent offer emails partially failed',
                        {
                            schema,
                            ...emailResult,
                        }
                    );
                } else {
                    logger.info(
                        'Automatic parent offer emails processed',
                        {
                            schema,
                            ...emailResult,
                        }
                    );
                }

            } catch (error: any) {
                logger.error(
                    'Automatic parent offer emails processing failed',
                    {
                        schema,
                        message: error?.message ?? String(error),
                        code: error?.code,
                    }
                );
            }
        }

        logger.info('runAutomaticMatching done', {
            farmsCount: schemas.length,
            completed,
            skipped,
            failed,
        });
    }
);