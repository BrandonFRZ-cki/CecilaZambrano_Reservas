// "2026-11-30" -> "lunes 30 de noviembre"
// Se usa la fecha local para no correr el día por la zona horaria.
export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const valor = new Date(anio, (mes ?? 1) - 1, dia ?? 1);

  if (!anio || Number.isNaN(valor.getTime())) {
    return fecha;
  }

  return valor
    .toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace(',', '');
}
