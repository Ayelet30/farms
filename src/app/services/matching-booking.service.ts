import { Overlay } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { Injectable, inject } from '@angular/core';
import { QuickAppointmentComponent } from '../pages/schedule/secretary-schedule/quick-appointment/quick-appointment.component';
import {
    MatchingService,
    type WeeklyMatchingCandidate
} from './matching.service';
import { UiDialogService } from './ui-dialog.service';
import {
    defer,
    finalize,
    Observable,
    of,
    switchMap,
    map
} from 'rxjs';
import { ACTIVE_CHILD_UPDATE } from './child-activation';
import { dbTenant, ensureTenantContextReady } from './legacy-compat';

type MatchingBookingCandidate = Pick<WeeklyMatchingCandidate,
    'request_id' | 'series_start_date' | 'start_time' | 'end_time' |
    'instructor_id' | 'riding_type_id' | 'riding_type' | 'initial_slot_kind'>;
type ExistingSeriesCheckResult = {
    ok: boolean;
    reason: string | null;
    message: string | null;
    existing_series_end_date: string | null;
    min_start_date: string | null;
    can_change_start_date: boolean;
};
export type ParentOfferBookingResult =
    'saved' |
    'unavailable' |
    'cancelled' |
    'closed' |
    'replaced';
@Injectable({ providedIn: 'root' })
export class MatchingBookingService {
    private readonly overlay = inject(Overlay);
    private readonly ui = inject(UiDialogService);
    private readonly matchingService = inject(MatchingService);

    open(
        candidate: WeeklyMatchingCandidate,
        childId: string,
        instructorName: string,
        onBookingOpened?: () => void
    ): Observable<boolean> {
        return defer(() => {
            const controller = new AbortController();

            return defer(async () => {
                const seriesCheck =
                    await this.checkExistingSeriesBeforeBooking(
                        candidate.request_id,
                        candidate.series_start_date,
                        controller.signal
                    );

                if (!seriesCheck || controller.signal.aborted) {
                    return null;
                }

                const ready = await this.prepareChildForBooking(
                    candidate,
                    childId,
                    controller.signal,
                    !seriesCheck.can_change_start_date
                );

                if (!ready || controller.signal.aborted) {
                    return null;
                }

                return seriesCheck;

            }).pipe(
                switchMap(seriesCheck => {
                    if (!seriesCheck || controller.signal.aborted) {
                        return of(false);
                    }

                    onBookingOpened?.();

                    return this.openQuickAppointment(
                        candidate,
                        childId,
                        instructorName,
                        undefined,
                        seriesCheck
                    );
                }),
                finalize(() => controller.abort())
            );
        });
    }

    openParentOffer(offer: {
        offerId: string;
        requestId: string;
        childId: string;
        date: string;
        startTime: string;
        endTime: string;
        instructorId: string;
        instructorName: string;
        ridingTypeId: string;
        ridingTypeName: string;
        slotKind: 'existing_group' | 'new_slot';
    }, onBookingOpened?: () => void): Observable<ParentOfferBookingResult> {

        return defer(() => {
            const controller = new AbortController();

            return defer(async (): Promise<
                {
                    confirmedIds: string[];
                    seriesCheck: ExistingSeriesCheckResult;
                } | 'unavailable' | 'closed' | null
            > => {
                await ensureTenantContextReady();

                const { data, error } = await dbTenant()
                    .rpc('parent_offer_prepare_booking', {
                        p_offer_id: offer.offerId
                    });

                if (controller.signal.aborted) return null;
                if (error) throw error;

                const result = data as {
                    ok: boolean;
                    message?: string;
                    marked_unavailable?: boolean;
                    earlier_approved_children?: Array<{
                        request_id: string;
                        child_name: string | null;
                        priority: number;
                        queue_position: number;
                        reason: 'higher_priority' | 'earlier_position';
                    }>;
                    reason?: string | null;
                    existing_series_end_date?: string | null;
                    min_start_date?: string | null;
                    requires_start_date_change?: boolean;
                };

                if (
                    result?.reason === 'existing_open_ended_series'
                ) {

                    const confirmed = await this.ui.confirm({
                        title: 'קיימת סדרת שיעורים פעילה',

                        message:
                            'לילד/ה קיימת סדרת שיעורים ללא תאריך סיום. ' +
                            'לא ניתן לשבץ לסדרה נוספת ממסך זה. ' +
                            'לצורך שיבוץ חריג ניתן להשתמש בזימון המהיר בלו״ז.',

                        question: 'האם לסגור את ההצעה?',

                        okText: 'אישור וסגירת הצעה',
                        cancelText: 'ביטול',
                        showCancel: true
                    });

                    if (!confirmed || controller.signal.aborted) {
                        return null;
                    }

                    const { data: closedOffer, error: closeError } =
                        await dbTenant().rpc(
                            'parent_offer_close_open_ended',
                            {
                                p_offer_id: offer.offerId
                            }
                        );

                    if (closeError || !closedOffer?.ok) {

                        await this.ui.alert(
                            closeError?.message ||
                            'לא ניתן היה לסגור את ההצעה.',
                            'סגירת הצעה נכשלה'
                        );

                        return null;
                    }

                    return 'closed';
                }

                if (!result?.ok) {
                    await this.ui.alert(
                        result?.marked_unavailable
                            ? `${result.message || 'המשבצת אינה זמינה לשיבוץ.'}\nההצעה סומנה אוטומטית כלא זמינה, והסיבה נשמרה.`
                            : result?.message || 'המשבצת אינה זמינה לשיבוץ.',
                        'לא ניתן לשבץ'
                    );

                    return result?.marked_unavailable
                        ? 'unavailable'
                        : null;
                }

                const earlier =
                    result.earlier_approved_children ?? [];

                if (earlier.length) {
                    const confirmed = await this.ui.confirm({
                        title: 'יש בקשות שקודמות בתור',
                        message: earlier.length === 1
                            ? 'נמצא ילד אחד שהוריו אישרו הצעה לאותה משבצת וקודם בתור.'
                            : `נמצאו ${earlier.length} ילדים שהוריהם אישרו הצעה לאותה משבצת וקודמים בתור.`,

                        queuePrecedence: earlier.map(child => ({
                            childName:
                                child.child_name || 'ילד/ה ללא שם',
                            priority: child.priority,
                            queuePosition: child.queue_position,
                            reason: child.reason
                        })),

                        question: 'האם להמשיך לשיבוץ למרות הקדימות בתור?',
                        okText: 'המשך לשיבוץ',
                        cancelText: 'ביטול',
                        showCancel: true
                    });

                    if (!confirmed || controller.signal.aborted) {
                        return null;
                    }
                }

                return {
                    confirmedIds: earlier.map(child => child.request_id),

                    seriesCheck: {
                        ok: result.requires_start_date_change !== true,

                        reason: result.reason ?? null,

                        message: result.message ?? null,

                        existing_series_end_date:
                            result.existing_series_end_date ?? null,

                        min_start_date:
                            result.min_start_date ?? null,

                        can_change_start_date:
                            result.requires_start_date_change === true
                    }
                };

            }).pipe(
                switchMap(preparation => {
                    if (preparation === 'closed') {
                        return of<ParentOfferBookingResult>('closed');
                    }
                    if (preparation === 'unavailable') {
                        return of<ParentOfferBookingResult>(
                            'unavailable'
                        );
                    }

                    if (
                        preparation === null ||
                        controller.signal.aborted
                    ) {
                        return of<ParentOfferBookingResult>(
                            'cancelled'
                        );
                    }

                    const candidate = {
                        request_id: offer.requestId,
                        series_start_date: offer.date,
                        start_time: offer.startTime,
                        end_time: offer.endTime,
                        instructor_id: offer.instructorId,
                        riding_type_id: offer.ridingTypeId,
                        riding_type: offer.ridingTypeName,
                        initial_slot_kind: offer.slotKind
                    };

                    return defer(() =>
                        this.prepareChildForBooking(
                            candidate,
                            offer.childId,
                            controller.signal,
                            false
                        )
                    ).pipe(
                        switchMap(ready => {
                            if (
                                !ready ||
                                controller.signal.aborted
                            ) {
                                return of<ParentOfferBookingResult>(
                                    'cancelled'
                                );
                            }

                            onBookingOpened?.();

                            let offerReplaced = false;

                            return this.openQuickAppointment(
                                candidate,
                                offer.childId,
                                offer.instructorName,
                                {
                                    offerId: offer.offerId,

                                    confirmedEarlierRequestIds:
                                        preparation.confirmedIds,

                                    replaceOfferStartDate: async (
                                        newDate: string
                                    ): Promise<void> => {

                                        if (controller.signal.aborted) {
                                            throw new Error(
                                                'פעולת החלפת ההצעה בוטלה.'
                                            );
                                        }

                                        const result =
                                            await this.matchingService
                                                .replaceParentOfferStartDate(
                                                    offer.offerId,
                                                    newDate
                                                );

                                        offerReplaced = true;

                                        if (controller.signal.aborted) {
                                            return;
                                        }

                                        const emailMessage =
                                            this.matchingService
                                                .parentOfferEmailMessage(result);

                                        void this.ui.alert(
                                            'ההצעה הקודמת נסגרה ונוצרה הצעה חדשה להורה.'
                                            + '\n\n'
                                            + emailMessage,
                                            'ההצעה הוחלפה בהצלחה'
                                        ).catch(error => {
                                            console.error(
                                                'Failed displaying replacement confirmation:',
                                                error
                                            );
                                        });
                                    }
                                },
                                preparation.seriesCheck
                            ).pipe(
                                map(
                                    (saved): ParentOfferBookingResult => {

                                        if (offerReplaced) {
                                            return 'replaced';
                                        }

                                        return saved
                                            ? 'saved'
                                            : 'cancelled';
                                    }
                                )
                            );
                        })
                    );
                }),

                finalize(() => controller.abort())
            );
        });
    }

    private async checkExistingSeriesBeforeBooking(
        requestId: string,
        startDate: string,
        signal: AbortSignal
    ): Promise<ExistingSeriesCheckResult | null> {
        try {
            await ensureTenantContextReady();

            if (signal.aborted) return null;

            const { data, error } = await dbTenant()
                .rpc('matching_check_existing_series', {
                    p_entry_id: requestId,
                    p_series_start_date: startDate
                });

            if (signal.aborted) return null;

            if (error) throw error;

            const result = data as ExistingSeriesCheckResult;

            if (!result || typeof result.ok !== 'boolean') {
                throw new Error('Invalid existing series check result');
            }

            if (result.reason === 'existing_open_ended_series') {
                await this.ui.alert(
                    (result.message ||
                        'לילד קיימת סדרת שיעורים ללא הגבלה.')
                    + '\n\n'
                    + 'לשיבוץ חריג יש לפתוח את הלו״ז ולבחור בזימון מהיר.',
                    'לא ניתן לשבץ'
                );

                return null;
            }

            if (
                !result.ok &&
                result.reason !== 'existing_regular_series'
            ) {
                throw new Error(
                    result.message || 'Existing series check failed'
                );
            }

            return signal.aborted ? null : result;

        } catch (error) {
            console.error(
                'Failed to check existing series:',
                error
            );

            if (!signal.aborted) {
                await this.ui.alert(
                    'לא ניתן לבדוק כרגע את הסדרות הקיימות של הילד/ה. יש לנסות שוב.',
                    'לא ניתן לפתוח שיבוץ'
                );
            }

            return null;
        }
    }
    private async prepareChildForBooking(
        candidate: MatchingBookingCandidate,
        childId: string,
        signal: AbortSignal,
        checkPriority = true
    ): Promise<boolean> {
        try {
            await ensureTenantContextReady();
            if (signal.aborted) return false;

            const db = dbTenant();

            if (checkPriority) {
                const canContinue = await this.confirmQueuePriority(db, candidate, signal);
                if (!canContinue || signal.aborted) return false;
            }
            const { data: child, error: readError } = await db
                .from('children')
                .select('status')
                .eq('child_uuid', childId)
                .maybeSingle();

            if (signal.aborted) return false;
            if (readError) throw readError;

            const status = child?.status;
            if (status === 'Pending Addition Approval') {
                await this.ui.alert(
                    'הילד/ה ממתין/ה לאישור הוספה למערכת. יש לאשר את בקשת ההוספה במסך ״בקשות ואישורים״ ולאחר מכן לחזור לשיבוץ.',
                    'נדרש אישור הוספת ילד/ה'
                );
                return false;
            }

            if (
                status === 'Active' ||
                status === 'Deletion Scheduled' ||
                status === 'Pending Deletion Approval'
            ) {
                return true;
            }

            const normalizedStatus = status?.toLowerCase();

            if (normalizedStatus !== 'deleted' && normalizedStatus !== 'inactive') {
                await this.ui.alert(
                    'לא ניתן לאמת את סטטוס הילד/ה לשיבוץ. יש לרענן את הרשימה.',
                    'לא ניתן לפתוח שיבוץ'
                );
                return false;
            }

            const confirmed = await this.ui.confirm({
                title: 'הפעלת ילד/ה לפני שיבוץ',
                message: 'הילד/ה אינו/ה פעיל/ה. האם להפעיל את הילד/ה ולפתוח את חלון השיבוץ?',
                okText: 'הפעלה ופתיחת שיבוץ',
                cancelText: 'ביטול',
                showCancel: true
            });

            if (!confirmed || signal.aborted) return false;

            const { data: updatedChild, error: updateError } = await db
                .from('children')
                .update(ACTIVE_CHILD_UPDATE)
                .eq('child_uuid', childId)
                .eq('status', status!)
                .select('status')
                .maybeSingle();

            if (signal.aborted) return false;
            if (updateError) throw updateError;
            if (updatedChild?.status === 'Active') return true;

            // ייתכן שהסטטוס השתנה בזמן שהודעת האישור הייתה פתוחה.
            const { data: currentChild, error: recheckError } = await db
                .from('children')
                .select('status')
                .eq('child_uuid', childId)
                .maybeSingle();

            if (signal.aborted) return false;
            if (recheckError) throw recheckError;
            if (currentChild?.status === 'Active') return true;

            await this.ui.alert(
                'לא ניתן היה לוודא שהילד/ה הופעל/ה. רענני את הרשימה ובדקי את הסטטוס.',
                'לא ניתן לפתוח שיבוץ'
            );
            return false;
        } catch (error) {
            console.error('Failed to verify or activate child for booking:', error);

            if (!signal.aborted) {
                await this.ui.alert(
                    'בדיקת הסטטוס או הפעלת הילד/ה נכשלה. אפשר לנסות שוב.',
                    'לא ניתן לפתוח שיבוץ'
                );
            }

            return false;
        }
    }

    private async confirmQueuePriority(
        db: ReturnType<typeof dbTenant>,
        candidate: MatchingBookingCandidate,
        signal: AbortSignal
    ): Promise<boolean> {
        const { data, error } = await db.rpc('matching_find_earlier_request', {
            p_entry_id: candidate.request_id,
            p_series_start_date: candidate.series_start_date,
            p_instructor_id: candidate.instructor_id,
            p_start_time: candidate.start_time,
            p_end_time: candidate.end_time,
            p_riding_type_id: candidate.riding_type_id,
            p_slot_kind: candidate.initial_slot_kind
        });

        if (signal.aborted) return false;

        if (error || !Array.isArray(data)) {
            await this.ui.alert(
                error?.message || 'לא ניתן לבדוק כרגע את סדר הקדימות בתור.',
                'לא ניתן לפתוח שיבוץ'
            );
            return false;
        }

        const earlierChildren = data as {
            request_id: string;
            child_name: string | null;
            priority: number;
            queue_position: number;
            reason: 'higher_priority' | 'earlier_position';
        }[];

        console.log('QUEUE PRIORITY CHECK', {
            selectedRequestId: candidate.request_id,
            slotDate: candidate.series_start_date,
            slotStartTime: candidate.start_time,
            slotEndTime: candidate.end_time,
            instructorId: candidate.instructor_id,
            ridingTypeId: candidate.riding_type_id,
            slotKind: candidate.initial_slot_kind,
            earlierChildren
        });

        if (earlierChildren.length === 0) return true;

        return this.ui.confirm({
            title: 'יש בקשות שקודמות בתור',
            message: earlierChildren.length === 1
                ? 'נמצא ילד אחד שמתאים למשבצת וקודם בתור.'
                : `נמצאו ${earlierChildren.length} ילדים שמתאימים למשבצת וקודמים בתור.`,
            queuePrecedence: earlierChildren.map(child => ({
                childName: child.child_name || 'ילד/ה ללא שם',
                priority: child.priority,
                queuePosition: child.queue_position,
                reason: child.reason
            })),
            question: 'האם להמשיך לשיבוץ למרות הקדימות בתור?',
            okText: 'המשך לשיבוץ',
            cancelText: 'ביטול',
            showCancel: true
        });
    }

    private async validateParentOfferStartDate(
        offerId: string,
        newDate: string,
        signal: AbortSignal
    ): Promise<{
        ok: boolean;
        message: string | null;
        confirmedEarlierRequestIds: string[];
        candidate?: WeeklyMatchingCandidate;
    }> {

        await ensureTenantContextReady();

        const failed = (message: string) => ({
            ok: false,
            message,
            confirmedEarlierRequestIds: []
        });

        if (signal.aborted) {
            return failed('הבדיקה בוטלה.');
        }

        const { data, error } = await dbTenant().rpc(
            'parent_offer_check_booking',
            {
                p_offer_id: offerId,
                p_series_start_date: newDate
            }
        );

        if (signal.aborted) {
            return failed('הבדיקה בוטלה.');
        }

        if (error) throw error;

        const result = data as {
            ok: boolean;
            message?: string;
            candidate?: WeeklyMatchingCandidate;
            earlier_approved_children?: Array<{
                request_id: string;
                child_name: string | null;
                priority: number;
                queue_position: number;
                reason:
                'higher_priority' |
                'earlier_position';
            }>;
        };

        if (!result?.ok) {
            return failed(
                result?.message ||
                'לא נמצאה התאמה בתאריך שנבחר.'
            );
        }

        const earlier =
            result.earlier_approved_children ?? [];

        if (earlier.length) {

            const confirmed = await this.ui.confirm({
                title: 'יש בקשות שקודמות בתור',

                message:
                    earlier.length === 1
                        ? 'נמצא ילד אחד שהוריו אישרו הצעה לאותה משבצת וקודם בתור.'
                        : `נמצאו ${earlier.length} ילדים שהוריהם אישרו הצעה לאותה משבצת וקודמים בתור.`,

                queuePrecedence: earlier.map(child => ({
                    childName:
                        child.child_name ||
                        'ילד/ה ללא שם',

                    priority: child.priority,
                    queuePosition: child.queue_position,
                    reason: child.reason
                })),

                question:
                    'האם להמשיך לשיבוץ למרות הקדימות בתור?',

                okText: 'המשך לשיבוץ',
                cancelText: 'ביטול',
                showCancel: true
            });

            if (!confirmed || signal.aborted) {
                return failed(
                    'בדיקת הקדימות בתור לא אושרה.'
                );
            }
        }

        return {
            ok: true,
            message: null,
            candidate: result.candidate,
            confirmedEarlierRequestIds:
                earlier.map(child => child.request_id)
        };
    }

    private openQuickAppointment(
        candidate: MatchingBookingCandidate,
        childId: string,
        instructorName: string,
        offerContext?: {
            offerId: string;
            confirmedEarlierRequestIds: string[];
            replaceOfferStartDate?: (
                newDate: string
            ) => Promise<void>;
        },
        seriesCheck?: ExistingSeriesCheckResult
    ): Observable<boolean> {
        return new Observable<boolean>(subscriber => {
            const overlayRef = this.overlay.create({
                positionStrategy: this.overlay.position().global()
                    .centerHorizontally()
                    .centerVertically(),
                scrollStrategy: this.overlay.scrollStrategies.block(),
                hasBackdrop: false,
                width: '100vw',
                height: '100dvh',
                panelClass: 'quick-booking-overlay-panel'
            });

            subscriber.add(() => overlayRef.dispose());
            const validationController = new AbortController();

            subscriber.add(() => validationController.abort());

            const componentRef = overlayRef.attach(
                new ComponentPortal(QuickAppointmentComponent)
            );

            componentRef.setInput('date', candidate.series_start_date);
            componentRef.setInput('startTime', candidate.start_time);
            componentRef.setInput('endTime', candidate.end_time);
            componentRef.setInput('instructorId', candidate.instructor_id);
            componentRef.setInput('instructorName', instructorName);
            componentRef.setInput('matchingPrefill', {
                requestId: candidate.request_id,
                childId,
                ridingTypeId: candidate.riding_type_id,
                ridingTypeName: candidate.riding_type,
                slotKind: candidate.initial_slot_kind,
                originalStartDate: candidate.series_start_date,
                existingSeriesEndDate:
                    seriesCheck?.existing_series_end_date ?? null,
                minStartDate:
                    seriesCheck?.min_start_date ?? null,
                requiresStartDateChange:
                    seriesCheck?.can_change_start_date === true,

                confirmPriorityForDate: offerContext
                    ? undefined
                    : (newDate: string) =>
                        this.confirmQueuePriority(
                            dbTenant(),
                            {
                                ...candidate,
                                series_start_date: newDate
                            },
                            validationController.signal
                        ),

                validateOfferStartDate: offerContext
                    ? (newDate: string) =>
                        this.validateParentOfferStartDate(
                            offerContext.offerId,
                            newDate,
                            validationController.signal
                        )
                    : undefined,
                ...(offerContext ?? {})
            });

            let saved = false;

            subscriber.add(componentRef.instance.saved.subscribe(() => {
                saved = true;
            }));

            subscriber.add(componentRef.instance.close.subscribe(() => {
                subscriber.next(saved);
                subscriber.complete();

                if (saved) {
                    void this.ui.alert(
                        'השיבוץ נשמר ובקשת ההמתנה הוסרה.',
                        'השיבוץ הושלם'
                    );
                }
            }));
        });
    }
}