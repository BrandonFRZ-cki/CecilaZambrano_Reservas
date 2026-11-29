
import { auditarReservas } from './auditoria-reservas';
import { Reserva } from '../models/reserva';
import { HorarioOcupado } from '../models/horario';

describe('Auditoría de reservas', () => {

  const reservaBase: Reserva = {
    id: 'reserva-1',
    clienteId: 'cliente-1',
    servicioId: 'servicio-1',
    recursoId: 'cecilia',
    fecha: '2026-12-01',
    horaInicio: '10:00',
    horaFin: '11:00',
    modalidad: 'CONSULTORIO',
    precio: 25,
    estado: 'CONFIRMADA'
  };

  const ocupacionBase: HorarioOcupado = {
    id: 'reserva-1',
    recursoId: 'cecilia',
    fecha: '2026-12-01',
    horaInicio: '10:00',
    horaFin: '11:00'
  };

  it('acepta una reserva con ocupación correcta', () => {
    const resultado = auditarReservas(
      [reservaBase],
      [ocupacionBase]
    );

    expect(resultado.reservasSinOcupacion).toEqual([]);
    expect(resultado.reservasSuperpuestas).toEqual([]);
    expect(resultado.reservasConHorarioInvalido).toEqual([]);
  });

  it('detecta una reserva sin ocupación', () => {
    const resultado = auditarReservas(
      [reservaBase],
      []
    );

    expect(resultado.reservasSinOcupacion).toEqual([
      'reserva-1'
    ]);
  });

  it('detecta dos reservas superpuestas', () => {
    const segunda: Reserva = {
      ...reservaBase,
      id: 'reserva-2',
      horaInicio: '10:30',
      horaFin: '11:30'
    };

    const resultado = auditarReservas(
      [reservaBase, segunda],
      [ocupacionBase]
    );

    expect(resultado.reservasSuperpuestas).toContainEqual([
      'reserva-1',
      'reserva-2'
    ]);
  });

  it('no considera ocupadas las reservas canceladas', () => {
    const cancelada: Reserva = {
      ...reservaBase,
      estado: 'CANCELADA'
    };

    const resultado = auditarReservas(
      [cancelada],
      []
    );

    expect(resultado.reservasSinOcupacion).toEqual([]);
    expect(resultado.reservasSuperpuestas).toEqual([]);
  });

  it('detecta una duración no admitida', () => {
    const invalida: Reserva = {
      ...reservaBase,
      horaFin: '11:30'
    };

    const resultado = auditarReservas(
      [invalida],
      [ocupacionBase]
    );

    expect(resultado.reservasConHorarioInvalido).toEqual([
      'reserva-1'
    ]);
  });

});
