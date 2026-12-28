import { Component, computed, inject } from '@angular/core';

import { ApiService } from '../../core/api/api.service';

/**
 * Reference screen for all product types. Shows the product-type list
 * from `GET /api/product-types` and can be used to select a type when
 * creating a product.
 */
@Component({
  selector: 'app-product-types-page',
  imports: [],
  templateUrl: './product-types-page.html',
  styleUrls: ['./product-types-page.scss'],
})
export class ProductTypesPage {
  private readonly api = inject(ApiService);

  protected readonly types = computed(() => this.api.productTypesData() ?? []);
  protected readonly loading = computed(() => this.api.productTypesLoading());
  protected readonly errorMessage = computed(() => {
    const err = this.api.productTypesError();
    if (err) {
      return err.message || 'Could not load product types.';
    }
    return '';
  });

  constructor() {
    this.api.getProductTypes();
  }
}
