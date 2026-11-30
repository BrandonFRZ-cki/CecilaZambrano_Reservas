import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Calendario } from './calendario';

describe('Calendario', () => {
  let fixture: ComponentFixture<Calendario>;
  let componente: Calendario;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Calendario] }).compileComponents();
    fixture = TestBed.createComponent(Calendario);
    componente = fixture.componentInstance;
    // Enero de 2030 empieza en martes.
    fixture.componentRef.setInput('minimo', '2030-01-10');
    fixture.componentRef.setInput('diaCerrado', (fecha: string) => new Date(`${fecha}T12:00:00`).getDay() === 0);
    fixture.detectChanges();
  });

  it('muestra el mes del mínimo con todos sus días', () => {
    expect(componente.titulo()).toBe('enero 2030');
    expect(componente.dias().length).toBe(31);
    // Lunes primero: el martes 1 deja un espacio vacío al inicio.
    expect(componente.espaciosIniciales().length).toBe(1);
  });

  it('deshabilita los días anteriores al mínimo y los cerrados', () => {
    const dia = (n: number) => componente.dias()[n - 1];
    expect(dia(9).deshabilitado).toBe(true);   // antes del mínimo
    expect(dia(10).deshabilitado).toBe(false);
    expect(dia(13).deshabilitado).toBe(true);  // domingo
  });

  it('no permite ir antes del mes actual ni más allá del máximo', () => {
    componente.mover(-1);
    expect(componente.titulo()).toBe('enero 2030');
    componente.mover(5);
    expect(componente.titulo()).toBe('marzo 2030');
  });

  it('emite el día elegido', () => {
    let elegido = '';
    componente.elegir.subscribe(fecha => (elegido = fecha));
    const boton = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-label^="jueves, 10"], button[aria-label^="jueves 10"]');
    boton?.click();
    expect(elegido).toBe('2030-01-10');
  });
});
