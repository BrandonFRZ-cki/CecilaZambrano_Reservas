import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Disponibilidad } from '../../services/disponibilidad';
import { ReservasFirestore } from '../../services/reservas-firestore';
import { Reservas } from '../../services/reservas';
import { Bloqueo, HorarioAtencion, HorarioDia } from '../../models/horario';
import { Reserva } from '../../models/reserva';
import {
  NOMBRES_DIAS,
  horarioDiaValido,
  reservasAfectadasPorBloqueo,
  reservasFueraDeHorario
} from '../../utils/disponibilidad';
import { formatearFecha } from '../../utils/fechas';
import { Icono } from '../../shared/icono/icono';
import { Cargando } from '../../shared/cargando/cargando';

// Configuración de disponibilidad del recurso (la terapeuta):
// horario semanal de atención y bloqueos de días o franjas.
@Component({
  selector: 'app-disponibilidad',
  imports: [ReactiveFormsModule, Icono, Cargando],
  templateUrl: './disponibilidad.html',
  styleUrl: './disponibilidad.css'
})
export class DisponibilidadPagina implements OnInit {
  private fb = inject(FormBuilder);
  private disponibilidad = inject(Disponibilidad);
  private reservasFirestore = inject(ReservasFirestore);
  private reglas = inject(Reservas);

  readonly nombresDias = NOMBRES_DIAS;
  // Lunes primero, domingo al final.
  readonly ordenDias = [1, 2, 3, 4, 5, 6, 0];
  readonly formatearFecha = formatearFecha;
  readonly hoy = this.fechaLocal(new Date());

  horario = signal<HorarioAtencion>({});
  bloqueos = signal<Bloqueo[]>([]);
  cargando = signal(true);
  guardandoHorario = signal(false);
  guardandoBloqueo = signal(false);
  eliminandoId = signal('');
  mensaje = signal('');
  error = signal('');
  conflictos = signal<Reserva[]>([]);

  diasInvalidos = computed(() =>
    this.ordenDias.filter(d => this.horario()[d] && !horarioDiaValido(this.horario()[d]))
  );

  formBloqueo = this.fb.nonNullable.group({
    fecha: ['', [Validators.required]],
    diaCompleto: [true],
    horaInicio: ['12:00'],
    horaFin: ['14:00'],
    motivo: ['', [Validators.maxLength(80)]]
  });

  async ngOnInit(): Promise<void> {
    try {
      const [horario, bloqueos] = await Promise.all([
        this.disponibilidad.obtenerHorario(),
        this.disponibilidad.obtenerBloqueos(this.hoy)
      ]);
      this.horario.set(horario);
      this.bloqueos.set(bloqueos);
    } catch (error) {
      console.error('Error al cargar disponibilidad:', error);
      this.error.set('No se pudo cargar la configuración de horarios.');
    } finally {
      this.cargando.set(false);
    }
  }

  cambiarDia(dia: number, cambios: Partial<HorarioDia>): void {
    this.horario.update(h => ({ ...h, [dia]: { ...h[dia], ...cambios } }));
    this.conflictos.set([]);
  }

  async guardarHorario(): Promise<void> {
    this.limpiarMensajes();

    if (this.diasInvalidos().length) {
      this.error.set('Revisa los días marcados: la hora de inicio debe ser menor que la de cierre.');
      return;
    }

    this.guardandoHorario.set(true);

    try {
      // No se aceptan cambios que dejen fuera reservas futuras confirmadas.
      const afectadas = reservasFueraDeHorario(this.horario(), await this.reservasFuturas());

      if (afectadas.length) {
        this.conflictos.set(afectadas);
        this.error.set(
          `No se guardó: ${afectadas.length} cita(s) confirmada(s) quedarían fuera del nuevo horario. ` +
          'Cancélalas o ajusta el horario.'
        );
        return;
      }

      await this.disponibilidad.guardarHorario(this.horario());
      this.mensaje.set('Horario guardado. Los clientes ya ven la nueva disponibilidad.');
    } catch (error) {
      console.error('Error al guardar el horario:', error);
      this.error.set('No se pudo guardar el horario.');
    } finally {
      this.guardandoHorario.set(false);
    }
  }

  async crearBloqueo(): Promise<void> {
    this.limpiarMensajes();
    const { fecha, diaCompleto, horaInicio, horaFin, motivo } = this.formBloqueo.getRawValue();

    if (!fecha || fecha < this.hoy) {
      this.formBloqueo.markAllAsTouched();
      this.error.set('Elige una fecha de hoy en adelante.');
      return;
    }

    if (!diaCompleto && (!horaInicio || !horaFin || horaInicio >= horaFin)) {
      this.error.set('La hora de inicio del bloqueo debe ser menor que la de fin.');
      return;
    }

    const bloqueo: Bloqueo = diaCompleto ? { fecha, motivo } : { fecha, horaInicio, horaFin, motivo };

    this.guardandoBloqueo.set(true);

    try {
      const afectadas = reservasAfectadasPorBloqueo(bloqueo, await this.reservasFuturas());

      if (afectadas.length) {
        this.conflictos.set(afectadas);
        this.error.set(`No se creó el bloqueo: hay ${afectadas.length} cita(s) confirmada(s) en ese horario.`);
        return;
      }

      await this.disponibilidad.crearBloqueo(bloqueo);
      this.bloqueos.set(await this.disponibilidad.obtenerBloqueos(this.hoy));
      this.formBloqueo.reset({ fecha: '', diaCompleto: true, horaInicio: '12:00', horaFin: '14:00', motivo: '' });
      this.mensaje.set(`Bloqueo agregado para el ${formatearFecha(fecha)}.`);
    } catch (error) {
      console.error('Error al crear el bloqueo:', error);
      this.error.set('No se pudo crear el bloqueo.');
    } finally {
      this.guardandoBloqueo.set(false);
    }
  }

  async eliminarBloqueo(bloqueo: Bloqueo): Promise<void> {
    if (!bloqueo.id) {
      return;
    }

    this.limpiarMensajes();
    this.eliminandoId.set(bloqueo.id);

    try {
      await this.disponibilidad.eliminarBloqueo(bloqueo.id);
      this.bloqueos.update(lista => lista.filter(b => b.id !== bloqueo.id));
      this.mensaje.set('Bloqueo eliminado. Ese horario vuelve a estar disponible.');
    } catch (error) {
      console.error('Error al eliminar el bloqueo:', error);
      this.error.set('No se pudo eliminar el bloqueo.');
    } finally {
      this.eliminandoId.set('');
    }
  }

  private async reservasFuturas(): Promise<Reserva[]> {
    const todas = await this.reservasFirestore.obtenerReservas();
    return todas.filter(r => r.estado === 'CONFIRMADA' && this.reglas.esFutura(r.fecha, r.horaInicio));
  }

  private limpiarMensajes(): void {
    this.mensaje.set('');
    this.error.set('');
    this.conflictos.set([]);
  }

  private fechaLocal(fecha: Date): string {
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
  }
}
