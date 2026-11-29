import { Injectable } from '@angular/core';
import { Reserva } from '../models/reserva';
import { Servicio } from '../models/servicio';
import { Bloqueo, HorarioAtencion } from '../models/horario';

// Duración permitida de una cita, en minutos.
const DURACION_MINIMA = 45;
const DURACION_MAXIMA = 60;

// Datos mínimos para comparar dos citas.
export type Intervalo =
  Pick<Reserva, 'fecha' | 'recursoId' | 'horaInicio' | 'horaFin'> &
  Partial<Pick<Reserva, 'estado'>>;

@Injectable({
  providedIn: 'root'
})
export class Reservas {

  // Precio tomado del servicio según la modalidad.
  calcularPrecio(
    servicio: Servicio,
    modalidad: 'CONSULTORIO' | 'DOMICILIO'
  ): number {
    return modalidad === 'CONSULTORIO'
      ? servicio.precioConsultorio
      : servicio.precioDomicilio;
  }

  // Calcula la hora de fin. La duración debe ser un entero entre 45 y 60.
  calcularHoraFin(
    horaInicio: string,
    duracionMinutos: number
  ): string {
    const [horas, minutos] = horaInicio.split(':').map(Number);

    if (
      !Number.isInteger(horas) ||
      !Number.isInteger(minutos) ||
      horas < 0 || horas > 23 ||
      minutos < 0 || minutos > 59
    ) {
      throw new Error('Hora no válida');
    }

    if (
      !Number.isInteger(duracionMinutos) ||
      duracionMinutos < DURACION_MINIMA ||
      duracionMinutos > DURACION_MAXIMA
    ) {
      throw new Error(
        `La duración debe estar entre ${DURACION_MINIMA} y ${DURACION_MAXIMA} minutos`
      );
    }

    const total = horas * 60 + minutos + duracionMinutos;

    if (total >= 1440) {
      throw new Error('La cita no puede terminar al día siguiente');
    }

    return this.aTexto(total);
  }

  // Revisa que la cita empiece en el futuro.
  esFutura(
    fecha: string,
    horaInicio: string,
    ahora: Date = new Date()
  ): boolean {
    const inicio = new Date(`${fecha}T${horaInicio}:00`);
    return inicio.getTime() > ahora.getTime();
  }

  // Revisa que la cita esté dentro del horario de atención y no caiga en un bloqueo.
  estaDentroDeHorario(
    fecha: string,
    horaInicio: string,
    horaFin: string,
    horario: HorarioAtencion,
    bloqueos: Bloqueo[]
  ): boolean {
    const diaSemana = new Date(`${fecha}T00:00:00`).getDay();
    const dia = horario[diaSemana];

    if (!dia || !dia.abierto) {
      return false;
    }

    const inicio = this.aMinutos(horaInicio);
    const fin = this.aMinutos(horaFin);

    if (inicio < this.aMinutos(dia.inicio) || fin > this.aMinutos(dia.fin)) {
      return false;
    }

    return !bloqueos.some(bloqueo => {
      if (bloqueo.fecha !== fecha) {
        return false;
      }

      // Sin horas, el bloqueo cubre el día completo.
      if (!bloqueo.horaInicio || !bloqueo.horaFin) {
        return true;
      }

      return (
        inicio < this.aMinutos(bloqueo.horaFin) &&
        fin > this.aMinutos(bloqueo.horaInicio)
      );
    });
  }

  // Evita reservas con horarios superpuestos.
  // Acepta reservas completas o horarios ocupados (sin estado).
  verificarDisponibilidad(
    nuevaReserva: Intervalo,
    reservasExistentes: Intervalo[]
  ): boolean {
    return !reservasExistentes.some(reserva => {
      if (
        reserva.fecha !== nuevaReserva.fecha ||
        reserva.recursoId !== nuevaReserva.recursoId ||
        reserva.estado === 'CANCELADA'
      ) {
        return false;
      }

      return (
        nuevaReserva.horaInicio < reserva.horaFin &&
        nuevaReserva.horaFin > reserva.horaInicio
      );
    });
  }

  // Lista las horas de inicio disponibles para un día.
  // Una hora es válida si la cita es futura, cabe en el horario,
  // no cae en un bloqueo y no se cruza con otra reserva del recurso.
  generarHorariosDisponibles(
    fecha: string,
    duracionMinutos: number,
    recursoId: string,
    horario: HorarioAtencion,
    bloqueos: Bloqueo[],
    ocupados: Intervalo[],
    intervaloMinutos: number,
    ahora: Date = new Date()
  ): string[] {
    const diaSemana = new Date(`${fecha}T00:00:00`).getDay();
    const dia = horario[diaSemana];

    if (!dia || !dia.abierto) {
      return [];
    }

    const disponibles: string[] = [];
    const apertura = this.aMinutos(dia.inicio);
    const cierre = this.aMinutos(dia.fin);

    for (let minuto = apertura; minuto + duracionMinutos <= cierre; minuto += intervaloMinutos) {
      const horaInicio = this.aTexto(minuto);
      const horaFin = this.calcularHoraFin(horaInicio, duracionMinutos);

      const valida =
        this.esFutura(fecha, horaInicio, ahora) &&
        this.estaDentroDeHorario(fecha, horaInicio, horaFin, horario, bloqueos) &&
        this.verificarDisponibilidad(
          { fecha, recursoId, horaInicio, horaFin },
          ocupados
        );

      if (valida) {
        disponibles.push(horaInicio);
      }
    }

    return disponibles;
  }

  private aMinutos(hora: string): number {
    const [horas, minutos] = hora.split(':').map(Number);
    return horas * 60 + minutos;
  }

  private aTexto(minutosTotales: number): string {
    const horas = Math.floor(minutosTotales / 60);
    const minutos = minutosTotales % 60;
    return `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}`;
  }
}