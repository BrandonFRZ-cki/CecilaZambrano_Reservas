import { FormControl } from '@angular/forms';

import {
  correoDesdeTelefono,
  esCorreoDeTelefono,
  esTelefonoValido,
  normalizarTelefono,
  validarTelefono
} from './telefono';

describe('utilidades de teléfono', () => {

  it('quita espacios, guiones y paréntesis', () => {
    expect(normalizarTelefono('099-123 (4567)')).toBe('0991234567');
  });

  it('convierte el formato internacional de Ecuador a local', () => {
    expect(normalizarTelefono('+593 99 123 4567')).toBe('0991234567');
    expect(normalizarTelefono('593991234567')).toBe('0991234567');
  });

  it('acepta celulares y fijos, rechaza números incompletos', () => {
    expect(esTelefonoValido('0991234567')).toBe(true);
    expect(esTelefonoValido('072345678')).toBe(true);
    expect(esTelefonoValido('09912')).toBe(false);
    expect(esTelefonoValido('abc')).toBe(false);
  });

  it('genera el mismo correo interno para el mismo teléfono escrito distinto', () => {
    expect(correoDesdeTelefono('+593 99 123 4567'))
      .toBe(correoDesdeTelefono('0991234567'));
    expect(esCorreoDeTelefono(correoDesdeTelefono('0991234567'))).toBe(true);
    expect(esCorreoDeTelefono('ana@gmail.com')).toBe(false);
  });

  it('el validador marca error solo si hay texto inválido', () => {
    expect(validarTelefono(new FormControl(''))).toBeNull();
    expect(validarTelefono(new FormControl('0991234567'))).toBeNull();
    expect(validarTelefono(new FormControl('123'))).toEqual({ telefono: true });
  });
});
