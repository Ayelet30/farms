import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-button-loading-content',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="button-content">

      <span
        class="button-label"
        [class.is-hidden]="busy"
        aria-hidden="true">

        <span
          *ngIf="showRefreshIcon"
          class="button-refresh-icon">

          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round">

            <path
              d="M21 12a9 9 0 1 1-9-9c2.5 0 4.8 1 6.5 2.7L21 8" />

            <path d="M21 3v5h-5" />

          </svg>

        </span>

        <span *ngIf="label">{{ label }}</span>

      </span>

      <span
  class="button-spinner"
  [class.is-visible]="busy"
  aria-hidden="true">

  <svg
    width="21"
    height="21"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2.4"
    stroke-linecap="round">

    <path d="M12 3v3" opacity="1" />

    <path d="M18.36 5.64l-2.12 2.12"
          opacity=".9" />

    <path d="M21 12h-3" opacity=".8" />

    <path d="M18.36 18.36l-2.12-2.12"
          opacity=".65" />

    <path d="M12 21v-3" opacity=".5" />

    <path d="M5.64 18.36l2.12-2.12"
          opacity=".35" />

    <path d="M3 12h3" opacity=".2" />

    <path d="M5.64 5.64l2.12 2.12"
          opacity=".1" />

  </svg>

</span>

    </span>
  `,
  styles: [`
    :host {
      display: inline-grid;
      white-space: nowrap;
      vertical-align: middle;
    }

    .button-content {
      display: inline-grid;
      place-items: center;
    }

    .button-content > span {
      grid-area: 1 / 1;
    }

    .button-label {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }

    .button-label.is-hidden {
      visibility: hidden;
    }

    .button-refresh-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.2);
      flex-shrink: 0;
    }

    .button-spinner {
  display: none;
  width: 21px;
  height: 21px;
  line-height: 0;
}

.button-spinner.is-visible {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.button-spinner svg {
  display: block;
  animation: button-spin 0.85s linear infinite;
}

    @keyframes button-spin {
      to {
        transform: rotate(360deg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
  .button-spinner svg {
    animation: none;
  }
}
  `]
})
export class ButtonLoadingContentComponent {
  @Input() busy = false;
  @Input() label = 'שיבוץ';
  @Input() showRefreshIcon = false;
}