
export interface Reserva {
  id?: string;
  clienteId: string;
  servicioId: string;
  recursoId: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  modalidad: 'CONSULTORIO' | 'DOMICILIO';
  precio: number;
  estado: 'CONFIRMADA' | 'CANCELADA' | 'ATENDIDA';
}

