import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Reusable button with primary, outline, and danger variants, a loading state,
 * and a disabled state. The visible label is projected via content:
 * `<app-button>Save</app-button>`.
 */
@Component({
  selector: 'app-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 48px;
      padding: 0 18px;
      border: none;
      border-radius: 5px;
      font: inherit;
      font-size: 14px;
      font-weight: 650;
      cursor: pointer;
      transition: background-color 150ms ease, transform 150ms ease;
    }
    button:focus-visible {
      outline: 3px solid rgb(8 120 185 / 30%);
      outline-offset: 3px;
    }
    button:disabled {
      background: #aab9c3;
      cursor: not-allowed;
      transform: none;
    }
    button:hover:not(:disabled) {
      transform: translateY(-1px);
    }
    .primary {
      background: #0878b9;
      color: #fff;
    }
    .primary:hover:not(:disabled) {
      background: #056aa6;
    }
    .outline {
      border: 1px solid #0878b9;
      color: #0878b9;
      background: transparent;
    }
    .outline:hover:not(:disabled) {
      background: #e6f3fb;
    }
    .outline:disabled {
      background: transparent;
      border-color: #aab9c3;
      color: #aab9c3;
    }
    .danger {
      background: #d9534f;
      color: #fff;
    }
    .danger:hover:not(:disabled) {
      background: #c9302c;
    }
    .spinner {
      width: 14px;
      height: 14px;
      border: 2px solid rgb(255 255 255 / 35%);
      border-top-color: currentColor;
      border-radius: 50%;
      animation: app-button-spin 0.8s linear infinite;
    }
    @keyframes app-button-spin {
      to {
        transform: rotate(360deg);
      }
    }
  `,
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [class]="variant()"
      [attr.aria-busy]="loading() || null"
    >
      @if (loading()) {
        <span class="spinner" aria-hidden="true"></span>
      }
      <ng-content />
    </button>
  `,
})
export class AppButtonComponent {
  readonly variant = input<'primary' | 'outline' | 'danger'>('primary');
  readonly type = input<'submit' | 'button'>('submit');
  readonly loading = input<boolean>(false);
  readonly disabled = input<boolean>(false);
}