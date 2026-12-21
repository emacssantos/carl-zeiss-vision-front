import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginPage },
  { path: 'inventory', component: InventoryPage },
  { path: '**', redirectTo: 'login', pathMatch: 'full' }
];