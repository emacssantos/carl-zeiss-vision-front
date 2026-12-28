import { Component, computed, effect, inject, signal } from '@angular/core';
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
};

const emptyForm: ProductForm = {
  name: '',
  description: '',
  price: '',
  typeId: '',
  stock: '0',
};

interface StockAdjustment {
  productId: number;
  productName: string;
  type: 'add' | 'decrement';
};

/**
 * Main inventory screen. Derives table data, stock totals, and dialog state
 * from ApiService signals. Supports list, search by name, stock-range filter,
 * inline add/edit product form, delete confirmation, and stock adjustments.
 */
@Component({
  selector: 'app-inventory-page',
  imports: [FormsModule, AppButtonComponent, AppInputComponent, AppSelectComponent, AppGridComponent],
  templateUrl: './inventory-page.html',
  styleUrls: ['./inventory-page.scss'],
})
export class InventoryPage {
  private readonly api = inject(ApiService);

  protected readonly products = computed(() => this.api.productsData()?.products ?? []);
  protected readonly productTypesLookup = computed(() => this.api.productsData()?.productTypesLookup ?? {});
  protected readonly productCount = computed(() => this.products().length);
  protected readonly totalStock = computed(() =>
    this.products().reduce((sum, p) => sum + (p.stockQuantity ?? 0), 0),
  );
  protected readonly loading = computed(() => this.api.productsLoading());
  protected readonly validationError = signal('');
  protected readonly errorMessage = computed(() => {
    if (this.validationError()) return this.validationError()!;
    const m = this.api.mutationError();
    if (m) return this.formatError(m);
    const p = this.api.productsError();
    if (p) return this.formatError(p);
    const pr = this.api.productError();
    if (pr) return this.formatError(pr);
    return '';
  });
  protected readonly saving = computed(() => this.api.mutationLoading());

  protected readonly productTypeOptions = signal<{ value: string; label: string }[]>([]);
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

  constructor() {
    this.api.getProducts();
    this.api.getProductTypes();

    effect(() => {
      const types = this.api.productTypesData();
      if (types) {
        this.productTypeOptions.set(
          (types ?? []).map(type => ({ value: String(type.id), label: type.name })),
        );
      }
    });

    effect(() => {
      const fetched = this.api.productData();
      if (fetched) {
        this.form = {
          name: fetched.name ?? '',
          description: fetched.description ?? '',
          price: String(fetched.price ?? ''),
          typeId: String(fetched.productTypeId ?? ''),
          stock: String(fetched.stockQuantity ?? 0),
        };
        this.editingProduct.set(fetched);
        this.showProductDialog.set(true);
      }
    });

    effect(() => {
      if (this.api.mutationSuccess()) {
        this.showProductDialog.set(false);
        this.editingProduct.set(null);
        this.showStockDialog.set(false);
        this.stockAdjustment.set(null);
        this.pendingDeleteId.set(null);
        this.pendingDeleteName.set('');
        this.validationError.set('');
        this.loadProducts();
      }
    });
  }

  protected loadProducts(): void {
    this.api.getProducts();
  }

  protected onSearch(): void {
    const query = this.searchQuery.trim();
    if (!query) {
      this.loadProducts();
      return;
    }
    this.api.searchProducts(query);
  }

  protected onFilterByStock(): void {
    const min = this.stockMin === '' ? null : Number(this.stockMin);
    const max = this.stockMax === '' ? null : Number(this.stockMax);

    if (min === null && max === null) {
      this.loadProducts();
      return;
    }
    if ((min !== null && (!Number.isFinite(min) || min < 0)) || (max !== null && (!Number.isFinite(max) || max < 0))) {
      this.validationError.set('Stock bounds must be non-negative numbers.');
      return;
    }
    if (min !== null && max !== null && min > max) {
      this.validationError.set('Minimum stock cannot exceed maximum stock.');
      return;
    }
    this.api.getByStockRange(min ?? 0, max ?? Number.MAX_SAFE_INTEGER);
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
    this.validationError.set('');
    this.showProductDialog.set(true);
  }

  protected openEditDialog(product: ProductListItemResponse): void {
    this.validationError.set('');
    this.api.getProductById(product.id, { includeProductType: true, includeProductInventory: true });
  }

  protected closeProductDialog(): void {
    this.showProductDialog.set(false);
    this.editingProduct.set(null);
    this.validationError.set('');
  }

  protected onProductSubmit(): void {
    const name = this.form.name.trim();
    const price = Number(this.form.price);
    const typeId = Number(this.form.typeId);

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

    if (this.editingProduct() !== null) {
      const editing = this.editingProduct()!;
      this.api.updateProduct(editing.id, {
        name,
        description: this.form.description.trim() || null,
        price,
        productTypeId: typeId,
      });
    } else {
      const stock = Number(this.form.stock);
      if (!Number.isInteger(stock) || stock < 0) {
        this.validationError.set('Initial stock must be a whole number of zero or more.');
        return;
      }
      this.api.createProduct({
        name,
        description: this.form.description.trim() || null,
        price,
        productTypeId: typeId,
        initialStock: stock,
      });
    }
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
    this.api.deleteProduct(id);
  }

  protected openStockDialog(product: ProductListItemResponse, type: 'add' | 'decrement'): void {
    this.stockAdjustment.set({ productId: product.id, productName: product.name, type });
    this.stockQuantity = '1';
    this.validationError.set('');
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
      this.validationError.set('Enter a positive whole number.');
      return;
    }
    if (adjustment.type === 'add') {
      this.api.addToStock(adjustment.productId, quantity);
    } else {
      this.api.decrementStock(adjustment.productId, quantity);
    }
  }

  protected formatPrice(value: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  }

  private formatError(err: { status?: number; message?: string }): string {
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
}
