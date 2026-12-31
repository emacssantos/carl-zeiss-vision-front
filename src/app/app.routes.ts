import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

/**
 * Application routes — every feature page is lazily loaded.
 *
 * `authGuard` blocks unauthenticated access to inventory/create/product-types;
 * `guestGuard` keeps already-signed-in users away from /login.
 * The wildcard route sends unknown paths back to login.
 */
export const routes: Routes = [
  { path: '', redirectTo: 'inventory', pathMatch: 'full' },
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./pages/login/login-page').then(m => m.LoginPage) },
  { path: 'inventory', canActivate: [authGuard], loadComponent: () => import('./features/products/inventory/inventory-page').then(m => m.InventoryPage) },
  { path: 'products/new', canActivate: [authGuard], loadComponent: () => import('./features/products/create/product-create-page').then(m => m.ProductCreatePage) },
  { path: 'products/:id/edit', canActivate: [authGuard], loadComponent: () => import('./features/products/edit/product-edit-page').then(m => m.ProductEditPage) },
  { path: 'product-types', canActivate: [authGuard], loadComponent: () => import('./features/product-types/product-types-page').then(m => m.ProductTypesPage) },
  { path: '**', redirectTo: 'login', pathMatch: 'full' },
];
