import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject, signal, EventEmitter, Input, Output } from '@angular/core';
import {
    MatchingService,
    SavedRequestMatchingRun,
    WeeklyMatchingCandidate,
    RequestParentOffer
} from '../../../../services/matching.service';
import { UiDialogService } from '../../../../services/ui-dialog.service';
import { ensureTenantContextReady, getSupabaseClient } from '../../../../services/legacy-compat';
import { SupabaseTenantService } from '../../../../services/supabase-tenant.service';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { LoadingPanelComponent } from '../../../../shared/components/loading-panel/loading-panel.component';
import { MatchingSkipsComponent } from '../matching-skips.component';
// כפתורי פעולה (שיבוץ / שליחת הצעה) — לא כפתורי רענון
import { ButtonLoadingContentComponent } from '../button-loading-content/button-loading-content.component';
export interface RequestMatchingDialogData {
    requestId: string;
    childName: string;
    instructors: { id_number: string; name: string }[];
}

@Component({
    selector: 'app-request-matching-dialog',
    standalone: true,
    imports: [ButtonLoadingContentComponent,
        CommonModule,
        MatchingSkipsComponent,
        LoadingPanelComponent
    ],
    templateUrl: './request-matching-dialog.component.html',
    styleUrls: ['./request-matching-dialog.component.scss']

})
export class RequestMatchingDialogComponent implements OnInit, OnDestroy {
    @Input({ required: true }) data!: RequestMatchingDialogData;
    @Input() bookingChecking = false;
    @Input() bookingInProgress = false;
    @Output() readonly closed = new EventEmitter<void>();
    @Output() readonly bookingRequested = new EventEmitter<{
        candidate: WeeklyMatchingCandidate;
        button: HTMLButtonElement;
    }>();
    private readonly matchingService = inject(MatchingService);
    private readonly ui = inject(UiDialogService);
    private readonly tenantService = inject(SupabaseTenantService);
    private offersChannel: RealtimeChannel | null = null;
    private destroyed = false;
    private offersRefreshSequence = 0;

    readonly parentOffers = signal<RequestParentOffer[]>([]);
    readonly loadingParentOffers = signal(false);
    readonly parentOffersError = signal(false);
    readonly creatingOffer = signal(false);

    readonly activeOffer = () => {
        const offers = this.parentOffers();
        // אישור ההורה גובר על הצעה שעדיין ממתינה לתשובה.
        return offers.find(offer => offer.status === 'accepted' && offer.processing_status === 'pending')
            ?? offers.find(offer => offer.status === 'pending' && new Date(offer.expires_at).getTime() > Date.now())
            ?? null;
    };

    wasDeclined(candidate: WeeklyMatchingCandidate): boolean {
        return this.parentOffers().some(offer =>
            offer.status === 'declined' &&
            offer.series_start_date === candidate.series_start_date &&
            offer.instructor_id === candidate.instructor_id &&
            offer.start_time.slice(0, 5) === candidate.start_time.slice(0, 5) &&
            offer.end_time.slice(0, 5) === candidate.end_time.slice(0, 5) &&
            offer.riding_type_id === candidate.riding_type_id &&
            offer.slot_kind === candidate.initial_slot_kind
        );
    }

    private async refreshOffers(): Promise<void> {
        const sequence = ++this.offersRefreshSequence;
        this.loadingParentOffers.set(true);
        this.parentOffersError.set(false);
        try {
            const offers = await this.matchingService.loadRequestParentOffers(this.data.requestId);
            if (!this.destroyed && sequence === this.offersRefreshSequence) {
                this.parentOffers.set(offers);
            }
        } catch (error) {
            console.error('Could not load request parent offers:', error);
            if (!this.destroyed && sequence === this.offersRefreshSequence) {
                this.parentOffersError.set(true);
            }
        } finally {
            if (!this.destroyed && sequence === this.offersRefreshSequence) {
                this.loadingParentOffers.set(false);
            }
        }
    }

    async createOffer(candidate: WeeklyMatchingCandidate): Promise<void> {
        if (
            this.creatingOffer() || this.loading() || this.bookingInProgress ||
            this.loadingParentOffers() || this.parentOffersError() ||
            candidate.request_source !== 'internal' ||
            this.isExpired(candidate.series_start_date, candidate.start_time)
        ) return;

        this.creatingOffer.set(true);
        try {
            // מצב ההצעה נבדק מחדש לפני שהמזכירה מחליטה כיצד להמשיך.
            await this.refreshOffers();
            if (this.parentOffersError()) throw new Error('לא ניתן לבדוק את ההצעות הקיימות.');

            const offer = this.activeOffer();
            if (offer?.status === 'accepted') {
                await this.ui.alert('קיימת הצעה שההורה אישר וממתינה לטיפול. לא ניתן להחליף אותה.', 'הצעה מאושרת');
                return;
            }

            const preparedCandidate =
                await this.matchingService.prepareManualParentOffer(
                    candidate
                );

            if (!preparedCandidate || this.destroyed) {
                return;
            }

            candidate = preparedCandidate;

            const replace = offer?.status === 'pending';
            const confirmed = await this.ui.confirm({
                title: replace ? 'החלפת הצעה להורה' : 'יצירת הצעה להורה',
                message: (replace
                    ? 'לילד קיימת הצעה הממתינה לתשובת ההורה. ההצעה הקודמת תבוטל ותישמר בהיסטוריה.\n\n'
                    : '') +
                    `האם לשלוח הצעה עבור ${this.data.childName}?\n` +
                    `תאריך: ${candidate.series_start_date}\n` +
                    `שעה: \u2066${candidate.start_time.slice(0, 5)}–${candidate.end_time.slice(0, 5)}\u2069\n` +
                    `מדריך/ה: ${this.instructorName(candidate.instructor_id)}\n\n` +
                    'ההצעה תוצג להורה במערכת ותישלח גם התראה במייל בהתאם להגדרות ההתראות שלו.',
                okText: replace ? 'החלפת הצעה' : 'יצירת הצעה',
                cancelText: 'ביטול',
                showCancel: true
            });
            if (!confirmed) return;

            if (this.isExpired(candidate.series_start_date, candidate.start_time)) {
                throw new Error('מועד תחילת הסדרה כבר עבר.');
            }

            const result = replace
                ? await this.matchingService.replacePendingParentOffer(candidate)
                : await this.matchingService.createParentOffer(candidate);

            if (this.destroyed) return;

            await this.ui.alert(
                (
                    replace
                        ? 'ההצעה הקודמת בוטלה וההצעה החדשה נשמרה.'
                        : 'ההצעה נשמרה בהצלחה.'
                ) +
                '\n\n' +
                this.matchingService.parentOfferEmailMessage(result),
                'הצעה להורה'
            );

            if (!this.destroyed) {
                await this.refreshOffers();
            }
        } catch (error: unknown) {
            await this.ui.alert(
                typeof error === 'object' &&
                    error !== null &&
                    'message' in error &&
                    typeof error.message === 'string'
                    ? error.message
                    : 'לא ניתן ליצור את ההצעה.'
            );
        } finally {
            this.creatingOffer.set(false);
        }
    }

    readonly run = signal<SavedRequestMatchingRun | null>(null);
    readonly selectedCandidate = signal<WeeklyMatchingCandidate | null>(null);
    readonly loading = signal(false);
    readonly searching = signal(false);
    readonly checkingSavedRun = signal(false);
    readonly error = signal<string | null>(null);

    async ngOnInit(): Promise<void> {
        await this.loadRun(false);

        if (!this.destroyed) {
            await this.listenToParentOffers();
        }
    }

    private async listenToParentOffers(): Promise<void> {
        try {
            await ensureTenantContextReady();
            if (this.destroyed) return;

            const tenant = this.tenantService.requireTenant();
            const client = getSupabaseClient();
            if (tenant.accessToken) {
                await client.realtime.setAuth(tenant.accessToken);
            }
            if (this.destroyed) return;

            this.offersChannel = client
                .channel(`request-offers-${this.data.requestId}`)
                .on('postgres_changes', {
                    event: '*',
                    schema: tenant.schema,
                    table: 'parent_lesson_offers',
                    filter: `waitlist_entry_id=eq.${this.data.requestId}`
                }, () => void this.refreshOffers())
                .subscribe((status, error) => {
                    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
                        console.error('Request offers realtime error:', error);
                    }
                });
        } catch (error) {
            console.error('Could not listen to request offers:', error);
        }
    }

    ngOnDestroy(): void {
        this.destroyed = true;
        this.offersRefreshSequence++;
        if (this.offersChannel) {
            void getSupabaseClient().removeChannel(this.offersChannel);
            this.offersChannel = null;
        }
    }

    async loadRun(searchAgain: boolean): Promise<void> {
        if (this.loading()) return;

        this.loading.set(true);
        this.searching.set(searchAgain);
        this.checkingSavedRun.set(!searchAgain);
        this.error.set(null);

        try {
            await this.matchingService.loadFarmTimezone();
            await this.refreshOffers();

            const savedRun = searchAgain
                ? null
                : await this.matchingService.loadLatestRequestRun(this.data.requestId);

            this.checkingSavedRun.set(false);

            if (!savedRun) {
                this.searching.set(true);
            }

            const run = savedRun
                ?? await this.matchingService.searchAndSaveRequestRun(this.data.requestId);

            this.run.set(run);
            this.selectedCandidate.set(null);
        } catch (error: unknown) {
            const message =
                typeof error === 'object' && error !== null && 'message' in error
                    ? error.message
                    : null;

            this.error.set(
                typeof message === 'string' && message
                    ? message
                    : 'לא ניתן לטעון את ההתאמות. אפשר לנסות שוב.'
            );
        } finally {
            this.checkingSavedRun.set(false);
            this.searching.set(false);
            this.loading.set(false);
        }
    }


    isExpired(startDate: string, startTime: string): boolean {
        return this.matchingService.isExpired(startDate, startTime);
    }

    dayName(day: number): string {
        return ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'][day]
            ?? String(day);
    }

    instructorName(instructorId: string): string {
        return this.data.instructors.find(instructor => instructor.id_number === instructorId)?.name
            ?? instructorId;
    }
}