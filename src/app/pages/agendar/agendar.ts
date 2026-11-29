import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../../services/auth';
import { Reservas } from '../../services/reservas';
import { ReservasFirestore } from '../../services/reservas-firestore';
import { Servicios } from '../../services/servicios';
import { Servicio } from '../../models/servicio';
import { Reserva } from '../../models/reserva';
import {
  HORARIO_INICIAL,
  INTERVALO_MINUTOS,
  RECURSO_PRINCIPAL
} from '../../models/horario';

type Modalidad = Reserva['modalidad'];

@Component({
  selector: 'app-agendar',
  imports: [RouterLink],
  templateUrl: './agendar.html',
  styleUrl: './agendar.css'
})
export class Agendar implements OnInit {
  private auth = inject(AuthService);
  private reglas = inject(Reservas);
  private reservasFirestore = inject(ReservasFirestore);
  private serviciosFirestore = inject(Servicios);
  private router = inject(Router);

  // Datos cargados.
  servicios = signal<Servicio[]>([]);
  horarios = signal<string[]>([]);

  // Selección del cliente.
  servicioId = signal('');
  modalidad = signal<Modalidad>('CONSULTORIO');
  fecha = signal('');
  hora = signal('');

  // Estado de la pantalla.
  cargandoServicios = signal(true);
  cargandoHorarios = signal(false);
  guardando = signal(false);
  error = signal('');

  // Fecha mínima del calendario: hoy.
  readonly hoy = this.aFechaLocal(new Date());

  servicio = computed(() =>
    this.servicios().find(s => s.id === this.servicioId()) ?? null
  );

  horaFin = computed(() => {
    const servicio = this.servicio();
    return servicio && this.hora()
      ? this.reglas.calcularHoraFin(this.hora(), servicio.duracionMinutos)
      : '';
  });

  precio = computed(() => {
    const servicio = this.servicio();
    return servicio ? this.reglas.calcularPrecio(servicio, this.modalidad()) : 0;
  });

  async ngOnInit(): Promise<void> {
    try {
      const todos = await this.serviciosFirestore.obtenerServicios();
      this.servicios.set(todos.filter(s => s.activo));
    } catch (error) {
      console.error('Error al cargar servicios:', error);
      this.error.set('No se pudieron cargar los servicios. Recarga la página.');
    } finally {
      this.cargandoServicios.set(false);
    }
  }

  async elegirServicio(id: string): Promise<void> {
    this.servicioId.set(id);
    await this.cargarHorarios();
  }

  elegirModalidad(valor: string): void {
    this.modalidad.set(valor as Modalidad);
  }

  async elegirFecha(valor: string): Promise<void> {
    this.fecha.set(valor);
    await this.cargarHorarios();
  }

  elegirHora(valor: string): void {
    this.hora.set(valor);
    this.error.set('');
  }

  // Consulta los horarios ocupados en Firestore y calcula los libres.
  private async cargarHorarios(): Promise<void> {
    this.hora.set('');
    this.horarios.set([]);
    this.error.set('');

    const servicio = this.servicio();

    if (!servicio || !this.fecha()) {
      return;
    }

    this.cargandoHorarios.set(true);

    try {
      this.horarios.set(await this.calcularDisponibles(servicio, this.fecha()));
    } catch (error) {
      console.error('Error al consultar disponibilidad:', error);
      this.error.set('No se pudo consultar la disponibilidad.');
    } finally {
      this.cargandoHorarios.set(false);
    }
  }

  private async calcularDisponibles(servicio: Servicio, fecha: string): Promise<string[]> {
    const ocupados = await this.reservasFirestore.obtenerHorariosOcupados(
      fecha,
      RECURSO_PRINCIPAL
    );

    return this.reglas.generarHorariosDisponibles(
      fecha,
      servicio.duracionMinutos,
      RECURSO_PRINCIPAL,
      HORARIO_INICIAL,
      [],
      ocupados,
      INTERVALO_MINUTOS
    );
  }

  async confirmar(): Promise<void> {
    const servicio = this.servicio();
    const clienteId = this.auth.uidActual();

    if (!servicio || !this.fecha() || !this.hora()) {
      this.error.set('Elige servicio, fecha y hora antes de confirmar.');
      return;
    }

    if (!clienteId) {
      await this.router.navigateByUrl('/login');
      return;
    }

    this.guardando.set(true);
    this.error.set('');

    try {
      // Volver a consultar justo antes de guardar, por si alguien reservó mientras tanto.
      const disponibles = await this.calcularDisponibles(servicio, this.fecha());

      if (!disponibles.includes(this.hora())) {
        this.horarios.set(disponibles);
        this.hora.set('');
        this.error.set('Ese horario acaba de ocuparse. Elige otro.');
        return;
      }

      const reserva: Omit<Reserva, 'id'> = {
        clienteId,
        servicioId: servicio.id!,
        recursoId: RECURSO_PRINCIPAL,
        fecha: this.fecha(),
        horaInicio: this.hora(),
        horaFin: this.horaFin(),
        modalidad: this.modalidad(),
        precio: this.precio(),
        estado: 'CONFIRMADA'
      };

      await this.reservasFirestore.crearReserva(reserva);

      await this.router.navigateByUrl('/mis-reservas', {
        state: { mensaje: `Reserva confirmada para el ${reserva.fecha} a las ${reserva.horaInicio}.` }
      });
    } catch (error) {
      console.error('Error al crear la reserva:', error);
      this.error.set('No se pudo guardar la reserva. Inténtalo de nuevo.');
    } finally {
      this.guardando.set(false);
    }
  }

  // Fecha local en formato YYYY-MM-DD (evita el desfase de toISOString con UTC).
  private aFechaLocal(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }
}
