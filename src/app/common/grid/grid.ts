import { ChangeDetectionStrategy, Component, input, TemplateRef } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export interface GridColumn {
  key: string;
  header: string;
  /** Optional CSS class(es) for the cell, computed per row. */
  cellClass?: (row: any) => string;
  /** Optional text projection; defaults to row[key]. */
  cellText?: (row: any) => string;
}

/** Render a simple table grid from rows + columns. */
@Component({
  selector: 'app-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './grid.html',
  styleUrls: ['./grid.scss'],
  imports: [NgTemplateOutlet],
})
export class AppGridComponent {
  readonly columns = input<GridColumn[]>([]);
  readonly items = input<any[]>([]);
  readonly emptyText = input('No items found.');
  readonly actionsHeader = input('Actions');
  readonly actionsCell = input<TemplateRef<any> | null>(null);
}
