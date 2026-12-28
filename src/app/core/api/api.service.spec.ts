import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';

import { ApiService } from './api.service';
import { AuthService } from '../auth/auth.service';
import { environment } from '../environments';
import { CreateProductRequest } from '../models/product.models';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    TestBed.resetTestingModule();
  });

  it('GET /api/products lists products', () => {
    service.getProducts();
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products`);
    expect(req.request.method).toBe('GET');
    req.flush({ products: [], productTypesLookup: {} });
    expect(service.productsData()?.products).toEqual([]);
    expect(service.productsData()?.productTypesLookup).toEqual({});
    expect(service.productsLoading()).toBe(false);
  });

  it('POST /api/auth/login posts body and saves token', () => {
    const auth = TestBed.inject(AuthService);
    service.login('user', 'pass');
    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ userName: 'user', password: 'pass' });
    req.flush({ accessToken: 'token-123', expiresAtUtc: '2026-01-01T00:00:00Z', userId: 1, userName: 'user', role: 'admin' });
    expect(auth.getToken()).toBe('token-123');
    expect(auth.isLoggedIn()).toBe(true);
    expect(service.loginData()?.accessToken).toBe('token-123');
    expect(service.loginLoading()).toBe(false);
  });

  it('GET /api/product-types lists product types', () => {
    service.getProductTypes();
    const req = httpMock.expectOne(`${environment.apiUrl}/api/product-types`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, name: 'Lens' }]);
    expect(service.productTypesData()).toEqual([{ id: 1, name: 'Lens' }]);
    expect(service.productTypesLoading()).toBe(false);
  });

  it('GET /api/products/search forwards name param', () => {
    service.searchProducts('zeiss');
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/search?name=zeiss`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('name')).toBe('zeiss');
    req.flush({ products: [], productTypesLookup: {} });
    expect(service.productsData()?.products).toEqual([]);
  });

  it('GET /api/products/stock-level forwards min and max params', () => {
    service.getByStockRange(1, 10);
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/stock-level?min=1&max=10`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('min')).toBe('1');
    expect(req.request.params.get('max')).toBe('10');
    req.flush({ products: [], productTypesLookup: {} });
    expect(service.productsData()?.products).toEqual([]);
  });

  it('POST /api/products sends create body', () => {
    const body: CreateProductRequest = { name: 'Lens', description: 'Desc', price: 10, productTypeId: 1, initialStock: 5 };
    service.createProduct(body);
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ id: 123456, name: 'Lens' });
    expect(service.mutationSuccess()).toBe(true);
    expect(service.mutationLoading()).toBe(false);
    expect(service.mutationError()).toBeUndefined();
  });

  it('PUT /api/products/{id} sends update body', () => {
    service.updateProduct(123456, { name: 'New', description: null, price: 11, productTypeId: 2 });
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: 'New', description: null, price: 11, productTypeId: 2 });
    req.flush({ id: 123456, name: 'New' });
    expect(service.mutationSuccess()).toBe(true);
  });

  it('DELETE /api/products/{id} deletes', () => {
    service.deleteProduct(123456);
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
    expect(service.mutationSuccess()).toBe(true);
  });

  it('POST /api/products/{id}/add-to-stock/{quantity} posts add stock', () => {
    service.addToStock(123456, 5);
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456/add-to-stock/5`);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 123456, stockQuantity: 10 });
    expect(service.mutationSuccess()).toBe(true);
  });

  it('POST /api/products/{id}/decrement-stock/{quantity} posts decrement stock', () => {
    service.decrementStock(123456, 2);
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456/decrement-stock/2`);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 123456, stockQuantity: 8 });
    expect(service.mutationSuccess()).toBe(true);
  });

  it('GET /api/products/{id} fetches one product', () => {
    service.getProductById(123456);
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 123456, name: 'Lens' });
    expect(service.productData()?.id).toBe(123456);
  });

  it('maps problem+json error body to ApiError', () => {
    service.getProducts();
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products`);
    req.flush(
      { status: 400, title: 'ValidationFailed', detail: 'Name is required.', extensions: { code: 3, errorCode: 'ValidationFailed' } },
      { status: 400, statusText: 'Bad Request' },
    );
    const err = service.productsError();
    expect(err?.status).toBe(400);
    expect(err?.errorCode).toBe('ValidationFailed');
    expect(err?.message).toBe('Name is required.');
    expect(err?.operation).toBe('getProducts');
  });
});

describe('AuthService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [AuthService] });
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('saves and reads the access token', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.isLoggedIn()).toBe(false);
    auth.saveToken('abc');
    expect(auth.getToken()).toBe('abc');
    expect(auth.isLoggedIn()).toBe(true);
    auth.clearToken();
    expect(auth.getToken()).toBe(null);
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('restores token from localStorage on read', () => {
    const auth = TestBed.inject(AuthService);
    localStorage.setItem('carl-zeiss-vision.token', 'persisted');
    expect(auth.getToken()).toBe('persisted');
    expect(auth.isLoggedIn()).toBe(true);
  });
});
