import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Reusable button with primary, outline, and danger variants, a loading state,
 * and a disabled state. The visible label is projected via content:
 * `<app-button>Save</app-button>`.
 */
@Component({
  selector: 'app-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './button.html',
  styleUrls: ['./button.scss'],
})
export class AppButtonComponent {
  readonly variant = input<'primary' | 'outline' | 'danger'>('primary');
  readonly type = input<'submit' | 'button'>('submit');
  readonly loading = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly compact = input<boolean>(false);
}
