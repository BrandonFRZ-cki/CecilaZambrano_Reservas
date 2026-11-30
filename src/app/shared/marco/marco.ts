import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../services/auth';
import { Icono, NombreIcono } from '../icono/icono';

interface EnlaceMenu {
  ruta: string;
  texto: string;
  icono: NombreIcono;
  exacto?: boolean;
}

// Menú del administrador (también lo usa el tablero).
export const MENU_ADMIN: EnlaceMenu[] = [
  { ruta: '/admin', texto: 'Tablero', icono: 'tablero', exacto: true },
  { ruta: '/administrar-reservas', texto: 'Reservas', icono: 'lista' },
  { ruta: '/admin/agendar', texto: 'Agendar', icono: 'calendario' },
  { ruta: '/admin/clientes', texto: 'Clientes', icono: 'usuarios' },
  { ruta: '/admin/servicios', texto: 'Servicios', icono: 'hoja' },
  { ruta: '/admin/disponibilidad', texto: 'Horarios', icono: 'reloj' }
];

const MENU_CLIENTE: EnlaceMenu[] = [
  { ruta: '/cliente', texto: 'Inicio', icono: 'casa', exacto: true },
  { ruta: '/agendar', texto: 'Agendar cita', icono: 'calendario' },
  { ruta: '/mis-reservas', texto: 'Mis reservas', icono: 'lista' }
];

// Estructura común de las pantallas internas: encabezado con logo y menú.
@Component({
  selector: 'app-marco',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icono],
  templateUrl: './marco.html',
  styleUrl: './marco.css'
})
export class Marco {
  private auth = inject(AuthService);
  private router = inject(Router);

  perfil = this.auth.perfilActual;
  esAdmin = this.auth.esAdmin;

  menu = computed(() =>
    !this.perfil() ? [] : this.esAdmin() ? MENU_ADMIN : MENU_CLIENTE
  );

  inicial = computed(() => (this.perfil()?.nombre ?? '?').trim().charAt(0).toUpperCase());

  inicio = computed(() =>
    !this.perfil() ? '/' : this.esAdmin() ? '/admin' : '/cliente'
  );

  async salir(): Promise<void> {
    await this.auth.cerrarSesion();
    await this.router.navigateByUrl('/');
  }
}
