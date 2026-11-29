import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService, perfilCompleto } from '../services/auth';

// Permite el paso solo a usuarios con sesión iniciada y datos completos.
// Si a un cliente le falta el teléfono (por ejemplo, entró con Google),
// se le envía a completar su perfil.
// Es una ayuda de navegación: la protección real está en las reglas de Firestore y la API.
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const perfil = await auth.obtenerPerfil();

  if (!perfil) {
    return router.parseUrl('/login');
  }

  return perfilCompleto(perfil) ? true : router.parseUrl('/completar-perfil');
};

// Solo exige sesión iniciada (usado por la pantalla de completar perfil).
export const sesionGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const perfil = await auth.obtenerPerfil();

  return perfil ? true : router.parseUrl('/login');
};

// Permite el paso solo al administrador.
export const adminGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const perfil = await auth.obtenerPerfil();

  if (!perfil) {
    return router.parseUrl('/login');
  }

  return perfil.rol === 'ADMIN' ? true : router.parseUrl('/cliente');
};
