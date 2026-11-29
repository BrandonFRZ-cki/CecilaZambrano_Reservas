
import { TestBed } from '@angular/core/testing';
import { Servicios } from './servicios';

describe('Servicios', () => {
  let servicio: Servicios;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    servicio = TestBed.inject(Servicios);
  });

  it('debe crear el servicio correctamente', () => {
    expect(servicio).toBeTruthy();
  });
});
