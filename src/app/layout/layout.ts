import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterModule } from '@angular/router';
import { HeaderComponent } from '../shared/header/header';
import { SliderComponent } from '../shared/slider/slider';
import { AccessibilityComponent } from '../pages/accessibility/accessibility.component';
import { PrivacyPolicyComponent } from '../pages/privacy-policy/privacy-policy.component';
import {
  MatDialog,
  MatDialogRef,
  MatDialogState
} from '@angular/material/dialog';
import { ParentOffersService } from '../services/parent-offers.service';
import { ParentOffersDialogComponent } from
  '../parent-offers/parent-offers-dialog/parent-offers-dialog.component';
import {
  ensureTenantContextReady,
  getCurrentFarmMetaSync,
  getSupabaseClient
} from '../services/supabaseClient.service';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { UiTipDirective } from '../shared/directives/ui-tip.directive';
import { AssistantHost } from '../assistant/host';
import { runtime } from '../services/runtime';


@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [AssistantHost, UiTipDirective, CommonModule, RouterModule, HeaderComponent, SliderComponent, AccessibilityComponent, PrivacyPolicyComponent],
  templateUrl: './layout.html',
  styleUrls: ['./layout.scss']
})
export class LayoutComponent implements OnDestroy {
  // Opt-in for this layout lifetime. The fragment confers no permission.
  readonly assistantPilot = location.hash === '#smart-ai' ||
    (runtime('ASSISTANT_LOCAL') === 'true' && ['localhost','127.0.0.1'].includes(location.hostname));
  menuCollapsed = false; // פתוח כברירת מחדל
  hoveringMenu = false;

  private readonly MQ = window.matchMedia('(max-width: 1023.98px)');

  private touchStartX = 0;
  private touchStartY = 0;
  private tracking = false;

  isAccessibilityOpen = false;
  isPrivacyOpen = false;

  private parentOffersChannel: RealtimeChannel | null = null;

  private parentOffersClient:
    ReturnType<typeof getSupabaseClient> | null = null;

  private parentOffersDialogRef:
    MatDialogRef<ParentOffersDialogComponent> | null = null;

  private destroyed = false;
  private parentOffersRefreshSequence = 0;

  openAccessibilityModal(): void {
    this.isAccessibilityOpen = true;
    document.body.style.overflow = 'hidden';
  }

  closeAccessibilityModal(): void {
    this.isAccessibilityOpen = false;
    document.body.style.overflow = '';
  }

  openPrivacyModal(): void {
    this.isPrivacyOpen = true;
    document.body.style.overflow = 'hidden';
  }

  closePrivacyModal(): void {
    this.isPrivacyOpen = false;
    document.body.style.overflow = '';
  }

  constructor(
    private router: Router,
    private dialog: MatDialog,
    private parentOffersService: ParentOffersService
  ) { }


  ngOnInit(): void {
    const apply = () => {
      if (this.MQ.matches) {
        this.menuCollapsed = true;
      } else {
        this.menuCollapsed = false;
      }
    };

    apply();
    this.MQ.addEventListener?.('change', apply);

    if (
      this.router.url === '/parent' ||
      this.router.url.startsWith('/parent/')
    ) {
      void this.listenToParentOffers();
    }
  }


  private async listenToParentOffers(): Promise<void> {
    try {
      await ensureTenantContextReady();

      if (this.destroyed || this.parentOffersChannel) return;

      const farm = getCurrentFarmMetaSync();
      const schema = farm?.schema_name;

      if (!schema) {
        throw new Error('Parent offers: farm schema not found');
      }

      const client = getSupabaseClient();

      this.parentOffersClient = client;

      this.parentOffersChannel = client
        .channel(`parent-offers-layout-${schema}`)
        .on('postgres_changes', {
          event: '*',
          schema,
          table: 'parent_lesson_offers'
        }, () => {
          void this.openPendingParentOffers();
        })
        .subscribe((status, error) => {
          if (this.destroyed) return;

          if (status === 'SUBSCRIBED') {
            void this.openPendingParentOffers();
          }

          if (
            status === 'CHANNEL_ERROR' ||
            status === 'TIMED_OUT'
          ) {
            console.error(
              'Parent offers realtime error:',
              error
            );
          }
        });

    } catch (error) {
      console.error('Could not listen to parent offers:', error);
    }

    if (!this.destroyed) {
      void this.openPendingParentOffers();
    }
  }

  private async openPendingParentOffers(): Promise<void> {
    if (this.destroyed) return;

    const sequence = ++this.parentOffersRefreshSequence;

    try {
      const offers =
        await this.parentOffersService.loadPendingOffers();

      if (
        this.destroyed ||
        sequence !== this.parentOffersRefreshSequence
      ) {
        return;
      }

      // אם החלון כבר פתוח - מעדכנים אותו בלבד
      if (this.parentOffersDialogRef) {
        if (
          this.parentOffersDialogRef.getState() ===
          MatDialogState.OPEN
        ) {
          this.parentOffersDialogRef.componentInstance
            .updateOffers(offers);
        }

        return;
      }

      if (offers.length === 0) return;

      const ref = this.dialog.open(
        ParentOffersDialogComponent,
        {
          width: '540px',
          maxWidth: 'calc(100vw - 24px)',
          maxHeight: 'calc(100dvh - 24px)',
          disableClose: true,
          direction: 'rtl',
          autoFocus: false,
          restoreFocus: true,
          data: offers
        }
      );

      this.parentOffersDialogRef = ref;

      ref.afterClosed().subscribe(() => {
        if (this.parentOffersDialogRef === ref) {
          this.parentOffersDialogRef = null;
        }

        if (!this.destroyed) {
          void this.openPendingParentOffers();
        }
      });

    } catch (error) {
      console.error(
        'Failed loading pending parent offers:',
        error
      );
    }
  }



  onCollapsedChange(v: boolean) {
    this.menuCollapsed = v;
  }

  openFromHover() {
    if (this.MQ.matches) return;
    this.menuCollapsed = false;
  }

  closeFromHover() {
    if (this.MQ.matches) return;
    setTimeout(() => {
      if (!this.hoveringMenu) this.menuCollapsed = true;
    }, 120);
  }

  onTouchStart(e: TouchEvent) {
    if (!this.MQ.matches) return;

    const t = e.touches[0];
    this.touchStartX = t.clientX;
    this.touchStartY = t.clientY;

    const edgePx = 24;
    const w = window.innerWidth;
    this.tracking = (this.touchStartX >= (w - edgePx));
  }

  onTouchMove(e: TouchEvent) {
    if (!this.MQ.matches || !this.tracking) return;

    const t = e.touches[0];
    const dx = t.clientX - this.touchStartX;
    const dy = t.clientY - this.touchStartY;

    if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) {
      this.tracking = false;
      return;
    }

    if (dx < -40) {
      this.menuCollapsed = false;
      this.tracking = false;
    }
  }

  onTouchEnd() {
    this.tracking = false;
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.parentOffersRefreshSequence++;

    if (
      this.parentOffersChannel &&
      this.parentOffersClient
    ) {
      void this.parentOffersClient.removeChannel(
        this.parentOffersChannel
      );

      this.parentOffersChannel = null;
      this.parentOffersClient = null;
    }

    this.parentOffersDialogRef?.close();
    this.parentOffersDialogRef = null;
  }
}
