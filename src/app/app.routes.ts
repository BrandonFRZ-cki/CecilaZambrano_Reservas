
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/landing/landing').then(m => m.Landing)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login').then(m => m.Login)
  },
  {
    path: 'registro',
    loadComponent: () =>
      import('./pages/registro/registro').then(m => m.Registro)
  },
  {
    path: 'cliente',
    data: { titulo: 'Panel de cliente' },
    loadComponent: () =>
      import('./pages/panel/panel').then(m => m.Panel)
  },
  {
    path: 'admin',
    data: { titulo: 'Panel de administración' },
    loadComponent: () =>
      import('./pages/panel/panel').then(m => m.Panel)
  },
  {
    path: 'administrar-reservas',
    loadComponent: () =>
      import('./pages/administrar-reservas/administrar-reservas')
        .then(m => m.AdministrarReservas)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
