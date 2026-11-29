
export interface Servicio {
  id?: string;
  nombre: string;
  descripcion: string;
  duracionMinutos: number;
  precioConsultorio: number;
  precioDomicilio: number;
  activo: boolean;
}
