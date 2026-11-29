
export const MINUTOS_BLOQUE = 15;

export function generarBloques(
  recursoId: string,
  fecha: string,
  horaInicio: string,
  duracionMinutos: number
): string[] {

  const [horas, minutos] = horaInicio.split(':').map(Number);

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
    !recursoId ||
    !Number.isInteger(horas) ||
    !Number.isInteger(minutos) ||
    horas < 0 ||
    horas > 23 ||
    minutos < 0 ||
    minutos > 59 ||
    minutos % MINUTOS_BLOQUE !== 0 ||
    ![45, 60].includes(duracionMinutos)
  ) {
    throw new Error('Los datos del horario no son válidos');
  }

  const inicio = horas * 60 + minutos;

  if (inicio + duracionMinutos > 1440) {
    throw new Error('La reserva no puede pasar al siguiente día');
  }

  const bloques: string[] = [];

  for (
    let minuto = inicio;
    minuto < inicio + duracionMinutos;
    minuto += MINUTOS_BLOQUE
  ) {
    const hora = String(Math.floor(minuto / 60)).padStart(2, '0');
    const min = String(minuto % 60).padStart(2, '0');

    // Identificador único por terapeuta, fecha y hora.
    bloques.push(`${recursoId}_${fecha}_${hora}${min}`);
  }

  return bloques;
}
