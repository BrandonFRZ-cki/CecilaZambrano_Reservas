
import { TestBed } from '@angular/core/testing';
import { ReservasFirestore } from './reservas-firestore';

describe('ReservasFirestore', () => {
  let servicio: ReservasFirestore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    servicio = TestBed.inject(ReservasFirestore);
  });

  it('debe crear correctamente el servicio de Firestore', () => {
    expect(servicio).toBeTruthy();
  });

  it('debe tener la función obtenerReservas', () => {
    expect(typeof servicio.obtenerReservas).toBe('function');
  });

  it('debe tener la función obtenerReservasPorFecha', () => {
    expect(typeof servicio.obtenerReservasPorFecha).toBe('function');
  });
  it('debe tener la función guardarReserva', () => {
    expect(typeof servicio.guardarReserva).toBe('function');
  });


  it('debe tener la función actualizarEstado', () => {
    expect(typeof servicio.actualizarEstado).toBe('function');
  });

  it('debe tener la función cancelarReserva', () => {
    expect(typeof servicio.cancelarReserva).toBe('function');
  });

  it('debe rechazar un ID de reserva vacío', async () => {
    await expect(
      servicio.actualizarEstado('', 'CANCELADA')
    ).rejects.toThrow('El ID de la reserva es obligatorio');
  });

});
