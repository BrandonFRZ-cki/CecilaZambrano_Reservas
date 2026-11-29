import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-panel',
  imports: [RouterLink],
  templateUrl: './panel.html',
  styleUrl: './panel.css'
})
export class Panel {
  private ruta = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);

  titulo: string = this.ruta.snapshot.data['titulo'];
  // Se actualiza cuando el perfil termina de cargar (por ejemplo, al recargar).
  nombre = computed(() => this.auth.perfilActual()?.nombre ?? '');
  esAdmin = this.auth.esAdmin;

  async salir() {
    await this.auth.cerrarSesion();
    await this.router.navigateByUrl('/');
  }
}