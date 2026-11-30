import { Routes } from '@angular/router';

import {
  adminGuard,
  authGuard,
  sesionGuard
} from './guards/auth.guard';

import { Marco } from './shared/marco/marco';

export const routes: Routes = [

  // ---------- Pantallas públicas con diseño propio ----------
  {
    path: '',
    pathMatch: 'full',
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

  // Clientes que entraron con Google y aún no tienen teléfono.
  {
    path: 'completar-perfil',
    canActivate: [sesionGuard],
    loadComponent: () =>
      import('./pages/completar-perfil/completar-perfil')
        .then(m => m.CompletarPerfil)
  },

  // ---------- Pantallas internas: encabezado con logo y menú según el rol ----------
  {
    path: '',
    component: Marco,
    children: [

      // Acceso público para invitados.
      {
        path: 'agendar-invitado',
        loadComponent: () =>
          import('./pages/agendar/agendar')
            .then(m => m.Agendar)
      },

      // Cliente
      {
        path: 'cliente',
        canActivate: [authGuard],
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

      // Administración
      {
        path: 'admin',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/tablero/tablero')
            .then(m => m.Tablero)
      },

      {
        path: 'admin/clientes',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/clientes/clientes')
            .then(m => m.ClientesPagina)
      },

      {
        path: 'admin/servicios',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/servicios-admin/servicios-admin')
            .then(m => m.ServiciosAdmin)
      },

      {
        path: 'admin/disponibilidad',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/disponibilidad/disponibilidad')
            .then(m => m.DisponibilidadPagina)
      },

      // El admin reutiliza la pantalla de agendar, eligiendo antes el cliente.
      {
        path: 'admin/agendar',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/agendar/agendar')
            .then(m => m.Agendar)
      },

      {
        path: 'administrar-reservas',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./pages/administrar-reservas/administrar-reservas')
            .then(m => m.AdministrarReservas)
      }
    ]
  },

  {
    path: '**',
    redirectTo: ''
  }

];
