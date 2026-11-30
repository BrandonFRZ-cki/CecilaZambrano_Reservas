import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth';
import { Reservas } from '../../services/reservas';
import { ReservasFirestore } from '../../services/reservas-firestore';
import { Reserva } from '../../models/reserva';
import { formatearFecha } from '../../utils/fechas';
import { Icono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';

// Inicio del cliente: saludo, próxima cita y accesos rápidos.
@Component({
  selector: 'app-panel',
  imports: [RouterLink, Icono, Cargando],
  templateUrl: './panel.html',
  styleUrl: './panel.css'
})
export class Panel implements OnInit {
  private auth = inject(AuthService);
  private reglas = inject(Reservas);
  private reservasFirestore = inject(ReservasFirestore);

  readonly formatearFecha = formatearFecha;

  // Se actualiza cuando el perfil termina de cargar (por ejemplo, al recargar).
  nombre = computed(() => this.auth.perfilActual()?.nombre?.split(' ')[0] ?? '');
  esAdmin = this.auth.esAdmin;

  reservas = signal<Reserva[]>([]);
  cargando = signal(true);

  proxima = computed(() =>
    this.reservas()
      .filter(r => r.estado === 'CONFIRMADA' && this.reglas.esFutura(r.fecha, r.horaInicio))
      .sort((a, b) => `${a.fecha} ${a.horaInicio}`.localeCompare(`${b.fecha} ${b.horaInicio}`))[0] ?? null
  );

  totalAtendidas = computed(() => this.reservas().filter(r => r.estado === 'ATENDIDA').length);

  async ngOnInit(): Promise<void> {
    const uid = this.auth.uidActual();

    try {
      if (uid) {
        this.reservas.set(await this.reservasFirestore.obtenerReservasDeCliente(uid));
      }
    } catch (error) {
      console.error('Error al cargar las reservas:', error);
    } finally {
      this.cargando.set(false);
    }
  }
}
