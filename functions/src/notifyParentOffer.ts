import { onRequest } from 'firebase-functions/v2/https';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createClient } from '@supabase/supabase-js';

import {
    SUPABASE_URL_S,
    SUPABASE_KEY_S
} from './gmail/email-core';

import {
    notifyUserInternal,
    INTERNAL_CALL_SECRET_S
} from './notify-user-client';

import {
    buildParentOfferEmail
} from './email-builders/send-parent-offer-email';

if (!getApps().length) {
    initializeApp();
}

const STAFF_ROLES = [
    'manager',
    'admin',
    'secretary'
];

const ALLOWED_ORIGINS = [
    'https://smart-farm.org',
    'https://bereshit-ac5d8.web.app',
    'https://bereshit-ac5d8.firebaseapp.com',
    'http://localhost:4200',
    'https://localhost:4200'
];

function isUuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
        .test(value);
}

export const notifyParentOffer = onRequest(
    {
        region: 'us-central1',
        cors: ALLOWED_ORIGINS,
        secrets: [
            SUPABASE_URL_S,
            SUPABASE_KEY_S,
            INTERNAL_CALL_SECRET_S
        ]
    },
    async (req, res): Promise<void> => {

        try {
            if (req.method !== 'POST') {
                res.status(405).json({
                    error: 'Method not allowed'
                });
                return;
            }

            // =====================================
            // 1. אימות משתמש Firebase
            // =====================================

            const authorization =
                req.headers.authorization || '';

            const token = authorization.startsWith('Bearer ')
                ? authorization.slice(7)
                : '';

            if (!token) {
                res.status(401).json({
                    error: 'Missing Firebase token'
                });
                return;
            }

            let uid: string;

            try {
                const decoded =
                    await getAuth().verifyIdToken(token, true);

                uid = decoded.uid;

            } catch {
                res.status(401).json({
                    error: 'Invalid Firebase token'
                });
                return;
            }

            // =====================================
            // 2. אימות הפרמטרים
            // =====================================

            const tenantId =
                String(req.body?.tenantId ?? '').trim();

            const offerId =
                String(req.body?.offerId ?? '').trim();

            if (!tenantId || !isUuid(offerId)) {
                res.status(400).json({
                    error: 'Invalid tenantId or offerId'
                });
                return;
            }

            const sb = createClient(
                SUPABASE_URL_S.value(),
                SUPABASE_KEY_S.value(),
                {
                    auth: {
                        persistSession: false,
                        autoRefreshToken: false
                    }
                }
            );

            const dbPublic = sb.schema('public');

            // =====================================
            // 3. בדיקת הרשאות בחווה
            // =====================================

            const {
                data: memberships,
                error: membershipError
            } = await dbPublic
                .from('tenant_users')
                .select('role_in_tenant')
                .eq('uid', uid)
                .eq('tenant_id', tenantId)
                .eq('is_active', true)
                .in('role_in_tenant', STAFF_ROLES)
                .limit(1);

            if (membershipError) throw membershipError;

            if (!memberships?.length) {
                res.status(403).json({
                    error: 'Access denied'
                });
                return;
            }

            // בדיקה נוספת בהתאם ל-is_staff הקיים

            const {
                data: staff,
                error: staffError
            } = await dbPublic
                .from('users')
                .select('uid')
                .eq('uid', uid)
                .in('role', ['admin', 'secretary'])
                .limit(1);

            if (staffError) throw staffError;

            if (!staff?.length) {
                res.status(403).json({
                    error: 'Staff access required'
                });
                return;
            }

            // =====================================
            // 4. איתור הסכמה של החווה
            // =====================================

            const {
                data: farm,
                error: farmError
            } = await dbPublic
                .from('farms')
                .select('id, name, schema_name')
                .eq('id', tenantId)
                .maybeSingle();

            if (farmError) throw farmError;

            if (
                !farm?.schema_name ||
                !/^[a-zA-Z0-9_]+$/.test(farm.schema_name)
            ) {
                res.status(404).json({
                    error: 'Farm not found'
                });
                return;
            }

            const tenantSchema = farm.schema_name;
            const db = sb.schema(tenantSchema);

            // =====================================
            // 5. טעינת ההצעה
            // =====================================

            const {
                data: offer,
                error: offerError
            } = await db
                .from('parent_lesson_offers')
                .select(`
                    id,
                    waitlist_entry_id,
                    series_start_date,
                    start_time,
                    end_time,
                    instructor_id,
                    status,
                    expires_at,
                    email_status,
                    email_attempts,
                    email_failure_reason
                `)
                .eq('id', offerId)
                .maybeSingle();

            if (offerError) throw offerError;

            if (!offer) {
                res.status(404).json({
                    error: 'Offer not found'
                });
                return;
            }

            // לא שולחים שוב הצעה שכבר טופלה במנגנון המייל

            if (offer.email_status !== 'pending') {
                res.status(200).json({
                    ok: true,
                    emailStatus: offer.email_status,
                    reason: offer.email_failure_reason
                });
                return;
            }

            if (
                offer.status !== 'pending' ||
                new Date(offer.expires_at).getTime() <= Date.now()
            ) {
                res.status(409).json({
                    error: 'Offer is no longer active'
                });
                return;
            }

            // =====================================
            // 6. תפיסה אטומית של השליחה
            // =====================================

            const {
                data: claimed,
                error: claimError
            } = await db
                .from('parent_lesson_offers')
                .update({
                    email_status: 'sending',
                    email_attempts: offer.email_attempts + 1,
                    email_attempted_at: new Date().toISOString(),
                    email_failure_reason: null
                })
                .eq('id', offerId)
                .eq('email_status', 'pending')
                .eq('status', 'pending')
                .gt('expires_at', new Date().toISOString())
                .select('id')
                .maybeSingle();

            if (claimError) throw claimError;

            if (!claimed) {
                const {
                    data: currentOffer,
                    error: currentError
                } = await db
                    .from('parent_lesson_offers')
                    .select('email_status,email_failure_reason')
                    .eq('id', offerId)
                    .maybeSingle();

                if (currentError) throw currentError;

                res.status(200).json({
                    ok: true,
                    emailStatus: currentOffer?.email_status
                        ?? 'not_requested',
                    reason: currentOffer?.email_failure_reason
                        ?? null
                });
                return;
            }

            // =====================================
            // 7. שמירת תוצאת השליחה
            // =====================================

            const finish = async (
                status: 'sent' | 'skipped' | 'failed',
                reason: string | null = null
            ) => {
                const { error } = await db
                    .from('parent_lesson_offers')
                    .update({
                        email_status: status,
                        email_failure_reason: reason,
                        email_sent_at: status === 'sent'
                            ? new Date().toISOString()
                            : null
                    })
                    .eq('id', offerId)
                    .eq('email_status', 'sending');

                if (error) throw error;
            };

            let emailStatus: 'sent' | 'skipped' | 'failed';
            let reason: string | null = null;

            try {

                // =====================================
                // 8. טעינת בקשת ההמתנה
                // =====================================

                const {
                    data: entry,
                    error: entryError
                } = await db
                    .from('waitlist_entries')
                    .select('parent_uid, child_uuid, status')
                    .eq('id', offer.waitlist_entry_id)
                    .maybeSingle();

                if (entryError) throw entryError;

                if (
                    !entry?.parent_uid ||
                    entry.status !== 'active'
                ) {
                    throw new Error(
                        'Active waitlist request not found'
                    );
                }

                // =====================================
                // 9. טעינת הפרטים למייל
                // =====================================

                const [
                    parentResult,
                    childResult,
                    instructorResult,
                    settingsResult
                ] = await Promise.all([

                    db.from('parents')
                        .select('first_name,last_name')
                        .eq('uid', entry.parent_uid)
                        .maybeSingle(),

                    db.from('children')
                        .select('first_name,last_name,parent_uid')
                        .eq('child_uuid', entry.child_uuid)
                        .maybeSingle(),

                    db.from('instructors')
                        .select('first_name,last_name')
                        .eq('id_number', offer.instructor_id)
                        .maybeSingle(),

                    db.from('farm_settings')
                        .select('timezone')
                        .order('updated_at', {
                            ascending: false
                        })
                        .limit(1)
                        .maybeSingle()
                ]);

                for (const result of [
                    parentResult,
                    childResult,
                    instructorResult,
                    settingsResult
                ]) {
                    if (result.error) throw result.error;
                }

                if (
                    !parentResult.data ||
                    !childResult.data ||
                    childResult.data.parent_uid !== entry.parent_uid
                ) {
                    throw new Error(
                        'Invalid parent-child association'
                    );
                }

                const fullName = (
                    row: {
                        first_name?: string | null;
                        last_name?: string | null;
                    } | null
                ) =>
                    `${row?.first_name ?? ''} ${row?.last_name ?? ''}`
                        .trim();

                const {
                    subject,
                    html,
                    text
                } = buildParentOfferEmail({
                    parentName:
                        fullName(parentResult.data) || 'הורה',

                    childName:
                        fullName(childResult.data) || 'הילד/ה',

                    farmName:
                        farm.name || 'החווה',

                    instructorName:
                        fullName(instructorResult.data) || 'מדריך/ה',

                    seriesStartDate:
                        offer.series_start_date,

                    startTime:
                        offer.start_time,

                    endTime:
                        offer.end_time,

                    expiresAt:
                        offer.expires_at,

                    timezone:
                        settingsResult.data?.timezone ||
                        'Asia/Jerusalem'
                });

                // =====================================
                // 10. בדיקת תוקף נוספת לפני השליחה
                // =====================================

                const {
                    data: currentOffer,
                    error: currentError
                } = await db
                    .from('parent_lesson_offers')
                    .select('status, expires_at')
                    .eq('id', offerId)
                    .maybeSingle();

                if (currentError) throw currentError;

                if (
                    !currentOffer ||
                    currentOffer.status !== 'pending' ||
                    new Date(currentOffer.expires_at).getTime()
                        <= Date.now()
                ) {
                    emailStatus = 'skipped';
                    reason = 'offer_no_longer_active';

                } else {

                    // =====================================
                    // 11. שליחה באמצעות שירות ההתראות הקיים
                    // =====================================

                    const result = await notifyUserInternal({
                        tenantSchema,
                        userType: 'parent',
                        uid: entry.parent_uid,
                        subject,
                        html,
                        text,
                        category: null,
                        forceEmail: false
                    });

                    if (result?.sent === true) {
                        emailStatus = 'sent';

                    } else if (result?.sent === false) {
                        emailStatus = 'skipped';

                        reason = String(
                            result.reason || 'notification_skipped'
                        );

                    } else {
                        throw new Error(
                            'Unknown email delivery result'
                        );
                    }
                }

            } catch (error) {

                console.error(
                    'Parent offer email failed:',
                    offerId,
                    error
                );

                emailStatus = 'failed';
                reason = 'email_delivery_failed';
            }

            await finish(emailStatus, reason);

            res.status(200).json({
                ok: true,
                emailStatus,
                reason
            });

        } catch (error) {

            console.error(
                'notifyParentOffer error:',
                error
            );

            res.status(500).json({
                error: 'Could not process parent offer email'
            });
        }
    }
);