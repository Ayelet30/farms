import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-booking-button-content',
  standalone: true,
  template: `
    <span class="booking-content">

      <span [class.is-hidden]="busy"
        aria-hidden="true">
        שיבוץ
      </span>

      <span class="booking-spinner"
        [class.is-visible]="busy"
        aria-hidden="true">
      </span>

    </span>
  `,
  styles: [`
    :host {
      display: inline-grid;
      white-space: nowrap;
    }

    .booking-content {
      display: inline-grid;
      place-items: center;
    }

    .booking-content > span {
      grid-area: 1 / 1;
    }

    .is-hidden {
      visibility: hidden;
    }

    .booking-spinner {
      display: none;
      box-sizing: border-box;
      width: 15px;
      height: 15px;
      border: 2px solid currentColor;
      border-left-color: transparent;
      border-radius: 50%;
    }

    .booking-spinner.is-visible {
      display: inline-block;
      animation: booking-spin 0.7s linear infinite;
    }

    @keyframes booking-spin {
      to {
        transform: rotate(360deg);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .booking-spinner.is-visible {
        animation: none;
      }
    }
  `]
})
export class BookingButtonContentComponent {
  @Input() busy = false;
}