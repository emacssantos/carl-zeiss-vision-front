import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments';
import { map, catchError, tap, Observable, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ApiProblem } from './api-problem.model';
import { ProductListResponse, ProductResponse, CreateProductRequest, UpdateProductRequest, LoginResponse, ProductTypeResponse, ProductListQueryParams } from '../models/product.models';

export interface ApiError {
  status: number;
  errorCode: string;
  message: string;
  operation: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private baseUrl(): string {
    return environment.apiUrl;
  }

  /** GET /api/products */
  getProducts(params?: Partial<ProductListQueryParams>): Observable<ProductListResponse> {
    const url = `${this.baseUrl()}/api/products`;
    return this.http
      .get<ProductListResponse>(url, { params: this.normalizeParams(params) })
      .pipe(catchError(err => this.handleError(err, 'getProducts')));
  }

  /** GET /api/products/{id} */
  getProductById(id: number, params?: { includeProductType?: boolean; includeProductInventory?: boolean }): Observable<ProductResponse> {
    const url = `${this.baseUrl()}/api/products/${id}`;
    return this.http
      .get<ProductResponse>(url, { params })
      .pipe(catchError(err => this.handleError(err, 'getProductById')));
  }

  /** POST /api/products */
  createProduct(body: CreateProductRequest): Observable<ProductResponse> {
    const url = `${this.baseUrl()}/api/products`;
    return this.http.post<ProductResponse>(url, body).pipe(catchError(err => this.handleError(err, 'createProduct')));
  }

  /** PUT /api/products/{id} */
  updateProduct(id: number, body: UpdateProductRequest): Observable<ProductResponse> {
    const url = `${this.baseUrl()}/api/products/${id}`;
    return this.http.put<ProductResponse>(url, body).pipe(catchError(err => this.handleError(err, 'updateProduct')));
  }

  /** DELETE /api/products/{id} (server deactivates the product) */
  deleteProduct(id: number): Observable<void> {
    const url = `${this.baseUrl()}/api/products/${id}`;
    return this.http.delete<void>(url).pipe(catchError(err => this.handleError(err, 'deleteProduct')));
  }

  /** POST /api/products/{id}/decrement-stock/{quantity} */
  decrementStock(id: number, quantity: number): Observable<ProductResponse> {
    const url = `${this.baseUrl()}/api/products/${id}/decrement-stock/${quantity}`;
    return this.http.post<ProductResponse>(url, {}).pipe(catchError(err => this.handleError(err, 'decrementStock')));
  }

  /** POST /api/products/{id}/add-to-stock/{quantity} */
  addToStock(id: number, quantity: number): Observable<ProductResponse> {
    const url = `${this.baseUrl()}/api/products/${id}/add-to-stock/${quantity}`;
    return this.http.post<ProductResponse>(url, {}).pipe(catchError(err => this.handleError(err, 'addToStock')));
  }

  /** GET /api/products/search?name=… (name required, non-empty) */
  searchProducts(name: string, params?: Partial<ProductListQueryParams>): Observable<ProductListResponse> {
    const url = `${this.baseUrl()}/api/products/search`;
    const query = { ...this.normalizeParams(params), name };
    return this.http
      .get<ProductListResponse>(url, { params: query })
      .pipe(catchError(err => this.handleError(err, 'searchProducts')));
  }

  /** GET /api/products/stock-level?min=&max= (inclusive, min ≥ 0, max ≥ min) */
  getByStockRange(min: number, max: number, params?: Partial<ProductListQueryParams>): Observable<ProductListResponse> {
    const url = `${this.baseUrl()}/api/products/stock-level`;
    const query = { ...this.normalizeParams(params), min, max };
    return this.http
      .get<ProductListResponse>(url, { params: query })
      .pipe(catchError(err => this.handleError(err, 'getByStockRange')));
  }

  /** GET /api/product-types */
  getProductTypes(): Observable<ProductTypeResponse[]> {
    const url = `${this.baseUrl()}/api/product-types`;
    return this.http.get<ProductTypeResponse[]>(url).pipe(catchError(err => this.handleError(err, 'getProductTypes')));
  }

  /** POST /api/auth/login — stores the JWT on success. */
  login(userName: string, password: string): Observable<LoginResponse> {
    const url = `${this.baseUrl()}/api/auth/login`;
    return this.http.post<LoginResponse>(url, { userName, password }).pipe(
      tap(res => this.auth.saveToken(res.accessToken, res.expiresAtUtc)),
      map(res => res),
      catchError(err => this.handleError(err, 'login'))
    );
  }

  /** Client-side logout — clears the stored token. */
  logout(): void {
    this.auth.clearToken();
  }

  private normalizeParams(params?: Partial<ProductListQueryParams>): Record<string, unknown> {
    if (!params) {
      return {};
    }
    const query: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        query[key] = value;
      }
    }
    return query;
  }

  private handleError(err: unknown, operation: string): Observable<never> {
    const problem = (err as { error?: ApiProblem }).error;
    const status = problem?.status ?? (err as { status?: number })?.status ?? 500;
    const detail = problem?.detail ?? 'An unexpected error occurred.';
    const errorCode = String(problem?.extensions?.errorCode ?? problem?.errorCode ?? 'unknown');
    return throwError(() => ({ status, errorCode, message: detail, operation }) satisfies ApiError);
  }
}