import { formatearFecha } from './fechas';

describe('formatearFecha', () => {
  it('muestra el día de la semana, el día y el mes en español', () => {
    expect(formatearFecha('2026-11-30')).toBe('lunes 30 de noviembre');
  });

  it('no cambia el día por la zona horaria', () => {
    expect(formatearFecha('2026-12-01')).toBe('martes 1 de diciembre');
  });

  it('devuelve el texto original si la fecha no es válida', () => {
    expect(formatearFecha('')).toBe('');
  });
});
