
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { Landing } from './landing';
import { Servicios } from '../../services/servicios';
import { Disponibilidad } from '../../services/disponibilidad';
import { HORARIO_INICIAL } from '../../models/horario';

describe('Landing', () => {
  let component: Landing;
  let fixture: ComponentFixture<Landing>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Landing],
      providers: [
        provideRouter([]),
        {
          provide: Servicios,
          useValue: {
            obtenerActivos: async () => [{
              id: 's1', nombre: 'Masaje general', descripcion: 'Sesión de masaje',
              duracionMinutos: 60, precioConsultorio: 25, precioDomicilio: 30, activo: true
            }]
          }
        },
        { provide: Disponibilidad, useValue: { obtenerHorario: async () => HORARIO_INICIAL } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: {}
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Landing);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('muestra los servicios de Firestore y agrupa el horario', async () => {
    await component.ngOnInit();
    expect(component.servicios().length).toBe(1);
    expect(component.filasHorario()).toEqual([
      { dias: 'Lunes a Sábado', horas: '08:00 – 21:00' },
      { dias: 'Domingo', horas: 'Cerrado' }
    ]);
  });
});
