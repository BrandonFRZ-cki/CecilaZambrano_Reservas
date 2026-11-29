
import { prepararMigracionBloques } from './migracion-bloques';
import { Reserva } from '../models/reserva';
import { HorarioOcupado } from '../models/horario';

describe('Preparación de migración de bloques', () => {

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

  it('prepara cuatro bloques para 60 minutos', () => {
    const resultado = prepararMigracionBloques(
      [reservaBase],
      [ocupacionBase]
    );

    expect(resultado.apto).toBe(true);
    expect(resultado.bloques).toHaveLength(4);
    expect(resultado.errores).toEqual([]);

    expect(resultado.bloques.map(b => b.horaInicio))
      .toEqual(['10:00', '10:15', '10:30', '10:45']);
  });

  it('prepara tres bloques para 45 minutos', () => {
    const reserva: Reserva = {
      ...reservaBase,
      horaFin: '10:45'
    };

    const ocupacion: HorarioOcupado = {
      ...ocupacionBase,
      horaFin: '10:45'
    };

    const resultado = prepararMigracionBloques(
      [reserva],
      [ocupacion]
    );

    expect(resultado.apto).toBe(true);
    expect(resultado.bloques).toHaveLength(3);
  });

  it('rechaza una reserva sin ocupación', () => {
    const resultado = prepararMigracionBloques(
      [reservaBase],
      []
    );

    expect(resultado.apto).toBe(false);
    expect(resultado.bloques).toEqual([]);
    expect(resultado.errores[0]).toContain('Ocupación');
  });

  it('detecta una ocupación con horario diferente', () => {
    const ocupacion: HorarioOcupado = {
      ...ocupacionBase,
      horaInicio: '11:00'
    };

    const resultado = prepararMigracionBloques(
      [reservaBase],
      [ocupacion]
    );

    expect(resultado.apto).toBe(false);
    expect(resultado.bloques).toHaveLength(0);
  });

  it('detecta reservas superpuestas', () => {
    const segunda: Reserva = {
      ...reservaBase,
      id: 'reserva-2',
      horaInicio: '10:30',
      horaFin: '11:30'
    };

    const segundaOcupacion: HorarioOcupado = {
      id: 'reserva-2',
      recursoId: 'cecilia',
      fecha: '2026-12-01',
      horaInicio: '10:30',
      horaFin: '11:30'
    };

    const resultado = prepararMigracionBloques(
      [reservaBase, segunda],
      [ocupacionBase, segundaOcupacion]
    );

    expect(resultado.apto).toBe(false);
    expect(resultado.bloques).toEqual([]);
    expect(
      resultado.errores.some(e => e.includes('Conflicto'))
    ).toBe(true);
  });

  it('no sobrescribe bloques existentes', () => {
    const resultado = prepararMigracionBloques(
      [reservaBase],
      [ocupacionBase],
      ['cecilia_2026-12-01_1015']
    );

    expect(resultado.apto).toBe(false);
    expect(resultado.bloques).toEqual([]);
    expect(
      resultado.errores.some(e => e.includes('ya existente'))
    ).toBe(true);
  });

  it('ignora reservas canceladas', () => {
    const cancelada: Reserva = {
      ...reservaBase,
      estado: 'CANCELADA'
    };

    const resultado = prepararMigracionBloques(
      [cancelada],
      []
    );

    expect(resultado.apto).toBe(true);
    expect(resultado.reservasAnalizadas).toBe(0);
    expect(resultado.bloques).toEqual([]);
  });

  it('bloquea toda la migración si hay una reserva inválida', () => {
    const invalida: Reserva = {
      ...reservaBase,
      id: 'reserva-2',
      fecha: '2026-12-02',
      horaInicio: '10:00',
      horaFin: '11:30'
    };

    const ocupacionInvalida: HorarioOcupado = {
      id: 'reserva-2',
      recursoId: 'cecilia',
      fecha: '2026-12-02',
      horaInicio: '10:00',
      horaFin: '11:30'
    };

    const resultado = prepararMigracionBloques(
      [reservaBase, invalida],
      [ocupacionBase, ocupacionInvalida]
    );

    expect(resultado.apto).toBe(false);
    expect(resultado.reservasAnalizadas).toBe(2);
    expect(resultado.bloques).toEqual([]);
    expect(
      resultado.errores.some(e => e.includes('Horario inválido'))
    ).toBe(true);
  });

});
