import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth';

// Permite el paso solo a usuarios con sesión iniciada.
// Es una ayuda de navegación: la protección real está en las reglas de Firestore.
export const authGuard: CanActivateFn = async () => {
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
