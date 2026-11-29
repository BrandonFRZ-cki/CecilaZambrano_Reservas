
import { Injectable } from '@angular/core';
import { Reserva } from '../models/reserva';

@Injectable({
  providedIn: 'root'
})
export class Reservas {

  // Precio del masaje según la modalidad.
  calcularPrecio(
    modalidad: 'CONSULTORIO' | 'DOMICILIO'
  ): number {
    return modalidad === 'CONSULTORIO' ? 25 : 30;
  }

  // Calcula cuándo termina una cita.
  calcularHoraFin(
    horaInicio: string,
    duracionMinutos: number
  ): string {
    const [horas, minutos] = horaInicio.split(':').map(Number);

    if (
      !Number.isInteger(horas) ||
      !Number.isInteger(minutos) ||
      horas < 0 || horas > 23 ||
      minutos < 0 || minutos > 59 ||
      ![45, 60].includes(duracionMinutos)
    ) {
      throw new Error('Hora o duración no válida');
    }

    const total = horas * 60 + minutos + duracionMinutos;

    if (total >= 1440) {
      throw new Error('La cita no puede terminar al día siguiente');
    }

    const horaFin = Math.floor(total / 60);
    const minutoFin = total % 60;

    return `${String(horaFin).padStart(2, '0')}:${String(minutoFin).padStart(2, '0')}`;
  }

  // Evita reservas con horarios superpuestos.
  verificarDisponibilidad(
    nuevaReserva: Reserva,
    reservasExistentes: Reserva[]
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
}
