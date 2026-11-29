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
      box-sizing: border-box;
      width: 15px;
      height: 15px;
      border: 2px solid currentColor;
      border-left-color: transparent;
      border-radius: 50%;
    }

    .button-spinner.is-visible {
      display: inline-block;
      animation: button-spin 0.7s linear infinite;
    }

    @keyframes button-spin {
      to {
        transform: rotate(360deg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .button-spinner.is-visible {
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