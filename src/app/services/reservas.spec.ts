import { TestBed } from '@angular/core/testing';
import { Reservas } from './reservas';
import { Reserva } from '../models/reserva';
import { Servicio } from '../models/servicio';
import { HORARIO_INICIAL } from '../models/horario';

const servicio: Servicio = {
  nombre: 'Masaje terapéutico',
  descripcion: 'Sesión de masaje',
  duracionMinutos: 60,
  precioConsultorio: 25,
  precioDomicilio: 30,
  activo: true
};

// 2026-12-01 es martes.
const reservaBase: Reserva = {
  clienteId: 'cliente1',
  servicioId: 'masaje1',
  recursoId: 'cecilia',
  fecha: '2026-12-01',
  horaInicio: '10:00',
  horaFin: '11:00',
  modalidad: 'CONSULTORIO',
  precio: 25,
  estado: 'CONFIRMADA'
};

describe('Servicio de reservas', () => {
  let servicioReservas: Reservas;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    servicioReservas = TestBed.inject(Reservas);
  });

  describe('precio', () => {
    it('toma el precio de consultorio del servicio', () => {
      expect(servicioReservas.calcularPrecio(servicio, 'CONSULTORIO')).toBe(25);
    });

    it('toma el precio a domicilio del servicio', () => {
      expect(servicioReservas.calcularPrecio(servicio, 'DOMICILIO')).toBe(30);
    });
  });

  describe('hora de fin', () => {
    it('calcula una cita de 45 minutos', () => {
      expect(servicioReservas.calcularHoraFin('10:00', 45)).toBe('10:45');
    });

    it('calcula una cita de 60 minutos', () => {
      expect(servicioReservas.calcularHoraFin('10:00', 60)).toBe('11:00');
    });

    it('rechaza duraciones fuera del rango de 45 a 60 minutos', () => {
      expect(() => servicioReservas.calcularHoraFin('10:00', 30)).toThrowError();
      expect(() => servicioReservas.calcularHoraFin('10:00', 90)).toThrowError();
    });
  });

  describe('solapamiento', () => {
    it('rechaza una reserva que se cruza con otra', () => {
      const nueva: Reserva = { ...reservaBase, clienteId: 'cliente2', horaInicio: '10:15', horaFin: '11:15' };
      expect(servicioReservas.verificarDisponibilidad(nueva, [reservaBase])).toBe(false);
    });

    it('acepta una reserva que empieza cuando termina otra', () => {
      const nueva: Reserva = { ...reservaBase, clienteId: 'cliente2', horaInicio: '11:00', horaFin: '12:00' };
      expect(servicioReservas.verificarDisponibilidad(nueva, [reservaBase])).toBe(true);
    });

    it('ignora las reservas canceladas', () => {
      const cancelada: Reserva = { ...reservaBase, estado: 'CANCELADA' };
      const nueva: Reserva = { ...reservaBase, clienteId: 'cliente2' };
      expect(servicioReservas.verificarDisponibilidad(nueva, [cancelada])).toBe(true);
    });
  });

  describe('horario de atención', () => {
    it('acepta una cita dentro del horario', () => {
      expect(
        servicioReservas.estaDentroDeHorario('2026-12-01', '10:00', '11:00', HORARIO_INICIAL, [])
      ).toBe(true);
    });

    it('rechaza una cita que termina después de las 21:00', () => {
      expect(
        servicioReservas.estaDentroDeHorario('2026-12-01', '20:30', '21:30', HORARIO_INICIAL, [])
      ).toBe(false);
    });

    it('rechaza una cita en domingo', () => {
      // 2026-12-06 es domingo.
      expect(
        servicioReservas.estaDentroDeHorario('2026-12-06', '10:00', '11:00', HORARIO_INICIAL, [])
      ).toBe(false);
    });

    it('rechaza una fecha con día completo bloqueado', () => {
      const bloqueos = [{ fecha: '2026-12-01' }];
      expect(
        servicioReservas.estaDentroDeHorario('2026-12-01', '10:00', '11:00', HORARIO_INICIAL, bloqueos)
      ).toBe(false);
    });

    it('rechaza una cita que cae en una franja bloqueada', () => {
      const bloqueos = [{ fecha: '2026-12-01', horaInicio: '13:00', horaFin: '15:00' }];
      expect(
        servicioReservas.estaDentroDeHorario('2026-12-01', '14:00', '15:00', HORARIO_INICIAL, bloqueos)
      ).toBe(false);
    });

    it('acepta una cita justo después de una franja bloqueada', () => {
      const bloqueos = [{ fecha: '2026-12-01', horaInicio: '13:00', horaFin: '15:00' }];
      expect(
        servicioReservas.estaDentroDeHorario('2026-12-01', '15:00', '16:00', HORARIO_INICIAL, bloqueos)
      ).toBe(true);
    });
  });

  describe('fecha futura', () => {
    it('acepta una cita futura', () => {
      expect(
        servicioReservas.esFutura('2026-12-01', '10:00', new Date('2026-11-29T12:00:00'))
      ).toBe(true);
    });

    it('rechaza una cita en el pasado', () => {
      expect(
        servicioReservas.esFutura('2026-11-28', '10:00', new Date('2026-11-29T12:00:00'))
      ).toBe(false);
    });
  });
  describe('horarios disponibles', () => {
    const ahora = new Date('2026-11-29T12:00:00');
    const generar = (ocupados: Reserva[], fecha = '2026-12-01') =>
      servicioReservas.generarHorariosDisponibles(
        fecha, 60, 'cecilia', HORARIO_INICIAL, [], ocupados, 15, ahora
      );

    it('ofrece horarios cada 15 minutos hasta que la cita quepa antes del cierre', () => {
      const horarios = generar([]);
      expect(horarios[0]).toBe('08:00');
      expect(horarios[1]).toBe('08:15');
      expect(horarios.at(-1)).toBe('20:00');
    });

    it('quita los horarios que se cruzan con una reserva existente', () => {
      const horarios = generar([reservaBase]); // 10:00 - 11:00
      expect(horarios).toContain('09:00');
      expect(horarios).not.toContain('09:15');
      expect(horarios).not.toContain('10:45');
      expect(horarios).toContain('11:00');
    });

    it('no ofrece horarios en domingo', () => {
      expect(generar([], '2026-12-06')).toEqual([]);
    });

    it('no ofrece horarios en el pasado', () => {
      expect(generar([], '2026-11-28')).toEqual([]);
    });
  });
});