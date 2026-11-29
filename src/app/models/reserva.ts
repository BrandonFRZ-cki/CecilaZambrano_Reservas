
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
  // FICHA: cliente sin cuenta creado por el administrador.
  tipoCliente?: 'REGISTRADO' | 'INVITADO' | 'FICHA';

  // Copia del contacto cuando la reserva la crea el administrador.
  clienteNombre?: string;
  clienteTelefono?: string;
  fichaClienteId?: string;
  creadaPor?: string;

  // Solo para reservas sin cuenta.
  invitadoNombre?: string;
  invitadoTelefono?: string;
}
