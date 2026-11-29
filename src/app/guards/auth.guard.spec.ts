import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';

import { AuthService, PerfilUsuario } from '../services/auth';
import { adminGuard, authGuard } from './auth.guard';

describe('Guards de autenticación', () => {
  let perfil: PerfilUsuario | null;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { obtenerPerfil: async () => perfil }
        }
      ]
    });
  });

  const ejecutar = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() => guard({} as never, {} as never)) as Promise<boolean | UrlTree>;

  const ruta = (resultado: boolean | UrlTree) =>
    TestBed.inject(Router).serializeUrl(resultado as UrlTree);

  it('authGuard envía al login si no hay sesión', async () => {
    perfil = null;
    expect(ruta(await ejecutar(authGuard))).toBe('/login');
  });

  it('authGuard deja pasar a un cliente con nombre y teléfono', async () => {
    perfil = { nombre: 'Ana', email: 'ana@test.com', telefono: '0991234567', rol: 'CLIENTE' };
    expect(await ejecutar(authGuard)).toBe(true);
  });

  it('authGuard envía a completar perfil a un cliente sin teléfono', async () => {
    perfil = { nombre: 'Ana', email: 'ana@test.com', rol: 'CLIENTE' };
    expect(ruta(await ejecutar(authGuard))).toBe('/completar-perfil');
  });

  it('adminGuard envía al panel de cliente si no es administrador', async () => {
    perfil = { nombre: 'Ana', email: 'ana@test.com', rol: 'CLIENTE' };
    expect(ruta(await ejecutar(adminGuard))).toBe('/cliente');
  });

  it('adminGuard deja pasar al administrador', async () => {
    perfil = { nombre: 'Admin', email: 'admin@test.com', rol: 'ADMIN' };
    expect(await ejecutar(adminGuard)).toBe(true);
  });
});
