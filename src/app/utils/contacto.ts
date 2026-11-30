import { Reserva } from '../models/reserva';
import { PerfilUsuario } from '../services/auth';

// Nombre y teléfono legibles del cliente de una reserva, según su tipo.
export function contactoDeReserva(
  reserva: Reserva,
  perfiles: Record<string, PerfilUsuario>
): { nombre: string; telefono: string; tipo: string } {
  if (reserva.tipoCliente === 'INVITADO') {
    return { nombre: reserva.invitadoNombre || 'Invitado', telefono: reserva.invitadoTelefono ?? '', tipo: 'Sin cuenta' };
  }

  if (reserva.tipoCliente === 'FICHA') {
    return { nombre: reserva.clienteNombre || 'Cliente', telefono: reserva.clienteTelefono ?? '', tipo: 'Ficha' };
  }

  const perfil = perfiles[reserva.clienteId];

  return {
    nombre: perfil?.nombre || reserva.clienteNombre || 'Cliente',
    telefono: perfil?.telefono || perfil?.email || reserva.clienteTelefono || '',
    tipo: 'Con cuenta'
  };
}
