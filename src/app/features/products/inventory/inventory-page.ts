import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../../core/api/api.service';
import { ProductListItemResponse, ProductTypeResponse } from '../../../core/models/product.models';

import { AppButtonComponent } from '../../../common/button/button';
import { AppInputComponent } from '../../../common/input/input';
import { AppSelectComponent } from '../../../common/select/select';
import { AppGridComponent, GridColumn } from '../../../common/grid/grid';

interface ProductForm {
  name: string;
  description: string;
  price: string;
  typeId: string;
  stock: string;
}

interface StockAdjustment {
  productId: number;
  productName: string;
  type: 'add' | 'decrement';
}

const emptyForm: ProductForm = {
  name: '',
  description: '',
  price: '',
  typeId: '',
  stock: '0',
};

/**
 * Product inventory page. Lists products with their available stock and
 * provides search, stock-range filtering, create/edit, delete, and
 * add/decrement stock actions against the Carl Zeiss Vision API.
 */
@Component({
  selector: 'app-inventory-page',
  imports: [FormsModule, AppButtonComponent, AppInputComponent, AppSelectComponent, AppGridComponent],
  templateUrl: './inventory-page.html',
  styleUrls: ['./inventory-page.scss'],
})
export class InventoryPage {
  private readonly api = inject(ApiService);

  protected readonly products = signal<ProductListItemResponse[]>([]);
  protected readonly productTypesLookup = signal<Record<number, ProductTypeResponse>>({});
  protected readonly productTypeOptions = signal<{ value: string; label: string }[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly showProductDialog = signal(false);
  protected readonly editingProduct = signal<ProductListItemResponse | null>(null);
  protected readonly pendingDeleteId = signal<number | null>(null);
  protected readonly pendingDeleteName = signal('');
  protected readonly showStockDialog = signal(false);
  protected readonly stockAdjustment = signal<StockAdjustment | null>(null);

  protected searchQuery = '';
  protected stockMin = '';
  protected stockMax = '';
  protected stockQuantity = '1';
  protected form: ProductForm = { ...emptyForm };

  protected readonly columns = computed<GridColumn[]>(() => [
    { key: 'id', header: 'ID', cellText: row => String(row.id).padStart(6, '0') },
    { key: 'name', header: 'Name', cellText: row => row.name ?? '' },
    { key: 'type', header: 'Type', cellText: row => this.productTypesLookup()[row.productTypeId]?.name ?? '—' },
    { key: 'price', header: 'Price', cellText: row => this.formatPrice(row.price ?? 0) },
    { key: 'stock', header: 'Stock', cellText: row => String(row.stockQuantity ?? 0) },
  ]);

  protected readonly productCount = computed(() => this.products().length);
  protected readonly totalStock = computed(() =>
    this.products().reduce((sum, p) => sum + (p.stockQuantity ?? 0), 0),
  );

  constructor() {
    this.loadProducts();
    this.loadProductTypes();
  }

  protected loadProducts(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.api.getProducts().subscribe({
      next: response => {
        this.products.set(response.products ?? []);
        this.productTypesLookup.set(response.productTypesLookup ?? {});
        this.loading.set(false);
      },
      error: err => {
        this.errorMessage.set(this.formatError(err));
        this.loading.set(false);
      },
    });
  }

  protected onSearch(): void {
    const query = this.searchQuery.trim();
    if (!query) {
      this.loadProducts();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');
    this.api.searchProducts(query).subscribe({
      next: response => {
        this.products.set(response.products ?? []);
        this.productTypesLookup.set(response.productTypesLookup ?? {});
        this.loading.set(false);
      },
      error: err => {
        this.errorMessage.set(this.formatError(err));
        this.loading.set(false);
      },
    });
  }

  protected onFilterByStock(): void {
    const min = this.stockMin === '' ? null : Number(this.stockMin);
    const max = this.stockMax === '' ? null : Number(this.stockMax);

    if (min === null && max === null) {
      this.loadProducts();
      return;
    }
    if ((min !== null && (!Number.isFinite(min) || min < 0)) || (max !== null && (!Number.isFinite(max) || max < 0))) {
      this.errorMessage.set('Stock bounds must be non-negative numbers.');
      return;
    }
    if (min !== null && max !== null && min > max) {
      this.errorMessage.set('Minimum stock cannot exceed maximum stock.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');
    this.api.getByStockRange(min ?? 0, max ?? Number.MAX_SAFE_INTEGER).subscribe({
      next: response => {
        this.products.set(response.products ?? []);
        this.productTypesLookup.set(response.productTypesLookup ?? {});
        this.loading.set(false);
      },
      error: err => {
        this.errorMessage.set(this.formatError(err));
        this.loading.set(false);
      },
    });
  }

  protected clearFilters(): void {
    this.searchQuery = '';
    this.stockMin = '';
    this.stockMax = '';
    this.loadProducts();
  }

  protected openAddDialog(): void {
    this.form = { ...emptyForm };
    this.editingProduct.set(null);
    this.errorMessage.set('');
    this.showProductDialog.set(true);
  }

  protected openEditDialog(product: ProductListItemResponse): void {
    this.errorMessage.set('');
    this.api.getProductById(product.id, { includeProductType: true, includeProductInventory: true }).subscribe({
      next: fetched => {
        this.form = {
          name: fetched.name ?? '',
          description: fetched.description ?? '',
          price: String(fetched.price ?? ''),
          typeId: String(fetched.productTypeId ?? ''),
          stock: String(fetched.stockQuantity ?? 0),
        };
        this.editingProduct.set(fetched);
        this.showProductDialog.set(true);
      },
      error: err => this.errorMessage.set(this.formatError(err)),
    });
  }

  protected closeProductDialog(): void {
    this.showProductDialog.set(false);
    this.editingProduct.set(null);
  }

  protected onProductSubmit(): void {
    const name = this.form.name.trim();
    const price = Number(this.form.price);
    const typeId = Number(this.form.typeId);

    if (!name) {
      this.errorMessage.set('Product name is required.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      this.errorMessage.set('Enter a valid non-negative price.');
      return;
    }
    if (!Number.isInteger(typeId) || typeId <= 0) {
      this.errorMessage.set('Choose a product type.');
      return;
    }

    if (this.editingProduct() !== null) {
      this.updateProduct(name, price, typeId);
    } else {
      const stock = Number(this.form.stock);
      if (!Number.isInteger(stock) || stock < 0) {
        this.errorMessage.set('Initial stock must be a whole number of zero or more.');
        return;
      }
      this.createProduct(name, price, typeId, stock);
    }
  }

  private createProduct(name: string, price: number, typeId: number, stock: number): void {
    this.saving.set(true);
    this.errorMessage.set('');
    this.api
      .createProduct({
        name,
        description: this.form.description.trim() || null,
        price,
        productTypeId: typeId,
        initialStock: stock,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.closeProductDialog();
          this.loadProducts();
        },
        error: err => {
          this.saving.set(false);
          this.errorMessage.set(this.formatError(err));
        },
      });
  }

  private updateProduct(name: string, price: number, typeId: number): void {
    const editing = this.editingProduct();
    if (editing === null) {
      return;
    }
    this.saving.set(true);
    this.errorMessage.set('');
    this.api
      .updateProduct(editing.id, {
        name,
        description: this.form.description.trim() || null,
        price,
        productTypeId: typeId,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.closeProductDialog();
          this.loadProducts();
        },
        error: err => {
          this.saving.set(false);
          this.errorMessage.set(this.formatError(err));
        },
      });
  }

  protected confirmDelete(product: ProductListItemResponse): void {
    this.pendingDeleteId.set(product.id);
    this.pendingDeleteName.set(product.name);
  }

  protected cancelDelete(): void {
    this.pendingDeleteId.set(null);
    this.pendingDeleteName.set('');
  }

  protected deleteProduct(): void {
    const id = this.pendingDeleteId();
    if (id === null) {
      return;
    }
    this.saving.set(true);
    this.errorMessage.set('');
    this.api.deleteProduct(id).subscribe({
      next: () => {
        this.saving.set(false);
        this.cancelDelete();
        this.loadProducts();
      },
      error: err => {
        this.saving.set(false);
        this.errorMessage.set(this.formatError(err));
      },
    });
  }

  protected openStockDialog(product: ProductListItemResponse, type: 'add' | 'decrement'): void {
    this.stockAdjustment.set({ productId: product.id, productName: product.name, type });
    this.stockQuantity = '1';
    this.errorMessage.set('');
    this.showStockDialog.set(true);
  }

  protected closeStockDialog(): void {
    this.showStockDialog.set(false);
    this.stockAdjustment.set(null);
  }

  protected adjustStock(): void {
    const adjustment = this.stockAdjustment();
    if (adjustment === null) {
      return;
    }
    const quantity = Number(this.stockQuantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      this.errorMessage.set('Enter a positive whole number.');
      return;
    }
    this.saving.set(true);
    this.errorMessage.set('');
    const request =
      adjustment.type === 'add'
        ? this.api.addToStock(adjustment.productId, quantity)
        : this.api.decrementStock(adjustment.productId, quantity);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeStockDialog();
        this.loadProducts();
      },
      error: err => {
        this.saving.set(false);
        this.errorMessage.set(this.formatError(err));
      },
    });
  }

  protected formatPrice(value: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  }

  private formatError(err: unknown): string {
    const apiError = err as { status?: number; message?: string };
    if (apiError?.status === 401) {
      return 'Your session has expired. Please sign in again.';
    }
    if (apiError?.status === 404) {
      return apiError.message || 'Product not found.';
    }
    if (apiError?.status === 400 || apiError?.status === 409 || apiError?.status === 422) {
      return apiError.message || 'The submitted values are invalid.';
    }
    return apiError?.message || 'An unexpected error occurred. Please try again.';
  }

  private loadProductTypes(): void {
    this.api.getProductTypes().subscribe({
      next: types => {
        this.productTypeOptions.set(
          (types ?? []).map(type => ({ value: String(type.id), label: type.name })),
        );
      },
      error: () => {
        // Product-type names also arrive with each product list response;
        // failing to preload the options alone is not fatal.
      },
    });
  }
}
