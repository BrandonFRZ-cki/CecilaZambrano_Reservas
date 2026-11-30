import { Bloqueo, HorarioAtencion, HorarioDia } from '../models/horario';
import { Reserva } from '../models/reserva';

export const NOMBRES_DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function aMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

function diaSemana(fecha: string): number {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  return new Date(anio, mes - 1, dia).getDay();
}

// Un día abierto debe empezar antes de terminar.
export function horarioDiaValido(dia: HorarioDia): boolean {
  return !dia.abierto || (!!dia.inicio && !!dia.fin && aMinutos(dia.inicio) < aMinutos(dia.fin));
}

// ¿Esta reserva cabe completa en el horario del día?
function cabeEnHorario(reserva: Reserva, horario: HorarioAtencion): boolean {
  const dia = horario[diaSemana(reserva.fecha)];

  return !!dia && dia.abierto &&
    aMinutos(reserva.horaInicio) >= aMinutos(dia.inicio) &&
    aMinutos(reserva.horaFin) <= aMinutos(dia.fin);
}

// Regla del PDF: no se aceptan cambios de horario que dejen fuera
// reservas futuras confirmadas. Devuelve las reservas que quedarían fuera.
export function reservasFueraDeHorario(
  horario: HorarioAtencion,
  reservasFuturas: Reserva[]
): Reserva[] {
  return reservasFuturas.filter(r => r.estado === 'CONFIRMADA' && !cabeEnHorario(r, horario));
}

// Reservas confirmadas que chocarían con un bloqueo nuevo.
export function reservasAfectadasPorBloqueo(
  bloqueo: Bloqueo,
  reservasFuturas: Reserva[]
): Reserva[] {
  return reservasFuturas.filter(r => {
    if (r.estado !== 'CONFIRMADA' || r.fecha !== bloqueo.fecha) {
      return false;
    }

    // Sin horas: bloquea el día completo.
    if (!bloqueo.horaInicio || !bloqueo.horaFin) {
      return true;
    }

    return aMinutos(r.horaInicio) < aMinutos(bloqueo.horaFin) &&
      aMinutos(r.horaFin) > aMinutos(bloqueo.horaInicio);
  });
}

// ¿El día está cerrado por horario semanal o bloqueado completo?
export function diaCerrado(
  fecha: string,
  horario: HorarioAtencion,
  bloqueos: Bloqueo[]
): boolean {
  const dia = horario[diaSemana(fecha)];

  if (!dia || !dia.abierto) {
    return true;
  }

  return bloqueos.some(b => b.fecha === fecha && (!b.horaInicio || !b.horaFin));
}
