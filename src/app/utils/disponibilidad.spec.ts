import { HORARIO_INICIAL, HorarioAtencion } from '../models/horario';
import { Reserva } from '../models/reserva';
import {
  diaCerrado,
  horarioDiaValido,
  reservasAfectadasPorBloqueo,
  reservasFueraDeHorario
} from './disponibilidad';

// 2030-01-07 es lunes.
const reserva: Reserva = {
  id: 'r1',
  clienteId: 'c1',
  servicioId: 's1',
  recursoId: 'cecilia',
  fecha: '2030-01-07',
  horaInicio: '18:00',
  horaFin: '19:00',
  modalidad: 'CONSULTORIO',
  precio: 25,
  estado: 'CONFIRMADA'
};

describe('reglas de disponibilidad', () => {

  it('rechaza un día abierto que termina antes de empezar', () => {
    expect(horarioDiaValido({ abierto: true, inicio: '10:00', fin: '09:00' })).toBe(false);
    expect(horarioDiaValido({ abierto: false, inicio: '', fin: '' })).toBe(true);
  });

  it('detecta reservas futuras que quedarían fuera al acortar el horario', () => {
    const nuevo: HorarioAtencion = { ...HORARIO_INICIAL, 1: { abierto: true, inicio: '08:00', fin: '17:00' } };
    expect(reservasFueraDeHorario(nuevo, [reserva]).map(r => r.id)).toEqual(['r1']);
  });

  it('detecta reservas futuras si se cierra el día', () => {
    const nuevo: HorarioAtencion = { ...HORARIO_INICIAL, 1: { abierto: false, inicio: '08:00', fin: '21:00' } };
    expect(reservasFueraDeHorario(nuevo, [reserva]).length).toBe(1);
  });

  it('ignora reservas canceladas al validar el horario', () => {
    const nuevo: HorarioAtencion = { ...HORARIO_INICIAL, 1: { abierto: false, inicio: '08:00', fin: '21:00' } };
    expect(reservasFueraDeHorario(nuevo, [{ ...reserva, estado: 'CANCELADA' }])).toEqual([]);
  });

  it('detecta reservas que chocan con un bloqueo de franja o de día completo', () => {
    expect(reservasAfectadasPorBloqueo({ fecha: '2030-01-07', horaInicio: '18:30', horaFin: '20:00' }, [reserva]).length).toBe(1);
    expect(reservasAfectadasPorBloqueo({ fecha: '2030-01-07' }, [reserva]).length).toBe(1);
    expect(reservasAfectadasPorBloqueo({ fecha: '2030-01-07', horaInicio: '19:00', horaFin: '20:00' }, [reserva])).toEqual([]);
  });

  it('marca como cerrado el domingo y los días bloqueados completos', () => {
    expect(diaCerrado('2030-01-06', HORARIO_INICIAL, [])).toBe(true);
    expect(diaCerrado('2030-01-07', HORARIO_INICIAL, [])).toBe(false);
    expect(diaCerrado('2030-01-07', HORARIO_INICIAL, [{ fecha: '2030-01-07' }])).toBe(true);
  });
});
