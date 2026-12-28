/** Core product-domain data transfer objects, matching the API contract. */
export interface ProductListResponse {
  products: ProductListItemResponse[];
  productTypesLookup: Record<number, ProductTypeResponse>;
}

export interface ProductListItemResponse {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  productTypeId: number;
  stockQuantity?: number | null;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt?: string | Date | null;
}

export interface ProductResponse extends ProductListItemResponse {
  productTypeName?: string | null;
  productType?: ProductTypeResponse;
}

export interface ProductTypeResponse {
  id: number;
  name: string;
  description?: string | null;
}

export interface CreateProductRequest {
  name: string;
  description?: string | null;
  price: number;
  productTypeId: number;
  initialStock: number;
}

export interface UpdateProductRequest {
  name: string;
  description?: string | null;
  price: number;
  productTypeId: number;
}

export interface LoginResponse {
  accessToken: string;
  expiresAtUtc: string | Date;
  userId: number;
  userName: string;
  role: string;
}

export interface ProductListQueryParams {
  pageIndex?: number;
  pageSize?: number;
  ids?: number[];
  includeProductType?: boolean;
  includeProductInventory?: boolean;
}