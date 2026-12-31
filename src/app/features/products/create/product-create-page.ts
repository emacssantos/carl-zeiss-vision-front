import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { ApiService } from '../../../core/api/api.service';
import { AppButtonComponent } from '../../../common/button/button';
import { AppInputComponent } from '../../../common/input/input';
import { AppSelectComponent } from '../../../common/select/select';

/**
 * Dedicated "Add product" screen. Submits a new product via
 * POST /api/products and returns to the inventory on success.
 */
@Component({
  selector: 'app-product-create-page',
  imports: [FormsModule, AppButtonComponent, AppInputComponent, AppSelectComponent],
  templateUrl: './product-create-page.html',
  styleUrls: ['./product-create-page.scss'],
})
export class ProductCreatePage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected name = '';
  protected description = '';
  protected price = '';
  protected typeId = '';
  protected initialStock = '0';

  protected readonly validationError = signal('');
  protected readonly submitted = signal(false);
  protected readonly productTypeOptions = computed(() => {
    const types = this.api.productTypesData();
    return (types ?? []).map(type => ({ value: String(type.id), label: type.name }));
  });
  protected readonly saving = computed(() => this.api.mutationLoading());
  protected readonly errorMessage = computed(() => {
    if (this.validationError()) {
      return this.validationError();
    }
    const err = this.api.mutationError();
    if (err) {
      return err.message || 'The product could not be created. Please review the values and try again.';
    }
    return '';
  });

  constructor() {
    this.api.getProductTypes();

    effect(() => {
      if (this.submitted() && this.api.mutationSuccess()) {
        void this.router.navigate(['/inventory']);
      }
    });
  }

  protected onSubmit(): void {
    const name = this.name.trim();
    const price = Number(this.price);
    const typeId = Number(this.typeId);
    const initialStock = Number(this.initialStock);

    if (!name) {
      this.validationError.set('Product name is required.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      this.validationError.set('Enter a valid non-negative price.');
      return;
    }
    if (!Number.isInteger(typeId) || typeId <= 0) {
      this.validationError.set('Choose a product type.');
      return;
    }
    if (!Number.isInteger(initialStock) || initialStock < 0) {
      this.validationError.set('Initial stock must be a whole number of zero or more.');
      return;
    }

    this.validationError.set('');
    this.submitted.set(true);
    this.api.createProduct({
      name,
      description: this.description.trim() || null,
      price,
      productTypeId: typeId,
      initialStock,
    });
  }

  protected cancel(): void {
    void this.router.navigate(['/inventory']);
  }
}
