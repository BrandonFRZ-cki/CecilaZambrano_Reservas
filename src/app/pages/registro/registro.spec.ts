
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';

import { Registro } from './registro';

describe('Registro', () => {
  let component: Registro;
  let fixture: ComponentFixture<Registro>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Registro],
      providers: [
        provideRouter([]),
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

    fixture = TestBed.createComponent(Registro);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('exige nombre y teléfono', () => {
    component.form.setValue({ nombre: '', telefono: '', email: '', password: '123456' });
    expect(component.form.controls.nombre.invalid).toBe(true);
    expect(component.form.controls.telefono.invalid).toBe(true);
  });

  it('con teléfono no pide correo', () => {
    component.cambiarMetodo('TELEFONO');
    component.form.setValue({ nombre: 'Ana Pérez', telefono: '0991234567', email: '', password: '123456' });
    expect(component.form.valid).toBe(true);
  });

  it('con correo exige un correo válido', () => {
    component.cambiarMetodo('CORREO');
    component.form.setValue({ nombre: 'Ana Pérez', telefono: '0991234567', email: 'no-es-correo', password: '123456' });
    expect(component.form.controls.email.invalid).toBe(true);
  });
});
