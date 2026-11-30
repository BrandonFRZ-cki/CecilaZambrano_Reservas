import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth';
import { Reservas } from '../../services/reservas';
import { ReservasFirestore } from '../../services/reservas-firestore';
import { Servicios } from '../../services/servicios';
import { Reserva } from '../../models/reserva';

import { ReservasSeguras } from '../../services/reservas-seguras';
import { formatearFecha } from '../../utils/fechas';
import { Icono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';


@Component({
  selector: 'app-mis-reservas',
  imports: [RouterLink, Icono, Cargando],
  templateUrl: './mis-reservas.html',
  styleUrl: './mis-reservas.css'
})
export class MisReservas implements OnInit {
  private auth = inject(AuthService);
  private reglas = inject(Reservas);
  private reservasFirestore = inject(ReservasFirestore);
  private serviciosFirestore = inject(Servicios);
  private reservasApi = inject(ReservasSeguras);


  readonly formatearFecha = formatearFecha;

  reservas = signal<Reserva[]>([]);
  nombresServicios = signal<Record<string, string>>({});
  cargando = signal(true);
  cancelandoId = signal('');
  error = signal('');
  // Mensaje enviado desde la pantalla de agendar al confirmar.
  mensaje = signal<string>(history.state?.mensaje ?? '');

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  private async cargar(): Promise<void> {
    const clienteId = this.auth.uidActual();

    if (!clienteId) {
      this.cargando.set(false);
      return;
    }

    try {
      const [reservas, servicios] = await Promise.all([
        this.reservasFirestore.obtenerReservasDeCliente(clienteId),
        this.serviciosFirestore.obtenerServicios()
      ]);

      // Más próximas primero.
      reservas.sort((a, b) =>
        `${a.fecha} ${a.horaInicio}`.localeCompare(`${b.fecha} ${b.horaInicio}`)
      );

      this.reservas.set(reservas);
      this.nombresServicios.set(
        Object.fromEntries(servicios.map(s => [s.id!, s.nombre]))
      );
    } catch (error) {
      console.error('Error al cargar reservas:', error);
      this.error.set('No se pudieron cargar tus reservas.');
    } finally {
      this.cargando.set(false);
    }
  }

  // Solo se cancela una reserva confirmada que aún no empieza.
  puedeCancelar(reserva: Reserva): boolean {
    return (
      reserva.estado === 'CONFIRMADA' &&
      this.reglas.esFutura(reserva.fecha, reserva.horaInicio)
    );
  }

  async cancelar(reserva: Reserva): Promise<void> {
    if (!reserva.id || !this.puedeCancelar(reserva)) {
      return;
    }

    const confirmado = confirm(
      `¿Cancelar tu cita del ${formatearFecha(reserva.fecha)} a las ${reserva.horaInicio}?`
    );

    if (!confirmado) {
      return;
    }

    this.cancelandoId.set(reserva.id);
    this.error.set('');
    this.mensaje.set('');

    try {

      await this.reservasApi.cancelar(reserva.id);


      this.reservas.update(lista =>
        lista.map(r => (r.id === reserva.id ? { ...r, estado: 'CANCELADA' } : r))
      );
      this.mensaje.set('Reserva cancelada. El horario quedó libre.');
    } catch (error) {
      console.error('Error al cancelar:', error);
      this.error.set('No se pudo cancelar la reserva.');
    } finally {
      this.cancelandoId.set('');
    }
  }
}
