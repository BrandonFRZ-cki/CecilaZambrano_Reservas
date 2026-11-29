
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

  // Información adicional para el nuevo sistema.
  tipoCliente?: 'REGISTRADO' | 'INVITADO';

  // Solo para reservas sin cuenta.
  invitadoNombre?: string;
  invitadoTelefono?: string;
}
