
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AdministrarReservas } from './administrar-reservas';
import { ReservasFirestore } from '../../services/reservas-firestore';
import { Servicios } from '../../services/servicios';
import { Usuarios } from '../../services/usuarios';
import { Reserva } from '../../models/reserva';

const base: Reserva = {
  id: 'r1',
  clienteId: 'c1',
  servicioId: 's1',
  recursoId: 'cecilia',
  fecha: '2030-01-07',
  horaInicio: '10:00',
  horaFin: '11:00',
  modalidad: 'CONSULTORIO',
  precio: 25,
  estado: 'CONFIRMADA'
};

const reservas: Reserva[] = [
  base,
  {
    ...base,
    id: 'r2',
    fecha: '2030-01-08',
    estado: 'CANCELADA'
  },
  {
    ...base,
    id: 'r3',
    fecha: '2020-01-07',
    estado: 'CONFIRMADA'
  }
];

describe('AdministrarReservas', () => {

  let component: AdministrarReservas;
  let fixture: ComponentFixture<AdministrarReservas>;


  it('limpia la auditoría al recargar las reservas', async () => {

    // Ejecutar auditoría.
    await component.ejecutarAuditoria();

    // Comprobar que existe un resultado.
    expect(component.resultadoAuditoria()).not.toBeNull();

    // Recargar datos.
    await component.cargar();

    // El diagnóstico anterior debe desaparecer.
    expect(component.resultadoAuditoria()).toBeNull();
  });


  beforeEach(async () => {

    await TestBed.configureTestingModule({
      imports: [AdministrarReservas],
      providers: [
        provideRouter([]),

        {
          provide: ReservasFirestore,
          useValue: {
            obtenerReservas: async () =>
              reservas.map(r => ({ ...r })),

            obtenerOcupacionesParaAuditoria: async () => [
              {
                id: 'r1',
                recursoId: 'cecilia',
                fecha: '2030-01-07',
                horaInicio: '10:00',
                horaFin: '11:00'
              }
            ]
          }
        },

        {
          provide: Servicios,
          useValue: {
            obtenerServicios: async () => [
              { id: 's1', nombre: 'Masaje' }
            ]
          }
        },

        {
          provide: Usuarios,
          useValue: {
            obtenerUsuarios: async () => ({
              c1: {
                nombre: 'Ana',
                email: 'ana@test.com',
                rol: 'CLIENTE'
              }
            })
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdministrarReservas);
    component = fixture.componentInstance;

    await component.ngOnInit();
  });

  // PRUEBA 1
  it('carga las reservas desde Firestore', () => {
    expect(component.reservas().length).toBe(3);
    expect(component.nombreCliente('c1')).toBe(
      'Ana (ana@test.com)'
    );
  });

  // PRUEBA 2
  it('filtra por fecha y por estado', () => {
    component.cambiarFecha('2030-01-07');

    expect(
      component.reservasFiltradas().map(r => r.id)
    ).toEqual(['r1']);

    component.limpiarFiltros();
    component.cambiarEstado('CANCELADA');

    expect(
      component.reservasFiltradas().map(r => r.id)
    ).toEqual(['r2']);
  });

  // PRUEBA 3
  it('solo permite marcar como atendida una reserva terminada', () => {
    expect(
      component.puedeMarcarAtendida(reservas[0])
    ).toBe(false);

    expect(
      component.puedeMarcarAtendida(reservas[2])
    ).toBe(true);
  });

  // PRUEBA 4
  it('no permite cancelar una reserva ya cancelada', () => {
    expect(
      component.puedeCancelar(reservas[1])
    ).toBe(false);
  });

  // PRUEBA 5 - AUDITORÍA
  it('detecta reservas sin ocupación al auditar', async () => {

    await component.ejecutarAuditoria();

    const resultado = component.resultadoAuditoria();

    expect(resultado).not.toBeNull();

    expect(
      resultado!.reservasSinOcupacion
    ).toContain('r3');

    expect(
      resultado!.reservasSinOcupacion
    ).not.toContain('r1');

    expect(component.errorAuditoria()).toBe('');
  });


  it('prepara la vista previa y detecta ocupaciones faltantes', async () => {
    await component.prepararVistaMigracion();

    const plan = component.planMigracion();

    expect(plan).not.toBeNull();
    expect(plan!.reservasAnalizadas).toBe(2);

    // r3 es una reserva confirmada sin ocupación.
    expect(plan!.apto).toBe(false);
    expect(plan!.bloques).toEqual([]);

    expect(
      plan!.errores.some(error =>
        error.includes('r3')
      )
    ).toBe(true);

    expect(component.errorMigracion()).toBe('');
  });

  it('limpia la vista previa al actualizar reservas', async () => {
    await component.prepararVistaMigracion();

    expect(component.planMigracion()).not.toBeNull();

    await component.cargar();

    expect(component.planMigracion()).toBeNull();
  });



  it('describe las reservas con fecha, hora y cliente en lugar del ID', () => {
    const texto = component.describirReserva('r1');

    expect(texto).toContain('10:00–11:00');
    expect(texto).toContain('Ana');
    expect(texto).not.toContain('r1');
  });

  it('quita IDs de reservas y bloques de los mensajes de diagnóstico', () => {
    const texto = component.sinIdentificadores('Conflicto entre r1 y otra: cecilia_2030-01-07_1000');

    expect(texto).not.toContain('cecilia_');
    expect(texto).toContain('bloque de las 10:00');
    expect(texto).toContain('Ana');
  });

});
