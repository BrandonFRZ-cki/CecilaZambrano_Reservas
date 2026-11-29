
import { Reserva } from '../models/reserva';
import { HorarioOcupado } from '../models/horario';
import { generarBloques } from './bloques-horarios';

export interface ResultadoAuditoria {
  reservasSinOcupacion: string[];
  reservasSuperpuestas: [string, string][];
  reservasSinId: number;
  reservasConHorarioInvalido: string[];
}

export function auditarReservas(
  reservas: Reserva[],
  ocupados: HorarioOcupado[]
): ResultadoAuditoria {

  const confirmadas = reservas.filter(
    reserva => reserva.estado === 'CONFIRMADA'
  );

  const resultado: ResultadoAuditoria = {
    reservasSinOcupacion: [],
    reservasSuperpuestas: [],
    reservasSinId: 0,
    reservasConHorarioInvalido: []
  };

  const bloquesAsignados = new Map<string, string>();

  for (const reserva of confirmadas) {

    if (!reserva.id) {
      resultado.reservasSinId++;
      continue;
    }

    const ocupacion = ocupados.find(
      ocupado => ocupado.id === reserva.id
    );

    if (
      !ocupacion ||
      ocupacion.fecha !== reserva.fecha ||
      ocupacion.recursoId !== reserva.recursoId ||
      ocupacion.horaInicio !== reserva.horaInicio ||
      ocupacion.horaFin !== reserva.horaFin
    ) {
      resultado.reservasSinOcupacion.push(reserva.id);
    }

    const [hi, mi] = reserva.horaInicio.split(':').map(Number);
    const [hf, mf] = reserva.horaFin.split(':').map(Number);

    const duracion = (hf * 60 + mf) - (hi * 60 + mi);

    let bloques: string[];

    try {
      bloques = generarBloques(
        reserva.recursoId,
        reserva.fecha,
        reserva.horaInicio,
        duracion
      );
    } catch {
      resultado.reservasConHorarioInvalido.push(reserva.id);
      continue;
    }

    for (const bloque of bloques) {
      const anterior = bloquesAsignados.get(bloque);

      if (anterior && anterior !== reserva.id) {
        const existeConflicto = resultado.reservasSuperpuestas.some(
          ([a, b]) =>
            (a === anterior && b === reserva.id) ||
            (a === reserva.id && b === anterior)
        );

        if (!existeConflicto) {
          resultado.reservasSuperpuestas.push([
            anterior,
            reserva.id
          ]);
        }
      } else {
        bloquesAsignados.set(bloque, reserva.id);
      }
    }
  }

  return resultado;
}
