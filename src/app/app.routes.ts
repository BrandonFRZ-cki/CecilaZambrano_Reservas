
import { Routes } from '@angular/router';

import {
  adminGuard,
  authGuard
} from './guards/auth.guard';

export const routes: Routes = [

  {
    path: '',
    loadComponent: () =>
      import('./pages/landing/landing')
        .then(m => m.Landing)
  },

  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login')
        .then(m => m.Login)
  },

  {
    path: 'registro',
    loadComponent: () =>
      import('./pages/registro/registro')
        .then(m => m.Registro)
  },

  // Acceso público para invitados.
  {
    path: 'agendar-invitado',
    loadComponent: () =>
      import('./pages/agendar/agendar')
        .then(m => m.Agendar)
  },

  {
    path: 'cliente',
    canActivate: [authGuard],
    data: { titulo: 'Panel de cliente' },
    loadComponent: () =>
      import('./pages/panel/panel')
        .then(m => m.Panel)
  },

  {
    path: 'agendar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/agendar/agendar')
        .then(m => m.Agendar)
  },

  {
    path: 'mis-reservas',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/mis-reservas/mis-reservas')
        .then(m => m.MisReservas)
  },

  {
    path: 'admin',
    canActivate: [adminGuard],
    data: { titulo: 'Panel de administración' },
    loadComponent: () =>
      import('./pages/panel/panel')
        .then(m => m.Panel)
  },

  {
    path: 'administrar-reservas',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./pages/administrar-reservas/administrar-reservas')
        .then(m => m.AdministrarReservas)
  },

  {
    path: '**',
    redirectTo: ''
  }

];
