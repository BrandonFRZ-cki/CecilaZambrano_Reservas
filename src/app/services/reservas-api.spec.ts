
import { TestBed } from '@angular/core/testing';

import { ReservasApi } from './reservas-api';

describe('ReservasApi', () => {

  let servicio: ReservasApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});

    servicio = TestBed.inject(ReservasApi);
  });

  it('debe crear correctamente el servicio', () => {
    expect(servicio).toBeTruthy();
  });

  it('debe tener los métodos crear y cancelar', () => {
    expect(typeof servicio.crear).toBe('function');
    expect(typeof servicio.cancelar).toBe('function');
  });

});
