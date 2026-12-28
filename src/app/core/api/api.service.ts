import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../environments';
import { AuthService } from '../auth/auth.service';
import { ApiError } from './api-error.model';
import { ProductListResponse, ProductResponse, CreateProductRequest, UpdateProductRequest, LoginResponse, ProductTypeResponse, ProductListQueryParams } from '../models/product.models';

/** RFC 7807 problem+json payload returned by the API on failures. */
interface ProblemDetails {
  status?: number;
  title?: string;
  detail?: string;
  extensions?: { code?: number | string; errorCode?: string; [key: string]: unknown };
}

/** Signal-based data layer for all API endpoints.
 *
 * Every method returns `void` and updates public signals
 * (`productsData`, `productData`, `productTypesData`, `loginData`,
 * `mutationError`/`mutationLoading`/`mutationSuccess`). Error handling
 * centralizes RFC 7807 problem+json parsing and 401 → token clear + login
 * redirect via `maybeHandleUnauthorized`.
 *
 * HttpClient subscriptions are fired ad‑hoc (no RxJS operators live in the
 * service). Callers (components/pages) may subscribe if they need async
 * behaviour, but the service itself is pull‑based via signals.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private baseUrl(): string {
    return environment.apiUrl;
  }

  /* ---------- Products list state ---------- */
  readonly productsData = signal<ProductListResponse | undefined>(undefined);
  readonly productsError = signal<ApiError | undefined>(undefined);
  readonly productsLoading = signal(false);

  /* ---------- Single product state ---------- */
  readonly productData = signal<ProductResponse | undefined>(undefined);
  readonly productError = signal<ApiError | undefined>(undefined);
  readonly productLoading = signal(false);

  /* ---------- Product types state ---------- */
  readonly productTypesData = signal<ProductTypeResponse[] | undefined>(undefined);
  readonly productTypesError = signal<ApiError | undefined>(undefined);
  readonly productTypesLoading = signal(false);

  /* ---------- Login state ---------- */
  readonly loginData = signal<LoginResponse | undefined>(undefined);
  readonly loginError = signal<ApiError | undefined>(undefined);
  readonly loginLoading = signal(false);

  /* ---------- Mutation state ----------
   *
   * `mutationLoading` tracks when any write (create/update/delete/stock) is in
   * flight. `mutationSuccess` is set true for one update cycle after a
   * successful mutation, allowing UI to show a transient "saved" badge.
   * `mutationError` holds the last RFC 7807 problem+json parsed error; it is
   * also checked by `maybeHandleUnauthorized` to redirect on 401 during writes.
   *
   * All mutation methods (`createProduct`, `updateProduct`, `deleteProduct`,
   * `decrementStock`, `addToStock`) follow the pattern:
   *   1. `startMutation()` — set loading, clear error
   *   2. `http.*` — fire the request
   *   3. `finishMutation()` on success, `failMutation()` on error
   */
  readonly mutationError = signal<ApiError | undefined>(undefined);
  readonly mutationLoading = signal(false);
  readonly mutationSuccess = signal(false);

  /* ------------------------------------------------------------------ */
  /* Endpoints                                                          */
  /* ------------------------------------------------------------------ */

  /** GET /api/products */
  getProducts(params?: Partial<ProductListQueryParams>): void {
    const url = `${this.baseUrl()}/api/products`;
    const query = this.normalizeParams(params);
    this.productsLoading.set(true);
    this.productsError.set(undefined);
    this.http.get<ProductListResponse>(url, { params: this.toHttpParams(query) }).subscribe({
      next: res => { this.productsData.set(res); this.productsLoading.set(false); },
      error: err => { this.maybeHandleUnauthorized(err); this.productsError.set(this.buildError(err, 'getProducts')); this.productsLoading.set(false); },
    });
  }

  /** GET /api/products/{id} */
  getProductById(id: number, params?: { includeProductType?: boolean; includeProductInventory?: boolean }): void {
    const url = `${this.baseUrl()}/api/products/${id}`;
    this.productData.set(undefined);
    this.productLoading.set(true);
    this.productError.set(undefined);
    this.http.get<ProductResponse>(url, { params }).subscribe({
      next: res => { this.productData.set(res); this.productLoading.set(false); },
      error: err => { this.maybeHandleUnauthorized(err); this.productError.set(this.buildError(err, 'getProductById')); this.productLoading.set(false); },
    });
  }

  /** POST /api/products */
  createProduct(body: CreateProductRequest): void {
    const url = `${this.baseUrl()}/api/products`;
    this.startMutation();
    this.http.post<ProductResponse>(url, body).subscribe({
      next: () => this.finishMutation(),
      error: err => this.failMutation('createProduct', err),
    });
  }

  /** PUT /api/products/{id} */
  updateProduct(id: number, body: UpdateProductRequest): void {
    const url = `${this.baseUrl()}/api/products/${id}`;
    this.startMutation();
    this.http.put<ProductResponse>(url, body).subscribe({
      next: () => this.finishMutation(),
      error: err => this.failMutation('updateProduct', err),
    });
  }

  /** DELETE /api/products/{id} (server deactivates the product) */
  deleteProduct(id: number): void {
    const url = `${this.baseUrl()}/api/products/${id}`;
    this.startMutation();
    this.http.delete<void>(url).subscribe({
      next: () => this.finishMutation(),
      error: err => this.failMutation('deleteProduct', err),
    });
  }

  /** POST /api/products/{id}/decrement-stock/{quantity} */
  decrementStock(id: number, quantity: number): void {
    const url = `${this.baseUrl()}/api/products/${id}/decrement-stock/${quantity}`;
    this.startMutation();
    this.http.post<ProductResponse>(url, {}).subscribe({
      next: () => this.finishMutation(),
      error: err => this.failMutation('decrementStock', err),
    });
  }

  /** POST /api/products/{id}/add-to-stock/{quantity} */
  addToStock(id: number, quantity: number): void {
    const url = `${this.baseUrl()}/api/products/${id}/add-to-stock/${quantity}`;
    this.startMutation();
    this.http.post<ProductResponse>(url, {}).subscribe({
      next: () => this.finishMutation(),
      error: err => this.failMutation('addToStock', err),
    });
  }

  /** GET /api/products/search?name=… (name required, non-empty) */
  searchProducts(name: string, params?: Partial<ProductListQueryParams>): void {
    const url = `${this.baseUrl()}/api/products/search`;
    const query = { ...this.normalizeParams(params), name };
    this.productsLoading.set(true);
    this.productsError.set(undefined);
    this.http.get<ProductListResponse>(url, { params: this.toHttpParams(query) }).subscribe({
      next: res => { this.productsData.set(res); this.productsLoading.set(false); },
      error: err => { this.maybeHandleUnauthorized(err); this.productsError.set(this.buildError(err, 'searchProducts')); this.productsLoading.set(false); },
    });
  }

  /** GET /api/products/stock-level?min=&max= (inclusive, min ≥ 0, max ≥ min) */
  getByStockRange(min: number, max: number, params?: Partial<ProductListQueryParams>): void {
    const url = `${this.baseUrl()}/api/products/stock-level`;
    const query = { ...this.normalizeParams(params), min: String(min), max: String(max) };
    this.productsLoading.set(true);
    this.productsError.set(undefined);
    this.http.get<ProductListResponse>(url, { params: this.toHttpParams(query) }).subscribe({
      next: res => { this.productsData.set(res); this.productsLoading.set(false); },
      error: err => { this.maybeHandleUnauthorized(err); this.productsError.set(this.buildError(err, 'getByStockRange')); this.productsLoading.set(false); },
    });
  }

  /** GET /api/product-types */
  getProductTypes(): void {
    const url = `${this.baseUrl()}/api/product-types`;
    this.productTypesLoading.set(true);
    this.productTypesError.set(undefined);
    this.http.get<ProductTypeResponse[]>(url).subscribe({
      next: res => { this.productTypesData.set(res); this.productTypesLoading.set(false); },
      error: err => { this.maybeHandleUnauthorized(err); this.productTypesError.set(this.buildError(err, 'getProductTypes')); this.productTypesLoading.set(false); },
    });
  }

  /** POST /api/auth/login — stores the JWT on success. */
  login(userName: string, password: string): void {
    const url = `${this.baseUrl()}/api/auth/login`;
    this.loginLoading.set(true);
    this.loginError.set(undefined);
    this.http.post<LoginResponse>(url, { userName, password }).subscribe({
      next: res => { this.auth.saveToken(res.accessToken); this.loginData.set(res); this.loginLoading.set(false); },
      error: err => { this.maybeHandleUnauthorized(err); this.loginError.set(this.buildError(err, 'login')); this.loginLoading.set(false); },
    });
  }

  /** Client-side logout — clears the stored token. */
  logout(): void {
    this.auth.clearToken();
  }

  private normalizeParams(params?: Partial<ProductListQueryParams>): Record<string, string> {
    const query: Record<string, string> = {};
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          query[key] = String(value);
        }
      }
    }
    return query;
  }

  private toHttpParams(query: Record<string, string>): HttpParams {
    return new HttpParams({ fromObject: query });
  }

  private startMutation(): void {
    this.mutationLoading.set(true);
    this.mutationError.set(undefined);
    this.mutationSuccess.set(false);
  }

  private finishMutation(): void {
    this.mutationLoading.set(false);
    this.mutationSuccess.set(true);
  }

  private failMutation(operation: string, err: unknown): void {
    this.maybeHandleUnauthorized(err);
    this.mutationError.set(this.buildError(err, operation));
    this.mutationLoading.set(false);
    this.mutationSuccess.set(false);
  }

  /** Check for 401 and clear the session; called from error callbacks. */
  private maybeHandleUnauthorized(err: unknown): void {
    if ((err as { status?: number })?.status === 401) {
      this.auth.clearToken();
      void this.router.navigate(['/login']);
    }
  }

  private buildError(err: unknown, operation: string): ApiError {
    const problem = (err as { error?: ProblemDetails }).error;
    return {
      status: problem?.status ?? (err as { status?: number })?.status ?? 500,
      errorCode: String(problem?.extensions?.errorCode ?? 'unknown'),
      message: problem?.detail ?? 'An unexpected error occurred.',
      operation,
    } satisfies ApiError;
  }
}
