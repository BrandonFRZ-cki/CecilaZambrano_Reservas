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