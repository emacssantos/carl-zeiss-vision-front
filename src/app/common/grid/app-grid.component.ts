import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Render a simple table grid from rows + columns. */
@Component({
  selector: 'app-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .table-wrap { overflow-x: auto; }
    table.data-table { width: 100%; border-collapse: collapse; min-width: 320px; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #e3e8ec; }
    th { background: #092d4a; color: #fff; font-weight: 700; }
    tr:hover td { background: #f9fafb; }
    td.id-cell { font-family: ui-monospace, SFMono-Regular, monospace; }
  `,
  template: `
    <div class="table-wrap" role="region" aria-label="Products table">
      <table class="data-table">
        <thead>
          <tr>
            @for (col of columns(); track col.key) {
              <th>{{ col.header }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @if (items().length > 0) {
            @for (row of items(); track row.id) {
              <tr>
                @for (col of columns(); track col.key) {
                  <td [class]="col.cellClass(row)">
                    {{ col.cellText(row) }}
                  </td>
                }
              </tr>
            }
          } @else {
            <tr><td colspan="{{ columns().length }}" class="empty-cell">No products found.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class AppGridComponent {
  readonly columns = input<{ key: string; header: string }[]>([]);
  readonly items = input<any[]>([]);
  readonly emptyText = input('No items found.');
}