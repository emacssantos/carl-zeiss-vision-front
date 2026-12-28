import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'inventory', pathMatch: 'full' },
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./pages/login/login-page').then(m => m.LoginPage) },
  { path: 'inventory', canActivate: [authGuard], loadComponent: () => import('./features/products/inventory/inventory-page').then(m => m.InventoryPage) },
  { path: '**', redirectTo: 'login', pathMatch: 'full' },
];
