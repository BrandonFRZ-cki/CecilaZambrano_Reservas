
import { Reserva } from '../models/reserva';
import { HorarioOcupado } from '../models/horario';
import { generarBloques } from './bloques-horarios';

// Estructura de cada documento futuro de bloquesOcupados.
export interface BloqueParaMigrar {
  id: string;
  reservaId: string;
  recursoId: string;
  fecha: string;
  horaInicio: string;
}

export interface PlanMigracion {
  apto: boolean;
  reservasAnalizadas: number;
  bloques: BloqueParaMigrar[];
  errores: string[];
}

// Convierte horas HH:mm a minutos.
function aMinutos(hora: string): number {
  const partes = hora.split(':');

  if (
    partes.length !== 2 ||
    !/^\d{2}:\d{2}$/.test(hora)
  ) {
    throw new Error('Formato de hora inválido');
  }

  const [horas, minutos] = partes.map(Number);

  if (
    horas > 23 ||
    minutos > 59
  ) {
    throw new Error('Hora fuera de rango');
  }

  return horas * 60 + minutos;
}

/**
 * Prepara una migración sin realizar escrituras.
 *
 * reservas: reservas actuales.
 * ocupaciones: documentos de horariosOcupados.
 * bloquesExistentes: IDs ya presentes en bloquesOcupados.
 *
 * Solo procesa reservas CONFIRMADA.
 * Si encuentra inconsistencias, bloquea todo el plan.
 */
export function prepararMigracionBloques(
  reservas: Reserva[],
  ocupaciones: HorarioOcupado[],
  bloquesExistentes: string[] = []
): PlanMigracion {

  const confirmadas = reservas.filter(
    reserva => reserva.estado === 'CONFIRMADA'
  );

  const errores: string[] = [];
  const bloques: BloqueParaMigrar[] = [];

  const idsReservas = new Set<string>();
  const bloquesAsignados = new Map<string, string>();
  const existentes = new Set(bloquesExistentes);

  for (const reserva of confirmadas) {

    // Validar identificador.
    if (!reserva.id || !reserva.id.trim()) {
      errores.push('Existe una reserva sin ID');
      continue;
    }

    if (idsReservas.has(reserva.id)) {
      errores.push(
        `ID de reserva duplicado: ${reserva.id}`
      );
      continue;
    }

    idsReservas.add(reserva.id);

    // Comprobar la ocupación antigua.
    const ocupacion = ocupaciones.find(
      ocupado => ocupado.id === reserva.id
    );

    if (
      !ocupacion ||
      ocupacion.fecha !== reserva.fecha ||
      ocupacion.recursoId !== reserva.recursoId ||
      ocupacion.horaInicio !== reserva.horaInicio ||
      ocupacion.horaFin !== reserva.horaFin
    ) {
      errores.push(
        `Ocupación faltante o inconsistente: ${reserva.id}`
      );
      continue;
    }

    let idsBloques: string[];

    try {
      const duracion =
        aMinutos(reserva.horaFin) -
        aMinutos(reserva.horaInicio);

      idsBloques = generarBloques(
        reserva.recursoId,
        reserva.fecha,
        reserva.horaInicio,
        duracion
      );

    } catch {
      errores.push(
        `Horario inválido: ${reserva.id}`
      );
      continue;
    }

    for (const id of idsBloques) {

      // No sobrescribir bloques ya registrados.
      if (existentes.has(id)) {
        errores.push(
          `Bloque ya existente: ${id}`
        );
        continue;
      }

      // Detectar citas superpuestas.
      const propietario = bloquesAsignados.get(id);

      if (propietario && propietario !== reserva.id) {
        errores.push(
          `Conflicto entre ${propietario} y ${reserva.id}: ${id}`
        );
        continue;
      }

      bloquesAsignados.set(id, reserva.id);

      const horaInicio =
        id.slice(-4, -2) + ':' + id.slice(-2);

      bloques.push({
        id,
        reservaId: reserva.id,
        recursoId: reserva.recursoId,
        fecha: reserva.fecha,
        horaInicio
      });
    }
  }

  // No entregar un plan parcial cuando hay errores.
  const apto = errores.length === 0;

  return {
    apto,
    reservasAnalizadas: confirmadas.length,
    bloques: apto ? bloques : [],
    errores
  };
}
