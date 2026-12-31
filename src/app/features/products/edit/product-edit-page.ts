import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { ApiService } from '../../../core/api/api.service';
import { AppButtonComponent } from '../../../common/button/button';
import { AppInputComponent } from '../../../common/input/input';
import { AppSelectComponent } from '../../../common/select/select';

/**
 * Dedicated "Edit product" screen at route /products/:id/edit.
 * Loads the product via GET /api/products/{id}, pre-fills the form, then
 * submits changes via PUT /api/products/{id} and returns to inventory.
 */
@Component({
  selector: 'app-product-edit-page',
  imports: [FormsModule, AppButtonComponent, AppInputComponent, AppSelectComponent],
  templateUrl: './product-edit-page.html',
  styleUrls: ['./product-edit-page.scss'],
})
export class ProductEditPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly productId = Number(this.route.snapshot.paramMap.get('id'));

  protected readonly name = signal('');
  protected readonly description = signal('');
  protected readonly price = signal('');
  protected readonly typeId = signal('');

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
    const err = this.api.mutationError() ?? this.api.productError();
    if (err) {
      return err.message || 'The product could not be updated. Please review the values and try again.';
    }
    return '';
  });

  constructor() {
    this.api.getProductTypes();
    if (Number.isFinite(this.productId) && this.productId > 0) {
      this.api.getProductById(this.productId, { includeProductType: true, includeProductInventory: true });
    }

    effect(() => {
      const product = this.api.productData();
      if (product && product.id === this.productId) {
        this.name.set(product.name ?? '');
        this.description.set(product.description ?? '');
        this.price.set(String(product.price ?? ''));
        this.typeId.set(String(product.productTypeId ?? ''));
      }
    });

    effect(() => {
      if (this.submitted() && this.api.mutationSuccess()) {
        void this.router.navigate(['/inventory']);
      }
    });
  }

  protected onSubmit(): void {
    const name = this.name().trim();
    const price = Number(this.price());
    const typeId = Number(this.typeId());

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

    this.validationError.set('');
    this.submitted.set(true);
    this.api.updateProduct(this.productId, {
      name,
      description: this.description().trim() || null,
      price,
      productTypeId: typeId,
    });
  }

  protected cancel(): void {
    void this.router.navigate(['/inventory']);
  }
}
