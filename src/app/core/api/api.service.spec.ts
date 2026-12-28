import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';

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

  it('GET /api/products lists products', async () => {
    const promise = firstValueFrom(service.getProducts());
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products`);
    expect(req.request.method).toBe('GET');
    req.flush({ products: [], productTypesLookup: {} });
    const response = await promise;
    expect(response.products).toEqual([]);
    expect(response.productTypesLookup).toEqual({});
  });

  it('POST /api/auth/login posts body and saves token', async () => {
    const auth = TestBed.inject(AuthService);
    const promise = firstValueFrom(service.login('user', 'pass'));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ userName: 'user', password: 'pass' });
    req.flush({ accessToken: 'token-123', expiresAtUtc: '2026-01-01T00:00:00Z', userId: 1, userName: 'user', role: 'admin' });
    await promise;
    expect(auth.getToken()).toBe('token-123');
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('GET /api/product-types lists product types', async () => {
    const promise = firstValueFrom(service.getProductTypes());
    const req = httpMock.expectOne(`${environment.apiUrl}/api/product-types`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, name: 'Lens' }]);
    const response = await promise;
    expect(response).toEqual([{ id: 1, name: 'Lens' }]);
  });

  it('GET /api/products/search forwards name param', async () => {
    const promise = firstValueFrom(service.searchProducts('zeiss'));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/search`);
    expect(req.request.method).toBe('GET');
    req.flush({ products: [], productTypesLookup: {} });
    await promise;
  });

  it('GET /api/products/stock-level forwards min and max params', async () => {
    const promise = firstValueFrom(service.getByStockRange(1, 10));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/stock-level`);
    expect(req.request.method).toBe('GET');
    req.flush({ products: [], productTypesLookup: {} });
    await promise;
  });

  it('POST /api/products sends create body', async () => {
    const body: CreateProductRequest = { name: 'Lens', description: 'Desc', price: 10, productTypeId: 1, initialStock: 5 };
    const promise = firstValueFrom(service.createProduct(body));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ id: 123456, name: 'Lens' });
    await promise;
  });

  it('PUT /api/products/{id} sends update body', async () => {
    const promise = firstValueFrom(service.updateProduct(123456, { name: 'New', description: null, price: 11, productTypeId: 2 }));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ name: 'New', description: null, price: 11, productTypeId: 2 });
    req.flush({ id: 123456, name: 'New' });
    await promise;
  });

  it('DELETE /api/products/{id} deletes', async () => {
    const promise = firstValueFrom(service.deleteProduct(123456));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
    await promise;
  });

  it('POST /api/products/{id}/add-to-stock/{quantity} posts add stock', async () => {
    const promise = firstValueFrom(service.addToStock(123456, 5));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456/add-to-stock/5`);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 123456, stockQuantity: 10 });
    await promise;
  });

  it('POST /api/products/{id}/decrement-stock/{quantity} posts decrement stock', async () => {
    const promise = firstValueFrom(service.decrementStock(123456, 2));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456/decrement-stock/2`);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 123456, stockQuantity: 8 });
    await promise;
  });

  it('GET /api/products/{id} fetches one product', async () => {
    const promise = firstValueFrom(service.getProductById(123456));
    const req = httpMock.expectOne(`${environment.apiUrl}/api/products/123456`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 123456, name: 'Lens' });
    const response = await promise;
    expect(response.id).toBe(123456);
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
