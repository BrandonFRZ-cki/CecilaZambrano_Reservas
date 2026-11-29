
import { generarBloques } from './bloques-horarios';

describe('Generador de bloques de horarios', () => {

  it('genera cuatro bloques para una cita de 60 minutos', () => {
    const bloques = generarBloques(
      'cecilia',
      '2026-12-01',
      '10:00',
      60
    );

    expect(bloques).toEqual([
      'cecilia_2026-12-01_1000',
      'cecilia_2026-12-01_1015',
      'cecilia_2026-12-01_1030',
      'cecilia_2026-12-01_1045'
    ]);
  });

  it('genera tres bloques para una cita de 45 minutos', () => {
    const bloques = generarBloques(
      'cecilia',
      '2026-12-01',
      '11:00',
      45
    );

    expect(bloques).toHaveLength(3);
  });

  it('rechaza horas que no sean múltiplos de 15 minutos', () => {
    expect(() =>
      generarBloques('cecilia', '2026-12-01', '10:10', 60)
    ).toThrow();
  });

  it('detecta un bloque compartido entre citas superpuestas', () => {
    const primera = generarBloques(
      'cecilia', '2026-12-01', '10:00', 60
    );

    const segunda = generarBloques(
      'cecilia', '2026-12-01', '10:15', 60
    );

    const superpuestos = segunda.filter(
      bloque => primera.includes(bloque)
    );

    expect(superpuestos).toHaveLength(3);
  });

});
