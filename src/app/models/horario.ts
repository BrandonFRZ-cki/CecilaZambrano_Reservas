// Horario de atención por día. Clave: 0 = domingo, 1 = lunes ... 6 = sábado.
export interface HorarioDia {
  abierto: boolean;
  inicio: string; // "HH:mm"
  fin: string;    // "HH:mm"
}

export type HorarioAtencion = Record<number, HorarioDia>;

// Bloqueo de un día completo (sin horas) o de una franja (con horas).
export interface Bloqueo {
  id?: string;
  fecha: string; // "YYYY-MM-DD"
  horaInicio?: string;
  horaFin?: string;
  motivo?: string;
}

// Horario ocupado por una reserva activa. Se guarda en la colección
// 'horariosOcupados' con el mismo ID de la reserva y SIN datos del cliente,
// para que cualquier usuario pueda ver la disponibilidad sin leer reservas ajenas.
export interface HorarioOcupado {
  id?: string;
  recursoId: string;
  fecha: string;      // "YYYY-MM-DD"
  horaInicio: string; // "HH:mm"
  horaFin: string;    // "HH:mm"
}

// Único recurso reservable en Fase I: la terapeuta.
export const RECURSO_PRINCIPAL = 'cecilia';

// Separación entre los horarios que se ofrecen al cliente, en minutos.
export const INTERVALO_MINUTOS = 15;

// Horario inicial: lunes a sábado de 08:00 a 21:00. Domingo cerrado.
export const HORARIO_INICIAL: HorarioAtencion = {
  0: { abierto: false, inicio: '08:00', fin: '21:00' },
  1: { abierto: true, inicio: '08:00', fin: '21:00' },
  2: { abierto: true, inicio: '08:00', fin: '21:00' },
  3: { abierto: true, inicio: '08:00', fin: '21:00' },
  4: { abierto: true, inicio: '08:00', fin: '21:00' },
  5: { abierto: true, inicio: '08:00', fin: '21:00' },
  6: { abierto: true, inicio: '08:00', fin: '21:00' }
};