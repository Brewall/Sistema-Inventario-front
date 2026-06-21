import { Routes } from '@angular/router';
// Rutas protegidas por guard de autenticación (AuthGuard)
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then(m => m.Login)
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register').then(m => m.Register)
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/layout/layout').then(m => m.Layout),
    children: [
      {
        path: '',
        redirectTo: 'resumen',
        pathMatch: 'full'
      },
      {
        path: 'resumen',
        loadComponent: () => import('./features/dashboard/dashboard').then(m => m.Dashboard)
      },
      {
        path: 'categorias',
        loadComponent: () => import('./features/categories/categories').then(m => m.Categories)
      },
      {
        path: 'productos',
        loadComponent: () => import('./features/products/products').then(m => m.Products)
      },
      {
        path: 'pedidos',
        loadComponent: () => import('./features/orders/orders').then(m => m.Orders)
      },
      {
        path: 'reportes',
        loadComponent: () => import('./features/reports/reports').then(m => m.Reports)
      },
      {
        path: 'usuarios',
        canActivate: [authGuard],
        data: { roles: ['ADMIN'] },
        loadComponent: () => import('./features/users/users').then(m => m.Users)
      }
    ]
  },
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
