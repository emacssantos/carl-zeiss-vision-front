import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .card {
      border: 1px solid #e3e8ec;
      border-radius: 12px;
      background: #fff;
      box-shadow: 0 22px 65px rgb(22 48 69 / 8%);
      padding: 24px;
    }
  `,
  template: `
    <div class="card">
      <ng-content />
    </div>
  `,
})
export class AppCardComponent {}