
import { TestBed } from '@angular/core/testing';
import { Reservas } from './reservas';


describe('Servicio de reservas', () => {
  let servicio: Reservas;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    servicio = TestBed.inject(Reservas);
  });

  it('debe calcular $25 en consultorio', () => {
    expect(servicio.calcularPrecio('CONSULTORIO')).toBe(25);
  });

  it('debe calcular $30 a domicilio', () => {
    expect(servicio.calcularPrecio('DOMICILIO')).toBe(30);
  });

  it('debe calcular una cita de 45 minutos', () => {
    expect(servicio.calcularHoraFin('10:00', 45)).toBe('10:45');
  });


  it('debe rechazar una reserva con horario ocupado', () => {
    const reservaExistente = {
      clienteId: 'cliente1',
      servicioId: 'masaje1',
      recursoId: 'cecilia',
      fecha: '2026-12-01',
      horaInicio: '10:00',
      horaFin: '11:00',
      modalidad: 'CONSULTORIO' as const,
      precio: 25,
      estado: 'CONFIRMADA' as const
    };

    const nuevaReserva = {
      ...reservaExistente,
      clienteId: 'cliente2',
      horaInicio: '10:30',
      horaFin: '11:30'
    };

    expect(
      servicio.verificarDisponibilidad(
        nuevaReserva,
        [reservaExistente]
      )
    ).toBe(false);
  });

  it('debe permitir una reserva después de otra', () => {
    const reservaExistente = {
      clienteId: 'cliente1',
      servicioId: 'masaje1',
      recursoId: 'cecilia',
      fecha: '2026-12-01',
      horaInicio: '10:00',
      horaFin: '11:00',
      modalidad: 'CONSULTORIO' as const,
      precio: 25,
      estado: 'CONFIRMADA' as const
    };

    const nuevaReserva = {
      ...reservaExistente,
      clienteId: 'cliente2',
      horaInicio: '11:00',
      horaFin: '12:00'
    };

    expect(
      servicio.verificarDisponibilidad(
        nuevaReserva,
        [reservaExistente]
      )
    ).toBe(true);
  });


});


